import json
import logging
import re
from dataclasses import dataclass

from openai import AsyncOpenAI

from src.voice.limits import admitted_correction_call

logger = logging.getLogger(__name__)


def syllabify_word(word: str) -> list[str]:
    """Break a single English word into approximate phonological syllables."""
    clean = re.sub(r"[^\w]", "", word)
    if not clean:
        return [word] if word else []
    if len(clean) <= 3:
        return [clean]
    tokens = re.findall(
        r"[bcdfghjklmnpqrstvwxz]*[aeiouy]+(?:[bcdfghjklmnpqrstvwxz]+(?=[bcdfghjklmnpqrstvwxz][aeiouy])|[bcdfghjklmnpqrstvwxz]*$)?",
        clean,
        re.I,
    )
    if tokens and "".join(tokens) == clean:
        return tokens
    return [clean]


def syllabify_text(text: str) -> list[str]:
    """Break a phrase or sentence into constituent phonological syllables for speech support."""
    words = text.strip().split()
    all_syllables: list[str] = []
    for word in words:
        all_syllables.extend(syllabify_word(word))
    return all_syllables if all_syllables else words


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
    spelling_penalty_enabled: bool = True,
) -> Correction | None:
    """Detect one useful language error without blocking the main response."""
    mode_instruction = {
        "standard": (
            "Give a concise explanation of the specific grammar or vocabulary "
            "rule that applies to this utterance."
        ),
        "adhd-friendly": (
            "Give a very short, plain-language explanation of the single most "
            "useful correction; keep it to one sentence and avoid extra detail."
        ),
        "dyslexia-friendly": (
            "Use clear, concrete wording and, when useful, repeat the corrected "
            "phrase in a speech-friendly form."
        ),
    }.get(mode, "Give a concise explanation tied to the specific error.")
    if spelling_penalty_enabled:
        spelling_instruction = (
            "Treat spelling accuracy as relevant only when it changes the intended "
            "word or obscures meaning."
        )
    else:
        spelling_instruction = (
            "Do not penalize spelling-only mechanics; focus on comprehension, "
            "grammar, vocabulary, or pronunciation."
        )
    prompt = (
        "You are a precise language correction detector. "
        f"Analyze the learner's {language} utterance. "
        "Identify at most one meaningful grammar or vocabulary mistake. "
        "Only label pronunciation when a pronunciation signal is explicitly "
        "available; text alone cannot prove pronunciation. "
        "If there is no meaningful mistake, return error_type none and empty "
        "original and corrected fields. "
        f"{mode_instruction} {spelling_instruction} "
        "Respond ONLY with a valid JSON object matching this schema:\n"
        '{"error_type": "none"|"grammar"|"vocab"|"pronunciation", '
        '"original": "<erroneous word/phrase>", '
        '"corrected": "<corrected word/phrase>", '
        '"explanation": "<short explanation>"}\n'
        "Do not write any introductory or conversational text, output only the JSON object."
    )
    try:
        async with admitted_correction_call() as admitted:
            if not admitted:
                logger.warning("correction_analysis_deferred")
                return None
            if model.startswith("gpt-"):
                response = await client.chat.completions.create(
                    model=model,
                    temperature=0,
                    messages=[
                        {"role": "system", "content": prompt},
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
            else:
                response = await client.chat.completions.create(
                    model=model,
                    temperature=0,
                    messages=[
                        {"role": "system", "content": prompt},
                        {"role": "user", "content": user_text},
                    ],
                )
        content = response.choices[0].message.content
        if not content:
            return None
        # Extract JSON object from content
        match = re.search(r"\{[\s\S]*\}", content)
        if not match:
            return None
        payload = json.loads(match.group(0))
        error_type = str(payload.get("error_type", "none")).lower()
        if "grammar" in error_type or "verb" in error_type or "tense" in error_type:
            norm_type = "grammar"
        elif "vocab" in error_type or "word" in error_type:
            norm_type = "vocab"
        elif "pronun" in error_type or "sound" in error_type:
            norm_type = "pronunciation"
        elif error_type in {"none", "no_error", "null", "false"}:
            norm_type = "none"
        else:
            norm_type = "grammar"
        correction = Correction(
            error_type=norm_type,
            original=str(payload.get("original", "")),
            corrected=str(payload.get("corrected", "")),
            explanation=str(payload.get("explanation", "")),
        )
        return correction if correction.has_error else None
    except Exception:
        logger.exception("Correction detection failed")
        return None
