"""Small in-process admission controls for the single-process demo server."""

from __future__ import annotations

import asyncio
import logging
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

logger = logging.getLogger(__name__)


def _positive_int(name: str, default: int) -> int:
    try:
        value = int(os.environ.get(name, str(default)))
    except ValueError:
        return default
    return max(1, value)


def _positive_float(name: str, default: float) -> float:
    try:
        value = float(os.environ.get(name, str(default)))
    except ValueError:
        return default
    return max(0.1, value)


# Keep the default below Deepgram Flux TTS streaming's documented lowest
# self-serve regional concurrency so the demo queues rather than bursts.
MAX_VOICE_SESSIONS = _positive_int("VOICE_MAX_CONCURRENT_SESSIONS", 4)
MAX_CORRECTION_CALLS = _positive_int("CORRECTION_MAX_CONCURRENT_CALLS", 2)
QUEUE_TIMEOUT_SECONDS = _positive_float("VOICE_QUEUE_TIMEOUT_SECONDS", 8.0)

_voice_sessions = asyncio.Semaphore(MAX_VOICE_SESSIONS)
_correction_calls = asyncio.Semaphore(MAX_CORRECTION_CALLS)
_learner_locks: dict[str, asyncio.Lock] = {}
_learner_locks_guard = asyncio.Lock()


async def _learner_lock(learner_id: str) -> asyncio.Lock:
    async with _learner_locks_guard:
        return _learner_locks.setdefault(learner_id, asyncio.Lock())


@asynccontextmanager
async def admitted_voice_session(learner_id: str) -> AsyncIterator[bool]:
    """Wait briefly for a per-learner and global voice slot, then release it."""
    learner_lock = await _learner_lock(learner_id)
    try:
        await asyncio.wait_for(learner_lock.acquire(), timeout=QUEUE_TIMEOUT_SECONDS)
    except TimeoutError:
        logger.warning("voice_session_queue_timeout learner_id=%s", learner_id)
        yield False
        return

    try:
        try:
            await asyncio.wait_for(
                _voice_sessions.acquire(), timeout=QUEUE_TIMEOUT_SECONDS
            )
        except TimeoutError:
            logger.warning("voice_session_capacity_timeout learner_id=%s", learner_id)
            yield False
            return

        logger.info(
            "voice_session_admitted learner_id=%s max_sessions=%s",
            learner_id,
            MAX_VOICE_SESSIONS,
        )
        try:
            yield True
        finally:
            _voice_sessions.release()
    finally:
        learner_lock.release()


@asynccontextmanager
async def admitted_correction_call() -> AsyncIterator[bool]:
    """Queue correction analysis separately from the primary tutor response."""
    try:
        await asyncio.wait_for(
            _correction_calls.acquire(), timeout=QUEUE_TIMEOUT_SECONDS
        )
    except TimeoutError:
        logger.warning("correction_call_queue_timeout")
        yield False
        return

    try:
        yield True
    finally:
        _correction_calls.release()
