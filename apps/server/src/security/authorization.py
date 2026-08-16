from __future__ import annotations

from typing import Any

import asyncpg  # type: ignore[import-untyped]


async def get_eligible_profile(database_url: str, learner_id: str) -> dict[str, Any] | None:
    connection = await asyncpg.connect(database_url)
    try:
        row = await connection.fetchrow(
            """
            SELECT learner_id, is_minor, consent_status
            FROM learner_profiles
            WHERE learner_id = $1
            """,
            learner_id,
        )
        if row is None:
            return None
        if row["is_minor"] and row["consent_status"] != "demo_verified":
            return None
        return dict(row)
    finally:
        await connection.close()


async def tracking_allowed(database_url: str, learner_id: str) -> bool:
    profile = await get_eligible_profile(database_url, learner_id)
    if profile is None:
        return False
    if profile.get("is_minor"):
        return False
    return profile.get("consent_status") != "pending_parental_consent"
