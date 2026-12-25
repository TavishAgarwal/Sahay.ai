from pipecat.frames.frames import Frame, LLMUpdateSettingsFrame, TranscriptionFrame
from pipecat.processors.frame_processor import FrameDirection, FrameProcessor
from pipecat.services.openai.llm import OpenAILLMService
from pipecat.services.sarvam.llm import SarvamLLMService

from src.voice.cognitive_load import CognitiveLoadState, log_adaptation_event
from src.voice.config import VoiceConfig
from src.voice.proficiency import get_profile


class AdaptivePromptProcessor(FrameProcessor):
    """Refresh the LLM instruction immediately before each learner turn."""

    def __init__(
        self,
        database_url: str,
        learner_id: str,
        config: VoiceConfig,
        llm: OpenAILLMService | SarvamLLMService,
        language: str,
        level: str | None,
        mode: str,
        tts_speed: float,
        session_length: str,
        spelling_penalty_enabled: bool,
        cognitive_state: CognitiveLoadState,
    ) -> None:
        super().__init__()
        self.database_url = database_url
        self.learner_id = learner_id
        self.config = config
        self.llm = llm
        self.language = language
        self.level = level
        self.mode = mode
        self.tts_speed = tts_speed
        self.session_length = session_length
        self.spelling_penalty_enabled = spelling_penalty_enabled
        self.cognitive_state = cognitive_state

    async def process_frame(self, frame: Frame, direction: FrameDirection) -> None:
        await super().process_frame(frame, direction)
        if isinstance(frame, TranscriptionFrame) and frame.text.strip():
            snapshot, changed = self.cognitive_state.observe_user(frame.text, frame.result)
            if changed:
                event_type = "pace_adjusted" if snapshot.high_load else "pace_restored"
                reason = (
                    "Recent pauses, response-start latency, and disfluency "
                    "markers moved beyond the session baseline."
                    if snapshot.high_load
                    else "Recent turn timing returned closer to the session baseline."
                )
                self.cognitive_state.connection.send_app_message(
                    {
                        "type": "sahay.adaptation",
                        "event_type": event_type,
                        "reason": reason,
                        "metrics": snapshot.as_dict(),
                    }
                )
                await log_adaptation_event(
                    self.database_url,
                    self.cognitive_state.session_id,
                    self.learner_id,
                    self.mode,
                    event_type,
                    reason,
                    snapshot.as_dict(),
                )
            profile = await get_profile(self.database_url, self.learner_id)
            instruction = self.config.system_prompt(
                self.language,
                profile.overall_level,
                profile.as_dict(),
                self.mode,
                snapshot.high_load,
                self.tts_speed,
                self.session_length,
                self.spelling_penalty_enabled,
            )
            settings_class = (
                OpenAILLMService.Settings
                if isinstance(self.llm, OpenAILLMService)
                else SarvamLLMService.Settings
            )
            await self.push_frame(
                LLMUpdateSettingsFrame(
                    delta=settings_class(system_instruction=instruction),
                    service=self.llm,
                ),
                direction,
            )
            if self.cognitive_state.break_due() and self.mode == "adhd-friendly":
                self.cognitive_state.connection.send_app_message(
                    {
                        "type": "sahay.segment_break",
                        "segment_index": self.cognitive_state.segment_index,
                        "message": "Would you like to take a short break before the next segment?",
                    }
                )
                await log_adaptation_event(
                    self.database_url,
                    self.cognitive_state.session_id,
                    self.learner_id,
                    self.mode,
                    "segment_break_prompt",
                    "The short practice segment reached its planned time window.",
                    {"segment_index": self.cognitive_state.segment_index},
                )
        await self.push_frame(frame, direction)
