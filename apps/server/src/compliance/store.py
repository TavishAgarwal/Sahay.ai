from __future__ import annotations

import json
import os
import secrets
from datetime import UTC, date, datetime
from typing import Any

import asyncpg  # type: ignore[import-untyped]

from src.compliance.models import (
    OnboardingRequest,
    ParentalConsentDemoRequest,
    is_minor_for_date,
)


def is_demo_consent_enabled() -> bool:
    return os.environ.get("ALLOW_DEMO_CONSENT", "true").lower() == "true"


DEMO_CONSENT_ENABLED = is_demo_consent_enabled()


def _new_learner_id() -> str:
    return f"learner_{secrets.token_urlsafe(18)}"


async def upsert_learner_profile(
    database_url: str,
    request: OnboardingRequest,
    current_learner_id: str | None,
) -> dict[str, Any]:
    if request.date_of_birth > date.today():
        raise ValueError("Date of birth cannot be in the future")
    connection = await asyncpg.connect(database_url)
    try:
        async with connection.transaction():
            if current_learner_id is None:
                learner_id = _new_learner_id()
                is_minor = is_minor_for_date(request.date_of_birth)
                status = "pending_parental_consent" if is_minor else "not_required"
                row = await connection.fetchrow(
                    """
                    INSERT INTO learner_profiles
                        (learner_id, display_name, date_of_birth, is_minor,
                         target_language, consent_status)
                    VALUES ($1, $2, $3, $4, $5, $6)
                    RETURNING *
                    """,
                    learner_id,
                    request.display_name,
                    request.date_of_birth,
                    is_minor,
                    request.target_language,
                    status,
                )
                if row is None:
                    raise RuntimeError("Learner profile could not be saved")
                if not is_minor:
                    await connection.execute(
                        """
                        INSERT INTO consent_records
                            (learner_id, consent_type, scope_description,
                             verification_method, verification_status)
                        VALUES ($1, 'adult_self', $2, 'dob_age_gate', 'recorded')
                        """,
                        learner_id,
                        (
                            "Voice conversation, learner corrections, proficiency state, "
                            "and spaced-repetition practice items."
                        ),
                    )
                return profile_payload(row)
            row = await connection.fetchrow(
                "SELECT * FROM learner_profiles WHERE learner_id = $1 FOR UPDATE",
                current_learner_id,
            )
            if row is None:
                raise LookupError("Learner profile not found")
            if row["date_of_birth"] != request.date_of_birth:
                raise ValueError("Date of birth cannot be changed after onboarding")
            updated = await connection.fetchrow(
                """
                UPDATE learner_profiles
                SET display_name = $2, target_language = $3, updated_at = NOW()
                WHERE learner_id = $1
                RETURNING *
                """,
                current_learner_id,
                request.display_name,
                request.target_language,
            )
            if updated is None:
                raise RuntimeError("Learner profile could not be updated")
            return profile_payload(updated)
    finally:
        await connection.close()


async def get_profile(database_url: str, learner_id: str) -> dict[str, Any] | None:
    connection = await asyncpg.connect(database_url)
    try:
        row = await connection.fetchrow(
            "SELECT * FROM learner_profiles WHERE learner_id = $1", learner_id
        )
        return profile_payload(row) if row else None
    finally:
        await connection.close()


async def record_demo_parental_consent(
    database_url: str,
    learner_id: str,
    request: ParentalConsentDemoRequest,
) -> dict[str, Any]:
    if not is_demo_consent_enabled():
        raise PermissionError(
            "Real parental verification is required; the demo consent stub is disabled"
        )
    connection = await asyncpg.connect(database_url)
    try:
        async with connection.transaction():
            profile = await connection.fetchrow(
                "SELECT * FROM learner_profiles WHERE learner_id = $1 FOR UPDATE",
                learner_id,
            )
            if profile is None:
                raise LookupError("Learner profile not found")
            if not profile["is_minor"]:
                raise ValueError("Parental consent is only required for a minor profile")
            if profile["consent_status"] != "pending_parental_consent":
                raise ValueError("This profile is not awaiting parental consent")
            record = await connection.fetchrow(
                """
                INSERT INTO consent_records
                    (learner_id, consent_type, scope_description,
                     verification_method, verification_status, guardian_name,
                     guardian_contact, metadata_json)
                VALUES ($1, 'parental_guardian', $2,
                        'demo_stub_not_real_verification', 'demo_only', $3, $4, $5::jsonb)
                RETURNING id, recorded_at
                """,
                learner_id,
                request.scope_description,
                request.guardian_name,
                request.guardian_contact,
                json.dumps(
                    {"demo_only": True, "production_note": "Replace with verified guardian flow."}
                ),
            )
            await connection.execute(
                """
                UPDATE learner_profiles
                SET consent_status = 'demo_verified', updated_at = NOW()
                WHERE learner_id = $1
                """,
                learner_id,
            )
            return {
                "learner_id": learner_id,
                "consent_status": "demo_verified",
                "consent_record_id": record["id"],
                "recorded_at": record["recorded_at"],
                "demo_notice": (
                    "Demo-only synthetic-data consent. This is not parental verification."
                ),
            }
    finally:
        await connection.close()


