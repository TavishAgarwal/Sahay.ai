"""Add sample FSRS practice items so /practice and /dashboard work without a voice session.

    PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/seed_practice_data.py

Running it again leaves existing sample items alone. Pass --reset to replace them;
only items this script created are removed.
"""

import argparse
import asyncio
import os
import sys

import asyncpg
from dotenv import load_dotenv
from src.practice.repository import create_practice_item, review_item
from src.voice.correction import Correction

SEED_SESSION_ID = "sample-data"

# Each correction is paired with the ratings already given to it (1 = again, 3 = good, 4 = easy),
# so the dashboard shows a mix of new, learning and scheduled items.
SAMPLES: list[tuple[Correction, list[int]]] = [
    (
        Correction(
            "grammar",
            "Yesterday I go to the market",
            "Yesterday I went to the market",
            "Use the past form 'went' for something that happened yesterday.",
        ),
        [],
    ),
    (
        Correction(
            "grammar",
            "She don't like tea",
            "She doesn't like tea",
            "With he, she or it, use 'doesn't' instead of 'don't'.",
        ),
        [],
    ),
    (
        Correction(
            "vocab",
            "Please open the light",
            "Please turn on the light",
            "In English we 'turn on' a light rather than 'open' it.",
        ),
        [],
    ),
    (
        Correction(
            "grammar",
            "I am living here since 2020",
            "I have been living here since 2020",
            "Use 'have been living' for something that started in the past and still continues.",
        ),
        [1],
    ),
    (
        Correction(
            "vocab",
            "I passed out of college last year",
            "I graduated from college last year",
            "'Pass out' usually means to faint. Use 'graduate from' for finishing college.",
        ),
        [3],
    ),
    (
        Correction(
            "grammar",
            "He is more taller than me",
            "He is taller than me",
            "'Taller' already compares, so 'more' is not needed.",
        ),
        [4],
    ),
]


async def seed(database_url: str, learner_id: str, reset: bool) -> int:
    connection = await asyncpg.connect(database_url)
    try:
        if reset:
            await connection.execute(
                "DELETE FROM practice_items WHERE learner_id = $1 AND session_id = $2",
                learner_id,
                SEED_SESSION_ID,
            )
        existing = await connection.fetchval(
            "SELECT COUNT(*) FROM practice_items WHERE learner_id = $1 AND session_id = $2",
            learner_id,
            SEED_SESSION_ID,
        )
    finally:
        await connection.close()

    if existing:
        print(f"{learner_id} already has {existing} sample items. Use --reset to replace them.")
        return 0

    for correction, ratings in SAMPLES:
        item = await create_practice_item(database_url, learner_id, SEED_SESSION_ID, correction)
        if item is None:
            print("Could not save the sample items. Has schema.sql been applied?", file=sys.stderr)
            return 1
        for rating in ratings:
            correct = rating > 1
            await review_item(
                database_url,
                item["id"],
                learner_id,
                correction.corrected if correct else correction.original,
                correct,
                rating,
                "text",
                SEED_SESSION_ID,
            )
    print(f"Added {len(SAMPLES)} sample practice items for {learner_id}.")
    return 0


def main() -> int:
    load_dotenv()
    parser = argparse.ArgumentParser(description="Add sample FSRS practice items.")
    parser.add_argument(
        "--learner-id",
        default="demo-learner",
        help="defaults to demo-learner, used without sign-in when ALLOW_DEMO_CONSENT=true",
    )
    parser.add_argument("--reset", action="store_true", help="replace existing sample items")
    args = parser.parse_args()
    database_url = os.environ.get(
        "DATABASE_URL", "postgresql://sahay:sahay@localhost:5432/sahay"
    )
    try:
        return asyncio.run(seed(database_url, args.learner_id, args.reset))
    except (OSError, asyncpg.PostgresError) as error:
        print(f"Practice database problem: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
