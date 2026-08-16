from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field

from src.practice.repository import get_all_items, get_due_items, review_item
from src.practice.scheduler import finalize_session
from src.security.session import LearnerId
from src.voice.config import VoiceConfig

router = APIRouter(prefix="/api/practice", tags=["practice"])
config = VoiceConfig.from_env()


class ReviewSubmission(BaseModel):
    model_config = ConfigDict(extra="forbid")

    answer_text: str = Field(min_length=1, max_length=5_000)
    is_correct: bool | None = None
    rating: int | None = Field(default=None, ge=1, le=4)
    input_mode: Literal["text", "voice"] = "text"
    session_id: str | None = Field(default=None, max_length=160)


@router.get("/due")
async def due_items(
    learner_id: LearnerId,
    limit: int = Query(default=20, ge=1, le=100),
) -> dict[str, Any]:
    try:
        items = await get_due_items(config.database_url, learner_id, limit)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Practice database is unavailable") from exc
    return {"items": items, "count": len(items)}


@router.get("/items")
async def practice_items(
    learner_id: LearnerId,
    limit: int = Query(default=100, ge=1, le=200),
) -> dict[str, Any]:
    try:
        items = await get_all_items(config.database_url, learner_id, limit)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Practice database is unavailable") from exc
    return {"items": items, "count": len(items)}


@router.post("/items/{item_id}/review")
async def submit_review(
    item_id: int, submission: ReviewSubmission, learner_id: LearnerId
) -> dict[str, Any]:
    is_correct = submission.is_correct if submission.is_correct is not None else False
    try:
        result = await review_item(
            config.database_url,
            item_id,
            learner_id,
            submission.answer_text,
            is_correct,
            submission.rating,
            submission.input_mode,
            submission.session_id,
        )
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Practice database is unavailable") from exc
    if result is None:
        raise HTTPException(status_code=404, detail="Practice item not found")
    return result


@router.post("/sessions/{session_id}/finalize")
async def finalize_practice_session(session_id: str, learner_id: LearnerId) -> dict[str, Any]:
    if len(session_id) > 160:
        raise HTTPException(status_code=422, detail="Session ID is too long")
    try:
        return await finalize_session(config.database_url, learner_id, session_id)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Practice database is unavailable") from exc
