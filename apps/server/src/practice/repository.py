import logging
from datetime import UTC, date, datetime, time
from typing import Any

import asyncpg  # type: ignore[import-untyped]

from src.practice.engine import review_card, serialize_card
from src.voice.correction import Correction

logger = logging.getLogger(__name__)


def item_payload(row: Any) -> dict[str, Any]:
    data = dict(row)
    fsrs = serialize_card_from_row(data)
    return {
        "id": data["id"],
        "learnerId": data["learner_id"],
        "sessionId": data.get("session_id"),
        "errorType": data["error_type"],
        "originalText": data["original_text"],
        "correctAnswer": data["correct_answer"],
        "explanation": data["explanation"],
        "state": fsrs["state"],
        "difficulty": fsrs["difficulty"],
        "stability": fsrs["stability"],
        "lastReview": fsrs["last_review"],
        "dueDate": fsrs["due_date"],
        "retrievability": fsrs["retrievability"],
        "reviewCount": data["review_count"],
    }


def serialize_card_from_row(row: Any) -> dict[str, Any]:
    from src.practice.engine import card_from_row

    return serialize_card(card_from_row(row))


async def create_practice_item(
    database_url: str,
    learner_id: str,
    session_id: str,
    correction: Correction,
) -> dict[str, Any] | None:
    from fsrs import Card

    card = Card()
    try:
        connection = await asyncpg.connect(database_url)
        try:
            row = await connection.fetchrow(
                """
                INSERT INTO practice_items
                    (learner_id, session_id, error_type, original_text, correct_answer,
                     explanation, fsrs_state, fsrs_step, difficulty, stability,
                     last_review, due_date)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
                RETURNING *
                """,
                learner_id,
                session_id,
                correction.error_type,
                correction.original,
                correction.corrected,
                correction.explanation,
                card.state.value,
                card.step,
                card.difficulty,
                card.stability,
                card.last_review,
                card.due,
            )
            return item_payload(row) if row else None
        finally:
            await connection.close()
    except Exception:
        logger.exception("Unable to persist FSRS practice item")
        return None


async def get_due_items(
    database_url: str, learner_id: str, limit: int = 20
) -> list[dict[str, Any]]:
    today_end = datetime.combine(date.today(), time.max, tzinfo=UTC)
    connection = await asyncpg.connect(database_url)
    try:
        rows = await connection.fetch(
            """
            SELECT * FROM practice_items
            WHERE learner_id = $1 AND due_date <= $2
            ORDER BY due_date ASC
            LIMIT $3
            """,
            learner_id,
            today_end,
            max(1, min(limit, 100)),
        )
        return [item_payload(row) for row in rows]
    finally:
        await connection.close()


async def get_all_items(
    database_url: str, learner_id: str, limit: int = 100
) -> list[dict[str, Any]]:
    connection = await asyncpg.connect(database_url)
    try:
        rows = await connection.fetch(
            """
            SELECT * FROM practice_items
            WHERE learner_id = $1
            ORDER BY due_date ASC, id ASC
            LIMIT $2
            """,
            learner_id,
            max(1, min(limit, 200)),
        )
        return [item_payload(row) for row in rows]
    finally:
        await connection.close()


async def review_item(
    database_url: str,
    item_id: int,
    learner_id: str,
    answer_text: str,
    is_correct: bool,
    rating: int | None,
    input_mode: str,
    session_id: str | None,
) -> dict[str, Any] | None:
    connection = await asyncpg.connect(database_url)
    try:
        async with connection.transaction():
            row = await connection.fetchrow(
                "SELECT * FROM practice_items WHERE id = $1 AND learner_id = $2 FOR UPDATE",
                item_id,
                learner_id,
            )
            if row is None:
                return None
            _, update = review_card(row, is_correct, rating)
            await connection.execute(
                """
                UPDATE practice_items
                SET fsrs_state = $1, fsrs_step = $2, difficulty = $3, stability = $4,
                    last_review = $5, due_date = $6, review_count = review_count + 1,
                    lapses = lapses + $7, updated at = NOW()
                WHERE id = $8 AND learner_id = $9
                """,
                update["fsrs_state"],
                update["fsrs_step"],
                update["difficulty"],
                update["stability"],
                update["last_review"],
                update["due_date"],
                1 if not is_correct else 0,
                item_id,
                learner_id,
            )
            await connection.execute(
                """
                INSERT INTO practice_reviews
                    (practice_item_id, learner_id, session_id, answer_text, input_mode,
                     rating, is_correct, due_before, due_after, retrievability)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                """,
                item_id,
                learner_id,
                session_id,
                answer_text,
                input_mode,
                update["rating"],
                is_correct,
                row["due_date"],
                update["due_date"],
                update["retrievability"],
            )
            refreshed = await connection.fetchrow(
                "SELECT * FROM practice_items WHERE id = $1", item_id
            )
            payload = item_payload(refreshed)
            payload["review"] = update
            return payload
    finally:
        await connection.close()
