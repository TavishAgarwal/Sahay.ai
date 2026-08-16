from __future__ import annotations

import asyncio
import time
from collections import defaultdict, deque
from collections.abc import Awaitable, Callable
from typing import Any

from fastapi import Request
from fastapi.responses import JSONResponse

from src.security.session import (
    SESSION_COOKIE_NAME,
    resolve_token,
    verify_session_token,
)

_WINDOW_SECONDS = 60.0
_LIMITS = {"voice": 10, "default": 120}
_hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)
_guard = asyncio.Lock()


def _bucket_for(path: str) -> str:
    return "voice" if path == "/api/offer" else "default"


def _client_key(request: Request) -> str:
    authorization = request.headers.get("authorization")
    session_cookie = request.cookies.get(SESSION_COOKIE_NAME)
    token = resolve_token(authorization, session_cookie)
    if token:
        learner_id = verify_session_token(token)
        if learner_id:
            return f"user:{learner_id}"
    return f"ip:{request.client.host if request.client else 'unknown'}"


async def rate_limit_middleware(
    request: Request, call_next: Callable[[Request], Awaitable[Any]]
) -> Any:
    if request.url.path == "/health":
        return await call_next(request)
    bucket = _bucket_for(request.url.path)
    key = (bucket, _client_key(request))
    now = time.monotonic()
    async with _guard:
        hits = _hits[key]
        while hits and now - hits[0] >= _WINDOW_SECONDS:
            hits.popleft()
        if len(hits) >= _LIMITS[bucket]:
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests; please retry later"},
                headers={"Retry-After": str(int(_WINDOW_SECONDS))},
            )
        hits.append(now)
        if len(_hits) > 10000:
            stale = [
                name
                for name, values in _hits.items()
                if not values or now - values[-1] > _WINDOW_SECONDS
            ]
            for name in stale[:5000]:
                _hits.pop(name, None)
    return await call_next(request)
