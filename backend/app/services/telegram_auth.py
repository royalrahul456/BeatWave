import hashlib
import hmac
import json
import time
import urllib.parse
from typing import Dict, Any, Tuple
from app.core.config import settings


class TelegramAuthService:
    @staticmethod
    def validate_init_data(init_data: str) -> Tuple[bool, Dict[str, Any]]:
        if not settings.TELEGRAM_BOT_TOKEN or settings.TELEGRAM_BOT_TOKEN == "demo_bot_token":
            return False, {}
        try:
            fields = urllib.parse.parse_qsl(init_data, keep_blank_values=True, strict_parsing=True)
            data = dict(fields)
            if len(fields) != len(data):
                return False, {}
            signature = data.pop("hash")
            age = time.time() - int(data["auth_date"])
            if not -30 <= age <= settings.TELEGRAM_INITDATA_MAX_AGE_SECONDS:
                return False, {}
            message = "\n".join(f"{k}={data[k]}" for k in sorted(data))
            key = hmac.digest(b"WebAppData", settings.TELEGRAM_BOT_TOKEN.encode(), "sha256")
            if not hmac.compare_digest(hmac.digest(key, message.encode(), "sha256").hex(), signature):
                return False, {}
            user = json.loads(data["user"])
            if isinstance(user, dict) and type(user.get("id")) is int and user["id"] > 0:
                return True, user
        except (KeyError, ValueError, TypeError):
            return False, {}
        return False, {}


telegram_auth_service = TelegramAuthService()


def issue_session(uid: int, expires: int | None = None) -> str:
    payload = f"{uid}.{expires if expires is not None else int(time.time()) + 14400}"
    key = settings.TELEGRAM_BOT_TOKEN.encode()
    signature = hmac.digest(key, f"session:{payload}".encode(), "sha256").hex()
    return f"{payload}.{signature}"


def session_user(token: str) -> int | None:
    try:
        uid, expires, _ = token.split(".")
        if settings.TELEGRAM_BOT_TOKEN and int(expires) > time.time() and hmac.compare_digest(
            token, issue_session(int(uid), int(expires))
        ):
            return int(uid)
    except (TypeError, ValueError):
        return None
    return None
