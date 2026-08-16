"""Simulate ten deliberate learner mistakes without requiring PostgreSQL or API keys."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1] / "apps/server"))

from src.voice.correction import Correction
from src.voice.proficiency import apply_result, default_profile

TURN_FIXTURES = [
    ("grammar", "She go to school yesterday", "She went to school yesterday"),
    ("vocab", "I am very boring", "I am very bored"),
    ("grammar", "He have two sisters", "He has two sisters"),
    ("vocab", "I did a mistake", "I made a mistake"),
    ("grammar", "They was happy", "They were happy"),
    ("vocab", "Please explain me this", "Please explain this to me"),
    ("grammar", "I have seen him yesterday", "I saw him yesterday"),
    ("vocab", "I assist to the meeting", "I attend the meeting"),
    ("grammar", "She don't like coffee", "She doesn't like coffee"),
    ("vocab", "I have 20 years", "I am 20 years old"),
]


def main() -> None:
    profile = default_profile("test-learner")
    initial = profile
    for error_type, original, corrected in TURN_FIXTURES:
        profile = apply_result(
            profile,
            Correction(
                error_type=error_type,
                original=original,
                corrected=corrected,
                explanation="Standard correction for the simulation.",
            ),
        )

    assert profile.grammar_score == initial.grammar_score - 15
    assert profile.vocab_score == initial.vocab_score - 15
    assert profile.listening_score == initial.listening_score
    assert profile.overall_level == "intermediate"
    print(
        "10-turn proficiency simulation passed: "
        f"grammar {initial.grammar_score}->{profile.grammar_score}, "
        f"vocab {initial.vocab_score}->{profile.vocab_score}, "
        f"listening {initial.listening_score}->{profile.listening_score}"
    )


if __name__ == "__main__":
    main()
