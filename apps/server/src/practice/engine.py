from datetime import UTC, datetime
from typing import Any

from fsrs import Card, Rating, Scheduler, State

FSRS_STATE_NAMES = {
    State.Learning: "learning",
    State.Review: "review",
    State.Relearning: "relearning",
}


def scheduler() -> Scheduler:
    return Scheduler()


def card_from_row(row: Any) -> Card:
    return Card(
        card_id=int(row["id"]),
        state=State(int(row["fsrs_state"] or State.Learning.value)),
        step=row["fsrs_step"],
        stability=row["stability"],
        difficulty=row["difficulty"],
        due=row["due_date"],
        last_review=row["last_review"],
    )


def rating_from_submission(is_correct: bool, rating: int | None) -> Rating:
    selected = (
        rating if rating is not None else (Rating.Good.value if is_correct else Rating.Again.value)
    )
    selected = max(Rating.Again.value, min(Rating.Easy.value, int(selected)))
    return Rating(selected)


def serialize_card(card: Card, active_scheduler: Scheduler | None = None) -> dict[str, Any]:
    active_scheduler = active_scheduler or scheduler()
    now = datetime.now(UTC)
    return {
        "state": FSRS_STATE_NAMES[card.state],
        "fsrs_state": card.state.value,
        "fsrs_step": card.step,
        "difficulty": card.difficulty,
        "stability": card.stability,
        "last_review": card.last_review,
        "due_date": card.due,
        "retrievability": active_scheduler.get_card_retrievability(card, now),
    }


def review_card(
    row: Any, is_correct: bool, rating: int | None = None
) -> tuple[Card, dict[str, Any]]:
    active_scheduler = scheduler()
    card = card_from_row(row)
    selected_rating = rating_from_submission(is_correct, rating)
    updated_card, review_log = active_scheduler.review_card(
        card,
        selected_rating,
        review_datetime=datetime.now(UTC),
    )
    state = serialize_card(updated_card, active_scheduler)
    state["rating"] = review_log.rating.value
    state["review_datetime"] = review_log.review_datetime
    state["is_correct"] = is_correct
    return updated_card, state
