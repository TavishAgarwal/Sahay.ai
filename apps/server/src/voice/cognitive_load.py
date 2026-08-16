import json
import logging
import re
import time
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any

import asyncpg  # type: ignore[import-untyped]

from src.security.authorization import tracking_allowed

logger = logging.getLogger(__name__)

FILLERS = re.compile(r"\b(um+|uh+|er+|like|you know|actually)\b", re.I)
RESTARTS = re.compile(r"\b( I mean | no, | sorry, | let me start again )", re.I)


@dataclass(frozen=True)
class LoadSnapshot:
    average_pause_seconds: float
    response_latency_seconds: float
    disfluency_count: int
    baseline_ready: bool
    high_load: bool

    def as_dict(self) -> dict[str, Any]:
        return {
            "average_pause_seconds": round(self.average_pause_seconds, 2),
            "response_latency_seconds": round(self.response_latency_seconds, 2),
            "disfluency_count": self.disfluency_count,
            "baseline_ready": self.baseline_ready,
            "high_load": self.high_load,
        }


@dataclass
class CognitiveLoadState:
    session_id: str
    learner_id: str
    mode: str
    database_url: str
    connection: Any
    session_length: str = "standard"
    started_at: float = field(default_factory=time.perf_counter)
    last_user_turn_at: float | None = None
    last_agent_finished_at: float | None = None
    pending_response_latency: float | None = None
    pause_samples: list[float] = field(default_factory=list)
    latency_samples: list[float] = field(default_factory=list)
    disfluency_samples: list[int] = field(default_factory=list)
    baseline_ready: bool = False
    high_load: bool = False
    next_break_at: float = field(init=False)
    segment_index: int = 1

    def __post_init__(self) -> None:
        self.next_break_at = self.segment_duration_seconds

    @property
    def segment_duration_seconds(self) -> float:
        return 120.0 if self.session_length == "micro" else 180.0

    def note_agent_finished(self) -> None:
        self.last_agent_finished_at = time.perf_counter()

    def note_user_started(self) -> None:
        now = time.perf_counter()
        if self.last_agent_finished_at is not None:
            self.pending_response_latency = now - self.last_agent_finished_at

    def observe_user(self, text: str, result: Any | None = None) -> tuple[LoadSnapshot, bool]:
        now = time.perf_counter()
        pause = now - self.last_user_turn_at if self.last_user_turn_at else 0.0
        response_latency = self.pending_response_latency or 0.0
        self.pending_response_latency = None
        fillers = len(FILLERS.findall(text))
        restarts = len(RESTARTS.findall(text))
        ellipses = text.count("...") + text.count("…")
        disfluencies = fillers + restarts + ellipses
        word_pause = self._word_pause_average(result)
        if word_pause > 0:
            self.pause_samples.append(word_pause)
        elif pause > 0:
            self.pause_samples.append(pause)
        if response_latency > 0:
            self.latency_samples.append(response_latency)
        self.disfluency_samples.append(disfluencies)
        self.last_user_turn_at = now
        if len(self.pause_samples) >= 3:
            self.baseline_ready = True
        previous = self.high_load
        self.high_load = self._crosses_baseline()
        return self.snapshot(), previous != self.high_load

    def snapshot(self) -> LoadSnapshot:
        return LoadSnapshot(
            self._recent_average(self.pause_samples),
            self._recent_average(self.latency_samples),
            sum(self.disfluency_samples[-3:]),
            self.baseline_ready,
            self.high_load,
        )

    def break_due(self) -> bool:
        elapsed = time.perf_counter() - self.started_at
        if elapsed < self.next_break_at:
            return False
        self.segment_index += 1
        self.next_break_at += self.segment_duration_seconds
        return True

    def _crosses_baseline(self) -> bool:
        if not self.baseline_ready:
            return False
        base_pause = self._baseline(self.pause_samples)
        base_latency = self._baseline(self.latency_samples)
        base_disfluency = self._baseline_int(self.disfluency_samples)
        recent_pause = self._recent_average(self.pause_samples)
        recent_latency = self._recent_average(self.latency_samples)
        recent_disfluency = sum(self.disfluency_samples[-3:]) / min(3, len(self.disfluency_samples))
        signals = [
            recent_pause > max(base_pause * 1.5, base_pause + 0.8),
            recent_latency > max(base_latency * 1.5, base_latency + 1.5),
            recent_disfluency > base_disfluency + 1.0,
        ]
        return sum(signals) >= 2

    @staticmethod
    def _word_pause_average(result: Any | None) -> float:
        if not isinstance(result, dict):
            return 0.0
        words = result.get("words")
        if not isinstance(words, list):
            return 0.0
        gaps: list[float] = []
        previous_end: float | None = None
        for word in words:
            if not isinstance(word, dict):
                continue
            start = word.get("start")
            end = word.get("end")
            if not isinstance(start, (int, float)) or not isinstance(end, (int, float)):
                continue
            if previous_end is not None and start > previous_end:
                gaps.append(start - previous_end)
            previous_end = end
        return sum(gaps) / len(gaps) if gaps else 0.0

    @staticmethod
    def _baseline(samples: list[float]) -> float:
        return sum(samples[:3]) / max(1, min(3, len(samples)))

    @staticmethod
    def _baseline_int(samples: list[int]) -> float:
        return sum(samples[:3]) / max(1, min(3, len(samples)))

    @staticmethod
    def _recent_average(samples: list[float]) -> float:
        recent = samples[-3:]
        return sum(recent) / max(1, len(recent))


async def _tracking_allowed(database_url: str, learner_id: str) -> bool:
    try:
        return await tracking_allowed(database_url, learner_id)
    except Exception:
        logger.exception("Unable to check tracking consent")
        return False


async def log_adaptation_event(
    database_url: str,
    session_id: str,
    learner_id: str,
    mode: str,
    event_type: str,
    reason: str,
    metrics: dict[str, Any],
) -> None:
    if not await _tracking_allowed(database_url, learner_id):
        return
    try:
        connection = await asyncpg.connect(database_url)
        try:
            await connection.execute(
                """
                INSERT INTO adaptation_events
                    (session_id, learner_id, mode, event_type, reason, metrics_json, occurred_at)
                VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
                """,
                session_id,
                learner_id,
                mode,
                event_type,
                reason,
                json.dumps(metrics),
                datetime.now(UTC),
            )
        finally:
            await connection.close()
    except Exception:
        logger.exception("Unable to persist learning-preference adaptation event")
