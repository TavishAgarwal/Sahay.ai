import logging
import os

from openai import AsyncOpenAI
from pipecat.audio.vad.silero import SileroVADAnalyzer
from pipecat.audio.vad.vad_analyzer import VADParams
from pipecat.frames.frames import LLMRunFrame
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.runner import PipelineRunner
from pipecat.pipeline.task import PipelineParams, PipelineTask
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.aggregators.llm_response_universal import (
    LLMContextAggregatorPair,
    LLMUserAggregatorParams,
)
from pipecat.processors.audio.vad_processor import VADProcessor
from pipecat.services.openai.llm import OpenAILLMService
from pipecat.services.sarvam.stt import SarvamSTTService
from pipecat.services.sarvam.tts import SarvamTTSService
from pipecat.services.tts_service import TextAggregationMode
from pipecat.transports.base_transport import TransportParams
from pipecat.transports.smallwebrtc.connection import SmallWebRTCConnection
from pipecat.transports.smallwebrtc.transport import SmallWebRTCTransport

from src.voice.adaptive import AdaptivePromptProcessor
from src.voice.cognitive_load import CognitiveLoadState, log_adaptation_event
from src.voice.config import VoiceConfig
from src.voice.limits import admitted_voice_session
from src.voice.observability import (
    AgentTurnRecorder,
    AudioTurnRecorder,
    TurnState,
    UserTurnRecorder,
)

logger = logging.getLogger(__name__)