async def record_tracking_event(
    database_url: str,
    learner_id: str,
    event_name: str,
    payload: dict[str, object],
) -> dict[str, Any]:
    if len(json.dumps(payload)) > 8_000:
        raise ValueError("Tracking payload is too large")
    connection = await asyncpg.connect(database_url)
    try:
        profile = await connection.fetchrow(
            "SELECT is_minor, consent_status FROM learner_profiles WHERE learner_id = $1",
            learner_id,
        )
        if (
            profile is None
            or profile["is_minor"]
            or profile["consent_status"] == "pending_parental_consent"
        ):
            return {
                "recorded": False,
                "reason": "tracking_disabled_without_eligible_consent",
            }
        await connection.execute(
            """
            INSERT INTO tracking_events (learner_id, event_name, payload_json)
            VALUES ($1, $2, $3::jsonb)
            """,
            learner_id,
            event_name,
            json.dumps(payload),
        )
        return {"recorded": True, "event_name": event_name}
    finally:
        await connection.close()


async def export_learner_data(database_url: str, learner_id: str) -> dict[str, Any]:
    connection = await asyncpg.connect(database_url)
    try:

        async def rows(query: str) -> list[dict[str, Any]]:
            return [dict(row) for row in await connection.fetch(query, learner_id)]

        profile = await connection.fetchrow(
            "SELECT * FROM learner_profiles WHERE learner_id = $1", learner_id
        )
        if profile is None:
            raise LookupError("Learner profile not found")
        return {
            "profile": profile_payload(profile),
            "consent_records": await rows(
                "SELECT * FROM consent_records WHERE learner_id = $1 ORDER BY recorded_at"
            ),
            "conversation_turns": await rows(
                "SELECT * FROM conversation_turns WHERE learner_id = $1 ORDER BY occurred_at"
            ),
            "adaptation_events": await rows(
                "SELECT * FROM adaptation_events WHERE learner_id = $1 ORDER BY occurred_at"
            ),
            "learner_proficiency": await rows(
                "SELECT * FROM learner_proficiency WHERE learner_id = $1"
            ),
            "practice_items": await rows(
                "SELECT * FROM practice_items WHERE learner_id = $1 ORDER BY id"
            ),
            "practice_reviews": await rows(
                "SELECT * FROM practice_reviews WHERE learner_id = $1 ORDER BY reviewed_at"
            ),
            "maturity_transitions": await rows(
                "SELECT * FROM maturity_transitions WHERE learner_id = $1 ORDER BY detected_at"
            ),
            "tracking_events": await rows(
                "SELECT * FROM tracking_events WHERE learner_id = $1 ORDER BY occurred_at"
            ),
            "exported_at": datetime.now(UTC),
        }
    finally:
        await connection.close()


async def delete_learner_data(database_url: str, learner_id: str) -> None:
    connection = await asyncpg.connect(database_url)
    try:
        async with connection.transaction():
            exists = await connection.fetchval(
                "SELECT EXISTS (SELECT 1 FROM learner_profiles WHERE learner_id = $1)",
                learner_id,
            )
            if not exists:
                raise LookupError("Learner profile not found")
            for table in (
                "practice_reviews",
                "practice_items",
                "conversation_turns",
                "adaptation_events",
                "learner_proficiency",
                "maturity_transitions",
            ):
                await connection.execute(f"DELETE FROM {table} WHERE learner_id = $1", learner_id)
            await connection.execute("SET LOCAL sahay.allow_consent_delete = 'on'")
            await connection.execute(
                "DELETE FROM consent_records WHERE learner_id = $1", learner_id
            )
            await connection.execute(
                "DELETE FROM tracking_events WHERE learner_id = $1", learner_id
            )
            await connection.execute(
                "DELETE FROM learner_profiles WHERE learner_id = $1", learner_id
            )
    finally:
        await connection.close()


def profile_payload(row: Any) -> dict[str, Any]:
    return {
        "learner_id": row["learner_id"],
        "display_name": row["display_name"],
        "date_of_birth": row["date_of_birth"],
        "age": _age_from_date(row["date_of_birth"]),
        "is_minor": row["is_minor"],
        "target_language": row["target_language"],
        "consent_status": row["consent_status"],
        "updated_at": row["updated_at"],
    }


def _age_from_date(date_of_birth: date) -> int:
    today = datetime.now(UTC).date()
    age = today.year - date_of_birth.year
    if (today.month, today.day) < (date_of_birth.month, date_of_birth.day):
        age -= 1
    return age
