import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()

SYSTEM_PROMPT = (
    "You are a friendly, patient language tutor. The learner is practicing "
    "{language} at {level}. Hold a natural conversation and gently correct "
    "mistakes as they come up. The learner's current proficiency is {scores}. "
    "The learner selected the {mode} learning preference. {adaptation} "
    "{pace} Keep your response to {sentence_limit}."
)


@dataclass(frozen=True)
class VoiceConfig:
    stt_api_key: str
    llm_api_key: str
    tts_voice_id: str
    llm_model: str
    correction_model: str
    database_url: str
    default_language: str
    default_level: str

    @classmethod
    def from_env(cls) -> "VoiceConfig":
        return cls(
            stt_api_key=os.environ.get("DEEPGRAM_API_KEY", ""),
            llm_api_key=os.environ.get("OPENAI_API_KEY", ""),
            tts_voice_id=os.environ.get("DEEPGRAM_VOICE_ID", "flux-alexis-en"),
            llm_model=os.environ.get("OPENAI_MODEL", "gpt-4.1-mini"),
            correction_model=os.environ.get("CORRECTION_MODEL", "gpt-4.1-mini"),
            database_url=os.environ.get(
                "DATABASE_URL", "postgresql://sahay:sahay@localhost:5432/sahay"
            ),
            default_language=os.environ.get("DEFAULT_LANGUAGE", "English"),
            default_level=os.environ.get("DEFAULT_LEVEL", "beginner"),
        )

    def system_prompt(
        self,
        language: str | None,
        level: str | None,
        scores: dict[str, object] | None = None,
        mode: str = "standard",
        high_load: bool = False,
        tts_speed: float = 1.0,
    ) -> str:
        selected_language = language or self.default_language
        selected_level = level or self.default_level
        score_text = scores or {
            "vocab_level": selected_level,
            "grammar_level": selected_level,
            "listening_level": selected_level,
        }
        mode_copy = {
            "standard": "standard",
            "adhd-friendly": "short-segment",
            "dyslexia-friendly": "audio-supported",
        }.get(mode, "standard")
        adaptation = (
            "Use shorter sentences, simpler vocabulary, one idea at a time, and "
            "warm positive reinforcement."
            if high_load
            else "Keep the exchange natural and concise."
        )
        if mode == "adhd-friendly":
            adaptation += " Keep each response to one or two short sentences."
        if mode == "dyslexia-friendly":
            adaptation += " Prefer clear, concrete wording and repeat key phrases when useful."
        pace = (
            "Use a calm, measured pace."
            if high_load or tts_speed < 0.95
            else "Use a natural conversational pace."
        )
        sentence_limit = "one or two short sentences" if high_load else "three short sentences"
        return SYSTEM_PROMPT.format(
            language=selected_language,
            level=selected_level,
            scores=score_text,
            mode=mode_copy,
            adaptation=adaptation,
            pace=pace,
            sentence_limit=sentence_limit,
        )
