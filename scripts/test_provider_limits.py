"""Offline check for the single-process provider admission safeguards."""

import asyncio

from src.voice.limits import admitted_voice_session


async def main() -> None:
    active = 0
    peak = 0
    same_learner_overlap = False
    learner_active: set[str] = set()
    guard = asyncio.Lock()

    async def worker(learner_id: str) -> None:
        nonlocal active, peak, same_learner_overlap
        async with admitted_voice_session(learner_id) as admitted:
            if not admitted:
                raise AssertionError(f"unexpected queue timeout for {learner_id}")
            async with guard:
                if learner_id in learner_active:
                    same_learner_overlap = True
                learner_active.add(learner_id)
                active += 1
                peak = max(peak, active)
            await asyncio.sleep(0.03)
            async with guard:
                active -= 1
                learner_active.remove(learner_id)

    await asyncio.gather(*(worker(f"learner-{index}") for index in range(8)))
    assert peak <= 4, f"voice admission exceeded cap: {peak}"
    assert not same_learner_overlap, "same learner received overlapping sessions"
    print(f"provider admission: passed (peak={peak}, cap=4)")


if __name__ == "__main__":
    asyncio.run(main())
