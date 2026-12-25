"""Regression checks for defects found by the hostile QA audit."""
from pathlib import Path

from src.voice.cognitive_load import CognitiveLoadState
from src.voice.config import VoiceConfig


def main() -> None:
    schema = Path("apps/server/src/db/schema.sql").read_text(encoding="utf-8")
    assert "detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()" in schema
    assert "detecte    detecte" not in schema

    repository = Path("apps/server/src/practice/repository.py").read_text(
        encoding="utf-8"
    )
    assert "updated_at = NOW()" in repository
    assert "updated at = NOW()" not in repository

    config = VoiceConfig(
        stt_api_key="",
        llm_api_key="",
        tts_voice_id="test",
        llm_model="test",
        correction_model="test",
        database_url="postgresql://unused",
        default_language="English",
        default_level="beginner",
    )
    standard_prompt = config.system_prompt(
        "English",
        "beginner",
        mode="standard",
        session_length="standard",
        spelling_penalty_enabled=True,
    )
    micro_prompt = config.system_prompt(
        "English",
        "beginner",
        mode="adhd-friendly",
        session_length="micro",
        spelling_penalty_enabled=False,
    )
    assert standard_prompt != micro_prompt
    assert "micro-session" in micro_prompt
    assert "Do not penalize spelling-only mechanics" in micro_prompt

    standard_state = CognitiveLoadState(
        session_id="standard",
        learner_id="learner",
        mode="standard",
        database_url="postgresql://unused",
        connection=None,
        session_length="standard",
    )
    micro_state = CognitiveLoadState(
        session_id="micro",
        learner_id="learner",
        mode="adhd-friendly",
        database_url="postgresql://unused",
        connection=None,
        session_length="micro",
    )
    assert standard_state.segment_duration_seconds == 180.0
    assert micro_state.segment_duration_seconds == 120.0
    assert standard_state.next_break_at == 180.0
    assert micro_state.next_break_at == 120.0

    # Syllabification regression test for dyslexia accommodation
    from src.voice.correction import syllabify_text
    assert syllabify_text("yesterday") == ["yes", "ter", "day"]
    assert syllabify_text("attended") == ["at", "ten", "ded"]
    assert syllabify_text("sister") == ["sis", "ter"]
    assert len(syllabify_text("She went to school yesterday")) >= 7

    # Dynamic level prompt verification
    beginner_prompt = config.system_prompt(
        "English",
        "beginner",
        {"overall_level": "beginner"},
        mode="standard",
    )
    advanced_prompt = config.system_prompt(
        "English",
        "advanced",
        {"overall_level": "advanced"},
        mode="standard",
    )
    assert "proficiency level: beginner" in beginner_prompt
    assert "proficiency level: advanced" in advanced_prompt
    assert beginner_prompt != advanced_prompt

    print("regression contracts passed: SQL, prompts, syllabification, and session preferences")


if __name__ == "__main__":
    main()
