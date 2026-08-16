import logging
from datetime import UTC, datetime

import asyncpg  # type: ignore[import-untyped]

logger = logging.getLogger(__name__)


async def log_turn(
    database_url: str,
    user_text: str,
    agent_text: str,
    started_at: datetime,
    latency_ms: float,
    learner_id: str = "demo-learner",
) -> None:
    """Backward-compatible basic turn logger."""
    try:
        connection = await asyncpg.connect(database_url)
        try:
            await connection.execute(
                """
                INSERT INTO conversation_turns
                    (learner_id, user_text, agent_text, occurred_at, round_trip_latency_ms)
                VALUES ($1, $2, $3, $4, $5)
                """,
                learner_id,
                user_text,
                agent_text,
                started_at.astimezone(UTC),
                latency_ms,
            )
        finally:
            await connection.close()
    except Exception:
        logger.exception("Unable to persist conversation turn")
