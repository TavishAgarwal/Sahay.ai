import json
import logging
from datetime import UTC, date, datetime
from typing import Any

import asyncpg  # type: ignore[import-untyped]

from src.compliance.models import (
    OnboardingRequest,
    ParentalConsentDemoRequest,
    is_minor_for_date,
)

logger = logging.getLogger(__name__)


async def upsert_learner_profile(database_url: str, request: OnboardingRequest) -> dict[str, Any]:
    if request.date_of_birth > date.today():
        raise ValueError("Date of birth cannot be in the future")
    is_minor = is_minor_for_date(request.date_of_birth)
    status = "pending_parental_consent" if is_minor else "not_required"
    connection = await asyncpg.connect(database_url)
    try:
        row = await connection.fetchrow(
            """
            INSERT INTO learner_profiles
                (learner_id, display_name, date_of_birth, is_minor, target_language, consent_status)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (learner_id) DO UPDATE SET
                display_name = EXCLUDED.display_name,
                date_of_birth = EXCLUDED.date_of_birth,
                is_minor = EXCLUDED.is_minor,
                target_language = EXCLUDED.target_language,
                consent_status = CASE
                    WHEN learner_profiles.consent_status = 'demo_verified' AND EXCLUDED.is_minor
                        THEN learner_profiles.consent_status
                    ELSE EXCLUDED.consent_status
                END,
                updated_at = NOW()
            RETURNING *
            """,
            request.learner_id,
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
                request.learner_id,
                (
                    "Voice conversation, learner corrections, proficiency state, and "
                    "spaced-repetition practice items."
                ),
            )
        return profile_payload(row)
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
    database_url: str, request: ParentalConsentDemoRequest
) -> dict[str, Any]:
    connection = await asyncpg.connect(database_url)
    try:
        async with connection.transaction():
            profile = await connection.fetchrow(
                "SELECT * FROM learner_profiles WHERE learner_id = $1 FOR UPDATE",
                request.learner_id,
            )
            if profile is None:
                raise LookupError("Learner profile not found")
            if not profile["is_minor"]:
                raise ValueError("Parental consent is only required for a minor profile")
            record = await connection.fetchrow(
                """
                INSERT INTO consent_records
                    (learner_id, consent_type, scope_description,
                     verification_method, verification_status, guardian_name,
                     guardian_contact, metadata_json)
                VALUES ($1, 'parental_guardian', $2,
                        'demo_stub_not_real_verification', 'demo_verified',
                        $3, $4, $5::jsonb)
                RETURNING id, recorded_at
                """,
                request.learner_id,
                request.scope_description,
                request.guardian_name,
                request.guardian_contact,
                '{"production_note":"Replace with DigiLocker or OTP verification."}',
            )
            await connection.execute(
                """
                UPDATE learner_profiles
                SET consent_status = 'demo_verified', updated_at = NOW()
                WHERE learner_id = $1
                """,
                request.learner_id,
            )
            return {
                "learner_id": request.learner_id,
                "consent_status": "demo_verified",
                "consent_record_id": record["id"],
                "recorded_at": record["recorded_at"],
                "demo_notice": (
                    "In production this step verifies a parent/guardian via "
                    "DigiLocker or OTP; for this demo we simulate that verification."
                ),
            }
    finally:
        await connection.close()


# TRACKING: gated by is_minor
async def record_tracking_event(
    database_url: str, learner_id: str, event_name: str, payload: dict[str, object]
) -> dict[str, Any]:
    connection = await asyncpg.connect(database_url)
    try:
        profile = await connection.fetchrow(
            "SELECT is_minor FROM learner_profiles WHERE learner_id = $1", learner_id
        )
        if profile and profile["is_minor"]:
            return {"recorded": False, "reason": "tracking_disabled_for_minor"}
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
