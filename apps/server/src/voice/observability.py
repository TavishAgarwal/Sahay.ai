import asyncio
import logging
import time
from datetime import UTC, datetime

from openai import AsyncOpenAI
from pipecat.frames.frames import (
    Frame,
    LLMFullResponseStartFrame,
    LLMTextFrame,
    TranscriptionFrame,
    TTSStoppedFrame,
    UserStartedSpeakingFrame,
)
from pipecat.processors.frame_processor import FrameDirection, FrameProcessor
from pipecat.transports.smallwebrtc.connection import SmallWebRTCConnection

from src.practice.repository import create_practice_item
from src.voice.cognitive_load import CognitiveLoadState
from src.voice.correction import Correction, detect_correction, syllabify_text
from src.voice.proficiency import record_result

logger = logging.getLogger(__name__)


class TurnState:
    def __init__(
        self,
        database_url: str,
        learner_id: str,
        language: str,
        correction_client: AsyncOpenAI,
        correction_model: str,
        connection: SmallWebRTCConnection,
        cognitive_state: CognitiveLoadState,
        mode: str,
        session_length: str,
        spelling_penalty_enabled: bool,
    ) -> None:
        self.database_url = database_url
        self.learner_id = learner_id
        self.language = language
        self.correction_client = correction_client
        self.correction_model = correction_model
        self.connection = connection
        self.cognitive_state = cognitive_state
        self.mode = mode
        self.session_length = session_length
        self.spelling_penalty_enabled = spelling_penalty_enabled
        self.user_text = ""
        self.started_at: datetime | None = None
        self.started_monotonic: float | None = None
        self.agent_text = ""
        self.correction: Correction | None = None
        self.correction_task: asyncio.Task[None] | None = None

    def start_user_turn(self, text: str) -> None:
        self.user_text = text
        self.agent_text = ""
        self.correction = None
        self.started_at = datetime.now(UTC)
        self.started_monotonic = time.perf_counter()
        self.correction_task = asyncio.create_task(self._detect_correction(text))

    async def _detect_correction(self, text: str) -> None:
        try:
            correction = await detect_correction(
                self.correction_client,
                self.correction_model,
                text,
                self.language,
                self.mode,
                self.spelling_penalty_enabled,
            )
        except Exception:
            logger.exception("correction_detection_failed learner_id=%s", self.learner_id)
            self.connection.send_app_message(
                {
                    "type": "sahay.warning",
                    "message": (
                        "Correction feedback is temporarily unavailable; "
                        "the conversation can continue."
                    ),
                }
            )
            return
        self.correction = correction
        practice_item = None
        if correction is not None:
            practice_item = await create_practice_item(
                self.database_url,
                self.learner_id,
                self.cognitive_state.session_id,
                correction,
            )
            self.connection.send_app_message(
                {
                    "type": "sahay.correction",
                    "correction": correction.as_dict(),
                    "practice_item_id": practice_item["id"] if practice_item else None,
                }
            )
            if self.mode == "dyslexia-friendly":
                self.connection.send_app_message(
                    {
                        "type": "sahay.pronunciation_scaffold",
                        "text": correction.corrected,
                        "syllables": syllabify_text(correction.corrected),
                    }
                )

    async def finish_agent_turn(self) -> None:
        if not self.user_text or self.started_at is None or self.started_monotonic is None:
            return
        if self.correction_task is not None:
            try:
                await self.correction_task
            except Exception:
                logger.exception("correction_task_failed learner_id=%s", self.learner_id)
        latency_ms = (time.perf_counter() - self.started_monotonic) * 1000
        logger.info("voice_turn_round_trip_ms=%.2f", latency_ms)
        self.connection.send_app_message(
            {"type": "sahay.latency", "latency_ms": round(latency_ms, 2)}
        )
        profile = await record_result(
            self.database_url,
            self.learner_id,
            self.user_text,
            self.agent_text,
            self.started_at,
            latency_ms,
            self.correction,
        )
        self.connection.send_app_message(
            {"type": "sahay.proficiency", "profile": profile.as_dict()}
        )
        self.agent_text = ""
        self.correction = None
        self.started_at = None
        self.started_monotonic = None
        self.correction_task = None


class UserTurnRecorder(FrameProcessor):
    def __init__(self, state: TurnState) -> None:
        super().__init__()
        self.state = state

    async def process_frame(self, frame: Frame, direction: FrameDirection) -> None:
        await super().process_frame(frame, direction)
        if isinstance(frame, UserStartedSpeakingFrame):
            self.state.cognitive_state.note_user_started()
        if isinstance(frame, TranscriptionFrame) and frame.text.strip():
            self.state.start_user_turn(frame.text.strip())
        await self.push_frame(frame, direction)


class AgentTurnRecorder(FrameProcessor):
    def __init__(self, state: TurnState) -> None:
        super().__init__()
        self.state = state

    async def process_frame(self, frame: Frame, direction: FrameDirection) -> None:
        await super().process_frame(frame, direction)
        if isinstance(frame, LLMFullResponseStartFrame):
            self.state.agent_text = ""
        elif isinstance(frame, LLMTextFrame):
            self.state.agent_text += frame.text
            try:
                self.state.connection.send_app_message(
                    {
                        "type": "sahay.bot_transcript",
                        "text": frame.text,
                        "full_text": self.state.agent_text,
                    }
                )
            except Exception:
                pass
        await self.push_frame(frame, direction)


class AudioTurnRecorder(FrameProcessor):
    def __init__(self, state: TurnState) -> None:
        super().__init__()
        self.state = state

    async def process_frame(self, frame: Frame, direction: FrameDirection) -> None:
        await super().process_frame(frame, direction)
        if isinstance(frame, TTSStoppedFrame):
            self.state.cognitive_state.note_agent_finished()
            try:
                self.state.connection.send_app_message(
                    {
                        "type": "sahay.bot_turn_finished",
                        "text": self.state.agent_text,
                    }
                )
            except Exception:
                pass
            await self.state.finish_agent_turn()
        await self.push_frame(frame, direction)