async def _run_voice_bot(
    connection: SmallWebRTCConnection,
    config: VoiceConfig,
    language: str | None = None,
    level: str | None = None,
    learner_id: str = "demo-learner",
    mode: str = "standard",
    tts_speed: float = 1.0,
    session_length: str = "standard",
    spelling_penalty_enabled: bool = True,
) -> None:
    if not config.stt_api_key or config.stt_api_key.startswith("replace-"):
        raise RuntimeError("SARVAM_API_KEY must be set in .env")

    selected_language = language or config.default_language
    transport = SmallWebRTCTransport(
        webrtc_connection=connection,
        params=TransportParams(audio_in_enabled=True, audio_out_enabled=True),
    )
    stt = SarvamSTTService(
        api_key=config.stt_api_key,
        settings=SarvamSTTService.Settings(model=config.sarvam_stt_model),
    )
    system_instruction = config.system_prompt(
        selected_language,
        level,
        mode=mode,
        tts_speed=tts_speed,
        session_length=session_length,
        spelling_penalty_enabled=spelling_penalty_enabled,
    )
    if config.is_openai_enabled:
        llm = OpenAILLMService(
            api_key=config.llm_api_key,
            settings=OpenAILLMService.Settings(
                model=config.llm_model,
                system_instruction=system_instruction,
            ),
        )
        correction_client = AsyncOpenAI(api_key=config.llm_api_key)
        correction_model = config.correction_model
    else:
        llm = OpenAILLMService(
            api_key=config.stt_api_key,
            base_url="https://api.sarvam.ai/v1",
            default_headers={"api-subscription-key": config.stt_api_key},
            settings=OpenAILLMService.Settings(
                model="sarvam-105b-conversations",
                system_instruction=system_instruction,
            ),
        )
        correction_client = AsyncOpenAI(
            api_key=config.stt_api_key,
            base_url="https://api.sarvam.ai/v1",
        )
        correction_model = "sarvam-105b-conversations"

    is_hindi = "hindi" in selected_language.lower() or selected_language.lower().startswith("hi")
    tts_lang = "hi-IN" if is_hindi else "en-IN"
    tts = SarvamTTSService(
        api_key=config.stt_api_key,
        sample_rate=22050,
        settings=SarvamTTSService.Settings(
            model=config.sarvam_tts_model,
            voice=config.tts_voice_id,
            language=tts_lang,
            pace=tts_speed if tts_speed != 1.0 else None,
        ),
        text_aggregation_mode=TextAggregationMode.SENTENCE,
    )
    cognitive_state = CognitiveLoadState(
        session_id=f"{learner_id}-{id(connection)}",
        learner_id=learner_id,
        mode=mode,
        database_url=config.database_url,
        connection=connection,
        session_length=session_length,
    )
    state = TurnState(
        config.database_url,
        learner_id,
        selected_language,
        correction_client,
        correction_model,
        connection,
        cognitive_state,
        mode,
        session_length,
        spelling_penalty_enabled,
    )
    vad_stop_secs = float(
        os.environ.get(
            "VAD_STOP_SECS",
            "1.1" if mode in {"adhd-friendly", "dyslexia-friendly"} else "0.7",
        )
    )
    audio_idle_timeout = float(
        os.environ.get(
            "AUDIO_IDLE_TIMEOUT_SECS",
            "1.2" if mode in {"adhd-friendly", "dyslexia-friendly"} else "0.6",
        )
    )
    vad_analyzer = SileroVADAnalyzer(
        params=VADParams(
            confidence=0.85,
            start_secs=0.35,
            stop_secs=vad_stop_secs,
            min_volume=0.7,
        )
    )
    vad = VADProcessor(vad_analyzer=vad_analyzer)
    user_recorder = UserTurnRecorder(state)
    adaptive_prompt = AdaptivePromptProcessor(
        config.database_url,
        learner_id,
        config,
        llm,
        selected_language,
        level,
        mode,
        tts_speed,
        session_length,
        spelling_penalty_enabled,
        cognitive_state,
    )
    agent_recorder = AgentTurnRecorder(state)
    audio_recorder = AudioTurnRecorder(state)

    context = LLMContext()
    user_aggregator, assistant_aggregator = LLMContextAggregatorPair(
        context,
        user_params=LLMUserAggregatorParams(
            vad_analyzer=vad_analyzer,
            audio_idle_timeout=audio_idle_timeout,
        ),
    )
    pipeline = Pipeline(
        [
            transport.input(),
            vad,
            stt,
            user_recorder,
            adaptive_prompt,
            user_aggregator,
            llm,
            agent_recorder,
            tts,
            transport.output(),
            audio_recorder,
            assistant_aggregator,
        ]
    )
    task = PipelineTask(
        pipeline,
        params=PipelineParams(
            enable_metrics=True,
            enable_usage_metrics=True,
            audio_out_sample_rate=22050,
        ),
    )

    async def on_client_connected(_transport: SmallWebRTCTransport, _client: object) -> None:
        logger.info("voice_client_connected learner_id=%s mode=%s", learner_id, mode)
        reason = "The learner selected this learning preference for the session."
        connection.send_app_message(
            {
                "type": "sahay.adaptation",
                "event_type": "mode_selected",
                "reason": reason,
                "mode": mode,
                "metrics": {
                    "tts_speed": tts_speed,
                    "session_length": session_length,
                    "spelling_penalty_enabled": spelling_penalty_enabled,
                },
            }
        )
        await log_adaptation_event(
            config.database_url,
            cognitive_state.session_id,
            learner_id,
            mode,
            "mode_selected",
            reason,
            {
                "tts_speed": tts_speed,
                "session_length": session_length,
                "spelling_penalty_enabled": spelling_penalty_enabled,
            },
        )
        await task.queue_frames([LLMRunFrame()])

    async def on_client_disconnected(_transport: SmallWebRTCTransport, _client: object) -> None:
        logger.info("voice_client_disconnected learner_id=%s", learner_id)
        await task.cancel()

    transport.add_event_handler("on_client_connected", on_client_connected)
    transport.add_event_handler("on_client_disconnected", on_client_disconnected)

    await PipelineRunner().run(task)


async def run_voice_bot(
    connection: SmallWebRTCConnection,
    config: VoiceConfig,
    language: str | None = None,
    level: str | None = None,
    learner_id: str = "demo-learner",
    mode: str = "standard",
    tts_speed: float = 1.0,
    session_length: str = "standard",
    spelling_penalty_enabled: bool = True,
) -> None:
    """Run the voice bot and turn failures into a browser-safe event."""
    try:
        async with admitted_voice_session(learner_id) as admitted:
            if not admitted:
                connection.send_app_message(
                    {
                        "type": "sahay.error",
                        "code": "VOICE_SESSION_BUSY",
                        "message": (
                            "The voice service is busy right now. "
                            "Please try again in a few seconds."
                        ),
                    }
                )
                return
            await _run_voice_bot(
                connection,
                config,
                language,
                level,
                learner_id,
                mode,
                tts_speed,
                session_length,
                spelling_penalty_enabled,
            )
    except Exception:
        logger.exception("voice_pipeline_failed learner_id=%s", learner_id)
        try:
            connection.send_app_message(
                {
                    "type": "sahay.error",
                    "code": "VOICE_PIPELINE_UNAVAILABLE",
                    "message": (
                        "The voice service is unavailable right now. "
                        "Please check the connection and try again."
                    ),
                }
            )
        except Exception:
            logger.exception("voice_pipeline_error_event_failed learner_id=%s", learner_id)
