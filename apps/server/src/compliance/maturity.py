import logging
from datetime import UTC, datetime
from typing import Any

import asyncpg  # type: ignore[import-untyped]

from src.compliance.models import is_minor_for_date

logger = logging.getLogger(__name__)


async def run_maturity_check(database_url: str) -> dict[str, Any]:
    """Daily deterministic check; production should schedule this once per day."""
    connection = await asyncpg.connect(database_url)
    transitions: list[dict[str, Any]] = []
    try:
        rows = await connection.fetch("SELECT * FROM learner_profiles WHERE is_minor = TRUE")
        for row in rows:
            if is_minor_for_date(row["date_of_birth"]):
                continue
            transition = await connection.fetchrow(
                """
                INSERT INTO maturity_transitions (learner_id)
                VALUES ($1)
                RETURNING id, learner_id, detected_at, production_action
                """,
                row["learner_id"],
            )
            await connection.execute(
                """
                UPDATE learner_profiles
                SET is_minor = FALSE,
                    consent_status = 'not_required',
                    maturity_transition_logged_at = NOW(),
                    updated_at = NOW()
                WHERE learner_id = $1
                """,
                row["learner_id"],
            )
            logger.info(
                "maturity_transition learner_id=%s action=prompt_ratify_or_delete_historical_data",
                row["learner_id"],
            )
            transitions.append(dict(transition))
        return {
            "checked_at": datetime.now(UTC),
            "checked_profiles": len(rows),
            "transitions": transitions,
            "production_note": (
                "Prompt the now-adult user to ratify or delete historical data; "
                "demo only logs this transition."
            ),
        }
    finally:
        await connection.close()
