from datetime import UTC, datetime
from typing import Any

import asyncpg  # type: ignore[import-untyped]


async def finalize_session(database_url: str, learner_id: str, session_id: str) -> dict[str, Any]:
    """Finalize the event-triggered FSRS review batch for a completed session."""
    connection = await asyncpg.connect(database_url)
    try:
        reviewed = await connection.fetchval(
            """
            SELECT COUNT(*) FROM practice_reviews
            WHERE learner_id = $1 AND session_id = $2
            """,
            learner_id,
            session_id,
        )
        await connection.execute(
            """
            UPDATE practice_items
            SET updated_at = NOW()
            WHERE learner_id = $1 AND id IN (
                SELECT practice_item_id
                FROM practice_reviews
                WHERE learner_id = $1 AND session_id = $2
            )
            """,
            learner_id,
            session_id,
        )
        return {
            "session_id": session_id,
            "learner_id": learner_id,
            "reviewed_items": int(reviewed or 0),
            "finalized_at": datetime.now(UTC),
        }
    finally:
        await connection.close()
