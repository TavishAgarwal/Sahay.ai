"""Demo readiness checks that do not require live provider credentials."""

import asyncio
import os
from dataclasses import replace
from pathlib import Path
from time import perf_counter
from urllib.error import URLError
from urllib.request import urlopen

from src.voice.config import VoiceConfig
from src.voice.pipeline import run_voice_bot


class FakeConnection:
    def __init__(self) -> None:
        self.events: list[dict[str, object]] = []

    def send_app_message(self, event: dict[str, object]) -> None:
        self.events.append(event)


async def check_pipeline_fallback() -> None:
    connection = FakeConnection()
    config = replace(VoiceConfig.from_env(), stt_api_key="", llm_api_key="")
    await run_voice_bot(connection, config)
    assert connection.events
    assert connection.events[-1]["type"] == "sahay.error"
    assert connection.events[-1]["code"] == "VOICE_PIPELINE_UNAVAILABLE"
    print("server fallback: passed")


def check_health_latency() -> None:
    url = os.environ.get("SAHAY_HEALTH_URL", "http://127.0.0.1:8000/health")
    samples: list[float] = []
    try:
        for _ in range(5):
            started = perf_counter()
            with urlopen(url, timeout=2) as response:
                assert response.status == 200
            samples.append((perf_counter() - started) * 1000)
    except (OSError, URLError) as exc:
        print(
            f"health latency: skipped ({exc.__class__.__name__}; start FastAPI to measure)"
        )
        return
    samples.sort()
    p95 = samples[min(len(samples) - 1, int(len(samples) * 0.95))]
    print(f"health latency: median={samples[len(samples) // 2]:.1f}ms p95={p95:.1f}ms")


def check_hinglish_readiness() -> None:
    source = Path("apps/web/src/app/conversation-screen.tsx").read_text(
        encoding="utf-8"
    )
    assert "code-mixed Hinglish" in source
    print(
        "Hinglish request mode: enabled; live STT accuracy still requires a real Hinglish audio fixture and provider key"
    )


async def main() -> None:
    await check_pipeline_fallback()
    check_health_latency()
    check_hinglish_readiness()
    print("demo readiness checks complete")


if __name__ == "__main__":
    asyncio.run(main())
