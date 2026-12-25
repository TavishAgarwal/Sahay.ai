"""Offline FSRS simulation for the judge demo; no database or API keys required."""

from datetime import UTC, datetime, timedelta

from fsrs import Card, Rating, Scheduler


def main() -> None:
    scheduler = Scheduler(enable_fuzzing=False)
    start = datetime(2026, 8, 16, 9, 0, tzinfo=UTC)
    cards = [Card(card_id=index + 1, due=start) for index in range(3)]
    snapshots: list[tuple[int, int, datetime, float | None, float | None]] = []
    ratings = [Rating.Again, Rating.Good, Rating.Easy]

    for day in range(7):
        now = start + timedelta(days=day)
        for index, card in enumerate(cards):
            if card.due > now:
                continue
            card, review_log = scheduler.review_card(
                card, ratings[index], review_datetime=now
            )
            cards[index] = card
            snapshots.append((day, index, card.due, card.stability, card.difficulty))
            assert review_log.review_datetime == now

    assert len(snapshots) >= 3
    due_dates = [card.due for card in cards]
    assert max(due_dates) > min(due_dates), "retention ratings should spread due dates"
    assert (
        cards[2].stability is not None
        and cards[1].stability is not None
        and cards[2].stability > cards[1].stability
    )
    print("FSRS week simulation passed")
    for day, index, due, stability, difficulty in snapshots:
        print(
            f"day={day} item={index + 1} due={due.isoformat()} stability={stability:.2f} difficulty={difficulty:.2f}"
        )
    print(
        "final due-date spread:",
        min(due_dates).isoformat(),
        "to",
        max(due_dates).isoformat(),
    )


if __name__ == "__main__":
    main()
