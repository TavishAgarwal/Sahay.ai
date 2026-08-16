from typing import Any

from fastapi import APIRouter, HTTPException, Query

from src.compliance.maturity import run_maturity_check
from src.compliance.models import (
    OnboardingRequest,
    ParentalConsentDemoRequest,
    TrackingEventRequest,
)
from src.compliance.store import (
    get_profile,
    record_demo_parental_consent,
    record_tracking_event,
    upsert_learner_profile,
)
from src.voice.config import VoiceConfig

router = APIRouter(prefix="/api/compliance", tags=["compliance"])
config = VoiceConfig.from_env()


@router.post("/onboarding")
async def onboarding(request: OnboardingRequest) -> dict[str, Any]:
    try:
        return await upsert_learner_profile(config.database_url, request)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc


@router.get("/profile")
async def profile(learner_id: str = Query(default="demo-learner")) -> dict[str, Any]:
    try:
        result = await get_profile(config.database_url, learner_id)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc
    if result is None:
        raise HTTPException(status_code=404, detail="Learner profile not found")
    return result


@router.post("/parental-consent/demo")
async def parental_consent_demo(request: ParentalConsentDemoRequest) -> dict[str, Any]:
    try:
        return await record_demo_parental_consent(config.database_url, request)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc


@router.post("/tracking")
async def tracking_event(request: TrackingEventRequest) -> dict[str, Any]:
    try:
        return await record_tracking_event(
            config.database_url, request.learner_id, request.event_name, request.payload
        )
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc


@router.post("/maturity/check")
async def maturity_check() -> dict[str, Any]:
    try:
        return await run_maturity_check(config.database_url)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc
