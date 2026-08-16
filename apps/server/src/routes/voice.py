import logging
from typing import Any

from fastapi import APIRouter, BackgroundTasks, HTTPException
from pipecat.transports.smallwebrtc.connection import IceServer, SmallWebRTCConnection
from pipecat.transports.smallwebrtc.request_handler import (
    SmallWebRTCRequest,
    SmallWebRTCRequestHandler,
)
from pydantic import BaseModel, ConfigDict

from src.voice.config import VoiceConfig
from src.voice.pipeline import run_voice_bot

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")
config = VoiceConfig.from_env()
request_handler = SmallWebRTCRequestHandler(
    ice_servers=[IceServer(urls=["stun:stun.l.google.com:19302"])]
)


class VoiceOffer(BaseModel):
    model_config = ConfigDict(extra="allow")

    sdp: str
    type: str
    pc_id: str | None = None
    restart_pc: bool | None = None


@router.post("/offer")
async def offer(request: VoiceOffer, background_tasks: BackgroundTasks) -> dict[str, Any]:
    async def start_bot(connection: SmallWebRTCConnection) -> None:
        language = request.model_extra.get("language") if request.model_extra else None
        level = request.model_extra.get("level") if request.model_extra else None
        learner_id = (
            request.model_extra.get("learner_id", "demo-learner")
            if request.model_extra
            else "demo-learner"
        )
        mode = request.model_extra.get("mode", "standard") if request.model_extra else "standard"
        if mode not in {"standard", "adhd-friendly", "dyslexia-friendly"}:
            mode = "standard"
        try:
            tts_speed = float(
                request.model_extra.get("tts_speed", 1.0) if request.model_extra else 1.0
            )
        except (TypeError, ValueError):
            tts_speed = 1.0
        tts_speed = min(1.25, max(0.75, tts_speed))
        background_tasks.add_task(
            run_voice_bot, connection, config, language, level, learner_id, mode, tts_speed
        )

    try:
        result = await request_handler.handle_web_request(
            SmallWebRTCRequest(
                sdp=request.sdp,
                type=request.type,
                pc_id=request.pc_id,
                restart_pc=request.restart_pc,
            ),
            start_bot,
        )
    except Exception as exc:
        logger.exception("WebRTC offer failed")
        raise HTTPException(status_code=500, detail="Unable to establish voice session") from exc
    if result is None:
        raise HTTPException(status_code=500, detail="WebRTC negotiation returned no answer")
    return result
