"""Optional Deepgram Hinglish smoke test.

Set DEEPGRAM_API_KEY, HINGLISH_AUDIO_PATH, and HINGLISH_EXPECTED before running.
It intentionally skips rather than inventing an accuracy result when either the
provider key or a real code-switched audio fixture is unavailable.
"""

import os
import sys
from pathlib import Path
from urllib.request import Request, urlopen


def main() -> None:
    key = os.environ.get("DEEPGRAM_API_KEY")
    audio_path = os.environ.get("HINGLISH_AUDIO_PATH")
    expected = os.environ.get(
        "HINGLISH_EXPECTED", "mujhe kal market jaana tha but i was very tired"
    )
    if not key or not audio_path:
        print(
            "Hinglish STT accuracy: skipped (set DEEPGRAM_API_KEY and HINGLISH_AUDIO_PATH for a live fixture)"
        )
        return
    path = Path(audio_path)
    if not path.exists():
        raise SystemExit(f"Hinglish audio fixture not found: {path}")
    request = Request(
        "https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&language=en-US",
        data=path.read_bytes(),
        headers={"Authorization": f"Token {key}", "Content-Type": "audio/wav"},
        method="POST",
    )
    with urlopen(request, timeout=20) as response:
        import json

        payload = json.loads(response.read())
    transcript = payload["results"]["channels"][0]["alternatives"][0][
        "transcript"
    ].lower()
    expected_tokens = [token for token in expected.lower().split() if len(token) > 2]
    matched = sum(token in transcript for token in expected_tokens)
    score = matched / max(1, len(expected_tokens))
    print(f"Hinglish STT token recall: {score:.2%}")
    print(f"Transcript: {transcript}")
    if score < 0.5:
        sys.exit("Hinglish STT smoke test below 50% expected-token recall")


if __name__ == "__main__":
    main()
