import logging
from typing import Annotated, Any

from fastapi import APIRouter, BackgroundTasks, Cookie, Header, HTTPException
from pipecat.transports.smallwebrtc.connection import IceServer, SmallWebRTCConnection
from pipecat.transports.smallwebrtc.request_handler import (
    IceCandidate,
    SmallWebRTCPatchRequest,
    SmallWebRTCRequest,
    SmallWebRTCRequestHandler,
)
from pydantic import BaseModel, ConfigDict, Field

from src.security.authorization import get_eligible_profile
from src.security.session import SESSION_COOKIE_NAME, resolve_token, verify_session_token
from src.voice.config import VoiceConfig
from src.voice.pipeline import run_voice_bot

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")
config = VoiceConfig.from_env()
request_handler = SmallWebRTCRequestHandler(
    ice_servers=[IceServer(urls=["stun:stun.l.google.com:19302"])]
)


class VoiceCandidate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    candidate: str
    sdp_mid: str = ""
    sdp_mline_index: int = 0


class VoicePatch(BaseModel):
    model_config = ConfigDict(extra="ignore")
    pc_id: str = Field(min_length=1, max_length=200)
    candidates: list[VoiceCandidate] = Field(default_factory=list)


class VoiceOffer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    sdp: str = Field(min_length=1, max_length=200_000)
    type: str = Field(pattern="^(offer|answer)$", max_length=20)
    pc_id: str | None = Field(default=None, max_length=200)
    restart_pc: bool | None = None
    language: str | None = Field(default=None, max_length=80)
    level: str | None = Field(default=None, max_length=40)
    mode: str = Field(default="standard", max_length=40)
    tts_speed: float = Field(default=1.0, ge=0.75, le=1.25)
    session_length: str = Field(default="standard", max_length=20)
    spelling_penalty_enabled: bool = True
    session_token: str | None = Field(default=None, max_length=1000)


@router.patch("/offer")
async def patch_offer(
    request: VoicePatch,
) -> dict[str, str]:
    try:
        patch_req = SmallWebRTCPatchRequest(
            pc_id=request.pc_id,
            candidates=[
                IceCandidate(
                    candidate=c.candidate,
                    sdp_mid=c.sdp_mid,
                    sdp_mline_index=c.sdp_mline_index,
                )
                for c in request.candidates
            ],
        )
        await request_handler.handle_patch_request(patch_req)
        return {"status": "ok"}
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Failed to handle ICE candidates patch")
        raise HTTPException(status_code=500, detail="Failed to process ICE candidates") from exc


@router.post("/offer")
async def offer(
    request: VoiceOffer,
    background_tasks: BackgroundTasks,
    authorization: Annotated[str | None, Header()] = None,
    session_cookie: Annotated[str | None, Cookie(alias=SESSION_COOKIE_NAME)] = None,
) -> dict[str, Any]:
    token = resolve_token(authorization, session_cookie) or request.session_token
    if not token:
        raise HTTPException(status_code=401, detail="Authentication is required")
    learner_id = verify_session_token(token)
    if not learner_id:
        raise HTTPException(status_code=401, detail="Session is invalid or expired")

    try:
        eligible = await get_eligible_profile(config.database_url, learner_id)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Voice authorization is unavailable",
        ) from exc
    if eligible is None:
        raise HTTPException(
            status_code=403,
            detail="Complete the required age and consent steps before starting voice practice",
        )
    mode = (
        request.mode
        if request.mode in {"standard", "adhd-friendly", "dyslexia-friendly"}
        else "standard"
    )
    session_length = (
        request.session_length if request.session_length in {"micro", "standard"} else "standard"
    )

    async def start_bot(connection: SmallWebRTCConnection) -> None:
        background_tasks.add_task(
            run_voice_bot,
            connection,
            config,
            request.language,
            request.level,
            learner_id,
            mode,
            request.tts_speed,
            session_length,
            request.spelling_penalty_enabled,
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
