import logging
from dataclasses import dataclass
from datetime import UTC, datetime

import asyncpg  # type: ignore[import-untyped]

from src.voice.correction import Correction

logger = logging.getLogger(__name__)
SKILLS = ("vocab", "grammar", "listening")


@dataclass(frozen=True)
class ProficiencyProfile:
    learner_id: str
    vocab_score: int
    grammar_score: int
    listening_score: int

    def level_for(self, skill: str) -> str:
        score = getattr(self, f"{skill}_score")
        if score >= 70:
            return "advanced"
        if score >= 40:
            return "intermediate"
        return "beginner"

    @property
    def overall_level(self) -> str:
        average = sum(self.score_for(skill) for skill in SKILLS) / len(SKILLS)
        if average >= 70:
            return "advanced"
        if average >= 40:
            return "intermediate"
        return "beginner"

    def score_for(self, skill: str) -> int:
        return int(getattr(self, f"{skill}_score"))

    def as_dict(self) -> dict[str, object]:
        return {
            "learner_id": self.learner_id,
            "vocab_score": self.vocab_score,
            "grammar_score": self.grammar_score,
            "listening_score": self.listening_score,
            "vocab_level": self.level_for("vocab"),
            "grammar_level": self.level_for("grammar"),
            "listening_level": self.level_for("listening"),
            "overall_level": self.overall_level,
        }


def default_profile(learner_id: str) -> ProficiencyProfile:
    return ProficiencyProfile(learner_id, 50, 50, 50)


def skill_for_correction(correction: Correction | None) -> str | None:
    if correction is None:
        return None
    if correction.error_type == "grammar":
        return "grammar"
    if correction.error_type == "vocab":
        return "vocab"
    if correction.error_type == "pronunciation":
        return "listening"
    return None


def apply_result(profile: ProficiencyProfile, correction: Correction | None) -> ProficiencyProfile:
    scores = {skill: profile.score_for(skill) for skill in SKILLS}
    skill = skill_for_correction(correction)
    if skill is None:
        for name in SKILLS:
            scores[name] = min(100, scores[name] + 1)
    else:
        scores[skill] = max(0, scores[skill] - 3)
    return ProficiencyProfile(
        profile.learner_id,
        scores["vocab"],
        scores["grammar"],
        scores["listening"],
    )


async def get_profile(database_url: str, learner_id: str) -> ProficiencyProfile:
    try:
        connection = await asyncpg.connect(database_url)
        try:
            await connection.execute(
                """
                INSERT INTO learner_proficiency (learner_id)
                VALUES ($1)
                ON CONFLICT (learner_id) DO NOTHING
                """,
                learner_id,
            )
            row = await connection.fetchrow(
                """
                SELECT learner_id, vocab_score, grammar_score, listening_score
                FROM learner_proficiency
                WHERE learner_id = $1
                """,
                learner_id,
            )
        finally:
            await connection.close()
        if row is None:
            return default_profile(learner_id)
        return ProficiencyProfile(
            row["learner_id"],
            row["vocab_score"],
            row["grammar_score"],
            row["listening_score"],
        )
    except Exception:
        logger.exception("Unable to read learner proficiency")
        return default_profile(learner_id)


async def record_result(
    database_url: str,
    learner_id: str,
    user_text: str,
    agent_text: str,
    occurred_at: datetime,
    latency_ms: float,
    correction: Correction | None,
) -> ProficiencyProfile:
    profile = await get_profile(database_url, learner_id)
    updated = apply_result(profile, correction)
    connection = None
    try:
        connection = await asyncpg.connect(database_url)
        await connection.execute(
            """
            INSERT INTO learner_proficiency
                (learner_id, vocab_score, grammar_score, listening_score, updated_at)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (learner_id) DO UPDATE SET
                vocab_score = EXCLUDED.vocab_score,
                grammar_score = EXCLUDED.grammar_score,
                listening_score = EXCLUDED.listening_score,
                updated_at = EXCLUDED.updated_at
            """,
            learner_id,
            updated.vocab_score,
            updated.grammar_score,
            updated.listening_score,
            datetime.now(UTC),
        )
        await connection.execute(
            """
            INSERT INTO conversation_turns
                (learner_id, user_text, agent_text, occurred_at,
                 round_trip_latency_ms, correction_json,
                 vocab_score, grammar_score, listening_score)
            VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)
            """,
            learner_id,
            user_text,
            agent_text,
            occurred_at.astimezone(UTC),
            latency_ms,
            json_text(correction),
            updated.vocab_score,
            updated.grammar_score,
            updated.listening_score,
        )
    except Exception:
        logger.exception("Unable to persist proficiency result")
    finally:
        if connection is not None:
            await connection.close()
    return updated


def json_text(correction: Correction | None) -> str:
    if correction is None:
        return "null"
    import json

    return json.dumps(correction.as_dict())
