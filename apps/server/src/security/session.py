import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Cookie, Depends, Header, HTTPException, Response

load_dotenv()

SESSION_COOKIE_NAME = "sahay_session"
SESSION_TTL_SECONDS = max(300, int(os.environ.get("SESSION_TTL_SECONDS", "3600")))

_EPHEMERAL_DEV_SECRET = secrets.token_hex(32)


def _get_session_secret() -> str:
    secret = os.environ.get("SESSION_SECRET") or os.environ.get("SAHAY_DEV_SESSION_SECRET")
    if secret:
        return secret
    env_mode = os.environ.get("ENV", os.environ.get("NODE_ENV", "development")).lower()
    if env_mode in {"production", "prod"}:
        raise RuntimeError("SESSION_SECRET environment variable is required in production mode.")
    return _EPHEMERAL_DEV_SECRET


_SESSION_SECRET = _get_session_secret()
_revoked_tokens: dict[str, float] = {}


def _encode(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")


def _decode(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def _token_key(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def revoke_session_token(token: str | None) -> None:
    if not token or token.count(".") != 1:
        return
    encoded, _ = token.split(".", 1)
    try:
        payload = json.loads(_decode(encoded))
        exp = payload.get("exp", int(time.time()) + SESSION_TTL_SECONDS)
        now = time.time()
        _revoked_tokens[_token_key(token)] = float(exp)
        if len(_revoked_tokens) > 500:
            expired_keys = [k for k, v in _revoked_tokens.items() if v <= now]
            for k in expired_keys:
                _revoked_tokens.pop(k, None)
    except Exception:
        pass


def is_token_revoked(token: str) -> bool:
    key = _token_key(token)
    exp = _revoked_tokens.get(key)
    if exp is None:
        return False
    if exp <= time.time():
        _revoked_tokens.pop(key, None)
        return False
    return True


def create_session_token(learner_id: str, ttl_seconds: int = SESSION_TTL_SECONDS) -> str:
    payload = {
        "sub": learner_id,
        "exp": int(time.time()) + ttl_seconds,
        "nonce": secrets.token_hex(8),
    }
    encoded = _encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signature = hmac.new(
        _SESSION_SECRET.encode("utf-8"), encoded.encode("ascii"), hashlib.sha256
    ).digest()
    return f"{encoded}.{_encode(signature)}"


def verify_session_token(token: str | None) -> str | None:
    if not token or token.count(".") != 1:
        return None
    if is_token_revoked(token):
        return None
    encoded, signature_text = token.split(".", 1)
    try:
        supplied = _decode(signature_text)
        expected = hmac.new(
            _SESSION_SECRET.encode("utf-8"), encoded.encode("ascii"), hashlib.sha256
        ).digest()
        if not hmac.compare_digest(supplied, expected):
            return None
        payload = json.loads(_decode(encoded))
        learner_id = payload.get("sub")
        expires_at = payload.get("exp")
        if not isinstance(learner_id, str) or not learner_id:
            return None
        if not isinstance(expires_at, int) or expires_at <= int(time.time()):
            return None
        return learner_id
    except (ValueError, TypeError, json.JSONDecodeError, UnicodeDecodeError):
        return None


def _bearer_token(authorization: str | None) -> str | None:
    if not authorization:
        return None
    scheme, _, token = authorization.partition(" ")
    return token.strip() if scheme.lower() == "bearer" and token.strip() else None


def resolve_token(authorization: str | None, cookie: str | None) -> str | None:
    return _bearer_token(authorization) or cookie


_resolve_token = resolve_token


async def optional_learner_id(
    authorization: Annotated[str | None, Header()] = None,
    session_cookie: Annotated[str | None, Cookie(alias=SESSION_COOKIE_NAME)] = None,
) -> str | None:
    token = resolve_token(authorization, session_cookie)
    if token is None:
        return None
    return verify_session_token(token)


async def require_learner_id(
    authorization: Annotated[str | None, Header()] = None,
    session_cookie: Annotated[str | None, Cookie(alias=SESSION_COOKIE_NAME)] = None,
) -> str:
    token = resolve_token(authorization, session_cookie)
    if token is not None:
        learner_id = verify_session_token(token)
        if learner_id is not None:
            return learner_id
    if os.environ.get("ALLOW_DEMO_CONSENT", "false").lower() == "true":
        return "demo-learner"
    raise HTTPException(status_code=401, detail="Authentication is required")


def set_session_cookie(response: Response, learner_id: str) -> str:
    token = create_session_token(learner_id)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=SESSION_TTL_SECONDS,
        httponly=True,
        secure=os.environ.get("COOKIE_SECURE", "false").lower() == "true",
        samesite="lax",
        path="/",
    )
    return token


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")


LearnerId = Annotated[str, Depends(require_learner_id)]
