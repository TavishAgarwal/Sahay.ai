from typing import Annotated, Any

from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Response

from src.compliance.maturity import run_maturity_check
from src.compliance.models import (
    OnboardingRequest,
    ParentalConsentDemoRequest,
    TrackingEventRequest,
)
from src.compliance.store import (
    delete_learner_data,
    export_learner_data,
    get_profile,
    record_demo_parental_consent,
    record_tracking_event,
    upsert_learner_profile,
)
from src.security.session import (
    SESSION_COOKIE_NAME,
    LearnerId,
    clear_session_cookie,
    optional_learner_id,
    resolve_token,
    revoke_session_token,
    set_session_cookie,
)
from src.voice.config import VoiceConfig

router = APIRouter(prefix="/api/compliance", tags=["compliance"])
config = VoiceConfig.from_env()


def _with_session(profile: dict[str, Any], response: Response) -> dict[str, Any]:
    token = set_session_cookie(response, profile["learner_id"])
    return {**profile, "session_token": token}


@router.post("/onboarding")
async def onboarding(
    request: OnboardingRequest,
    response: Response,
    current_learner_id: str | None = Depends(optional_learner_id),
) -> dict[str, Any]:
    # First onboarding creates an identity; repeat onboarding is bound to its session.
    try:
        profile = await upsert_learner_profile(config.database_url, request, current_learner_id)
        return _with_session(profile, response)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc


@router.get("/profile")
async def profile(response: Response, current_learner_id: LearnerId) -> dict[str, Any]:
    try:
        result = await get_profile(config.database_url, current_learner_id)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc
    if result is None:
        raise HTTPException(status_code=404, detail="Learner profile not found")
    return _with_session(result, response)


@router.post("/parental-consent/demo")
async def parental_consent_demo(
    request: ParentalConsentDemoRequest, current_learner_id: LearnerId
) -> dict[str, Any]:
    try:
        return await record_demo_parental_consent(config.database_url, current_learner_id, request)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc


@router.post("/tracking")
async def tracking_event(
    request: TrackingEventRequest, current_learner_id: LearnerId
) -> dict[str, Any]:
    try:
        return await record_tracking_event(
            config.database_url, current_learner_id, request.event_name, request.payload
        )
    except ValueError as exc:
        raise HTTPException(status_code=413, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc


@router.get("/export")
async def export_data(current_learner_id: LearnerId) -> dict[str, Any]:
    try:
        return await export_learner_data(config.database_url, current_learner_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc


@router.post("/logout", status_code=204)
async def logout(
    response: Response,
    authorization: Annotated[str | None, Header()] = None,
    session_cookie: Annotated[str | None, Cookie(alias=SESSION_COOKIE_NAME)] = None,
) -> None:
    token = resolve_token(authorization, session_cookie)
    if token:
        revoke_session_token(token)
    clear_session_cookie(response)


@router.delete("/account", status_code=204)
async def delete_account(response: Response, current_learner_id: LearnerId) -> None:
    try:
        await delete_learner_data(config.database_url, current_learner_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc
    clear_session_cookie(response)


@router.post("/maturity/check")
async def maturity_check(
    x_maturity_token: Annotated[str | None, Header()] = None,
) -> dict[str, Any]:
    import os

    expected = os.environ.get("MATURITY_JOB_TOKEN")
    if not expected or x_maturity_token != expected:
        raise HTTPException(status_code=403, detail="Protected maintenance endpoint")
    try:
        return await run_maturity_check(config.database_url)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Compliance database is unavailable") from exc
