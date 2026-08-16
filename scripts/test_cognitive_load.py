"""Test session-relative learning-pace detection without services or a database."""

import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1] / "apps/server"))

from src.voice.cognitive_load import CognitiveLoadState


def main() -> None:
    state = CognitiveLoadState(
        session_id="test-session",
        learner_id="test-learner",
        mode="adhd-friendly",
        database_url="postgresql://unused",
        connection=None,
    )
    state.pause_samples = [0.4, 0.5, 0.45]
    state.latency_samples = [0.8, 0.9, 0.85]
    state.disfluency_samples = [0, 0, 0]
    state.baseline_ready = True
    state.last_agent_finished_at = time.perf_counter() - 8.0
    state.note_user_started()
    snapshot, changed = state.observe_user(
        "um, I mean, ... I, uh, need to start again",
        {
            "words": [
                {"start": 0.0, "end": 0.4},
                {"start": 3.5, "end": 3.9},
            ]
        },
    )
    assert changed is True
    assert snapshot.high_load is True
    assert snapshot.average_pause_seconds > 1.0
    assert snapshot.response_latency_seconds > 3.0
    assert snapshot.disfluency_count >= 3
    print("cognitive-load test passed: baseline deviation triggered pace adjustment")


if __name__ == "__main__":
    main()
