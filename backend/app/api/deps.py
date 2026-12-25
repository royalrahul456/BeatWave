import hmac
import time
import uuid

import httpx
from fastapi import Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.db.session import get_db
from app.models.entities import MusicRoom, TelegramGroup, User
from app.services.room_service import room_service
from app.services.telegram_auth import session_user


# Briefly reuse Telegram membership checks across the room and queue polls.
_members = {}


async def membership(chat: int, uid: int) -> str:
    if chat > 0:
        return "creator" if uid == chat else "left"
    key = (chat, uid)
    expires, role = _members.get(key, (0, None))
    if expires > time.monotonic():
        return role
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.post(
                f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/getChatMember",
                json={"chat_id": chat, "user_id": uid},
            )
            member = response.json()["result"]
            role = member["status"]
            if role == "restricted" and member.get("is_member"):
                role = "member"
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        raise HTTPException(503, "Cannot verify membership. Check bot admin access.") from None
    if len(_members) >= 4096:
        _members.clear()
    _members[key] = time.monotonic() + 20, role
    return role


async def check_room(db: AsyncSession, room_id: uuid.UUID, uid: int):
    room = await db.get(MusicRoom, room_id)
    if not room:
        raise HTTPException(404, "Room not found")
    group = await db.get(TelegramGroup, room.group_id)
    role = await membership(group.telegram_chat_id, uid)
    if role not in ("creator", "administrator", "member"):
        raise HTTPException(403, "Join this Telegram group first")
    db.info["admin"] = role in ("creator", "administrator")


async def get_current_user(request: Request, db: AsyncSession = Depends(get_db)) -> User:
    key = settings.TELEGRAM_BOT_TOKEN
    if not key or key == "demo_bot_token":
        raise HTTPException(503, "Telegram bot is not configured")
    raw = request.headers.get("X-Telegram-User-Id")
    if raw is not None:
        expected = hmac.digest(key.encode(), f"bot:{raw}".encode(), "sha256").hex()
        if not raw.isdecimal() or not hmac.compare_digest(
            request.headers.get("X-Bot-Signature", "").encode(), expected.encode()
        ):
            raise HTTPException(401, "Invalid bot credentials")
        uid = int(raw)
    else:
        auth = request.headers.get("authorization", "")
        uid = session_user(auth[7:]) if auth.startswith("Bearer ") else None
        if not uid or "telegram_chat_id" in request.path_params:
            raise HTTPException(401, "Reopen the room from Telegram")
    if "room_id" in request.path_params:
        try:
            room_id = uuid.UUID(request.path_params["room_id"])
        except ValueError:
            raise HTTPException(404, "Invalid room link")
        await check_room(db, room_id, uid)
        if request.method != "GET" and not request.url.path.endswith("/search"):
            db.info["notify"] = room_id
    return await room_service.get_or_create_user(db, uid)
