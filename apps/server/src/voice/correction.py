import json
import logging
from dataclasses import dataclass

from openai import AsyncOpenAI

from src.voice.limits import admitted_correction_call

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class Correction:
    error_type: str
    original: str
    corrected: str
    explanation: str

    @property
    def has_error(self) -> bool:
        return self.error_type != "none"

    def as_dict(self) -> dict[str, str]:
        return {
            "error_type": self.error_type,
            "original": self.original,
            "corrected": self.corrected,
            "explanation": self.explanation,
        }


CORRECTION_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "error_type": {
            "type": "string",
            "enum": ["none", "grammar", "vocab", "pronunciation"],
        },
        "original": {"type": "string"},
        "corrected": {"type": "string"},
        "explanation": {"type": "string"},
    },
    "required": ["error_type", "original", "corrected", "explanation"],
}


async def detect_correction(
    client: AsyncOpenAI,
    model: str,
    user_text: str,
    language: str,
    mode: str = "standard",
) -> Correction | None:
    """Detect one useful language error without blocking the main response."""
    try:
        async with admitted_correction_call() as admitted:
            if not admitted:
                logger.warning("correction_analysis_deferred")
                return None
            response = await client.chat.completions.create(
                model=model,
                temperature=0,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a precise language correction detector. "
                            "Analyze the learner's "
                            f"{language} utterance. Identify at most one meaningful "
                            "grammar or vocabulary mistake. Only label pronunciation "
                            "when a pronunciation signal is explicitly available; "
                            "text alone cannot prove pronunciation. If there is no "
                            "meaningful mistake, return error_type none and empty "
                            "original and corrected fields. Keep the explanation "
                            "generic and kind. "
                            + (
                                "In dyslexia-friendly mode, do not penalize "
                                "spelling-only mechanics; focus on comprehension, "
                                "grammar, or vocabulary instead."
                                if mode == "dyslexia-friendly"
                                else ""
                            )
                        ),
                    },
                    {"role": "user", "content": user_text},
                ],
                response_format={
                    "type": "json_schema",
                    "json_schema": {
                        "name": "language_correction",
                        "strict": True,
                        "schema": CORRECTION_SCHEMA,
                    },
                },
            )
        content = response.choices[0].message.content
        if not content:
            return None
        payload = json.loads(content)
        correction = Correction(**payload)
        return correction if correction.has_error else None
    except Exception:
        logger.exception("Correction detection failed")
        return None
