import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
import os
import hmac
import time
from urllib.parse import urlencode
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["TELEGRAM_BOT_TOKEN"] = "test-only"
from app.main import app
from app.api import deps
from app.core.config import settings


def signed_data(age=0):
    fields = {"auth_date": str(int(time.time()) - age), "user": '{"id":123456,"first_name":"Alice"}'}
    key = hmac.digest(b"WebAppData", b"test-only", "sha256")
    fields["hash"] = hmac.digest(key, "\n".join(f"{k}={v}" for k, v in fields.items()).encode(), "sha256").hex()
    return urlencode(fields)


def bot(uid=123456):
    return {"X-Telegram-User-Id": str(uid),
            "X-Bot-Signature": hmac.digest(b"test-only", f"bot:{uid}".encode(), "sha256").hex()}

from app.db.session import engine, Base


@pytest_asyncio.fixture(autouse=True)
async def setup_db(monkeypatch):
    assert engine.url.database == ":memory:"
    async def role(chat, uid):
        return {123456: "administrator", 2: "member"}.get(uid, "left")
    monkeypatch.setattr(deps, "membership", role)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.mark.asyncio
async def test_health_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["environment"] == "development"


@pytest.mark.asyncio
async def test_telegram_session_and_room_flow():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Session authentication
        sess_res = await client.post(
            "/api/v1/telegram/session",
            json={"init_data": signed_data()}
        )
        assert sess_res.status_code == 200
        auth_data = sess_res.json()
        token = auth_data["token"]
        assert token != "token_123456"

        # 2. Create or get group room
        room_res = await client.post(
            "/api/v1/rooms/group/123456789?title=Test+Music+Group",
            headers=bot()
        )
        assert room_res.status_code == 200
        room = room_res.json()
        room_id = room["id"]
        assert room["status"] in ["idle", "playing"]

        # 3. Search catalogue
        search_res = await client.post(
            f"/api/v1/rooms/{room_id}/search",
            json={"query": "Cyan Pulse"},
            headers={"Authorization": f"Bearer {token}"}
        )
        assert search_res.status_code == 200
        results = search_res.json()["results"]
        assert len(results) > 0
        track = results[0]

        # 4. Request track to queue
        req_res = await client.post(
            f"/api/v1/rooms/{room_id}/requests",
            json={"provider": track["provider"], "provider_track_id": track["provider_track_id"]},
            headers={"Authorization": f"Bearer {token}"}
        )
        assert req_res.status_code == 200
        queue_item = req_res.json()
        assert queue_item["status"] in ["queued", "current"]

        # 5. Check queue list
        queue_res = await client.get(
            f"/api/v1/rooms/{room_id}/queue",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert queue_res.status_code == 200
        q_items = queue_res.json()
        assert len(q_items) >= 1

        # 6. DJ Pause control
        pause_res = await client.post(
            f"/api/v1/rooms/{room_id}/controls/pause",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert pause_res.status_code == 200
        pb_state = pause_res.json()
        assert pb_state["status"] == "paused"

        # 7. DJ Resume control
        resume_res = await client.post(
            f"/api/v1/rooms/{room_id}/controls/resume",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert resume_res.status_code == 200
        assert resume_res.json()["status"] == "playing"


@pytest.mark.asyncio
async def test_curated_catalogue_and_shuffle_previous_controls():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Catalogue endpoint returns original demos
        cat_res = await client.get("/api/v1/catalogue")
        assert cat_res.status_code == 200
        cat_data = cat_res.json()
        assert len(cat_data["tracks"]) == 4
        assert len(cat_data["playlists"]) == 0

        # 2. Authenticate and create room
        sess_res = await client.post(
            "/api/v1/telegram/session",
            json={"init_data": signed_data()}
        )
        token = sess_res.json()["token"]
        room_res = await client.post(
            "/api/v1/rooms/group/987654321?title=Repo+Music+Room",
            headers=bot()
        )
        room_id = room_res.json()["id"]

        # 3. Search curated track "Cyan Pulse"
        search_res = await client.post(
            f"/api/v1/rooms/{room_id}/search",
            json={"query": "Cyan Pulse"},
            headers={"Authorization": f"Bearer {token}"}
        )
        assert search_res.status_code == 200
        results = search_res.json()["results"]
        assert results[0]["provider"] == "synth"
        assert results[0]["title"] == "Cyan Pulse"

        # 4. Queue 3 repo tracks
        for tid in ["pulse", "orbit", "tide"]:
            req = await client.post(
                f"/api/v1/rooms/{room_id}/requests",
                json={"provider": "synth", "provider_track_id": tid, "play_now": False},
                headers={"Authorization": f"Bearer {token}"}
            )
            assert req.status_code == 200

        # 5. Shuffle upcoming queue
        shuf_res = await client.post(
            f"/api/v1/rooms/{room_id}/controls/shuffle",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert shuf_res.status_code == 200

        # 6. Skip and Previous track
        skip_res = await client.post(
            f"/api/v1/rooms/{room_id}/controls/skip",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert skip_res.status_code == 200

        prev_res = await client.post(
            f"/api/v1/rooms/{room_id}/controls/previous",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert prev_res.status_code == 200
        assert prev_res.json()["status"] == "playing"


@pytest.mark.asyncio
async def test_access_and_queue_guards():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test/api/v1/") as c:
        for data in ["demo_init_data", signed_data(100000), signed_data() + "x"]:
            assert (await c.post("telegram/session", json={"init_data": data})).status_code == 401
        for headers in [{}, {"X-Telegram-User-Id": "2"}, {"Authorization": "Bearer token_2"}]:
            assert (await c.get("me", headers=headers)).status_code == 401
        room = (await c.post("rooms/group/-42", headers=bot())).json()
        path = f"rooms/{room['id']}"
        assert (await c.get(path, headers=bot(3))).status_code == 403
        track = {"provider": "synth", "provider_track_id": "pulse"}
        item = (await c.post(path + "/requests", headers=bot(2), json=track)).json()
        assert item["status"] == "current"
        assert (await c.delete(path + "/queue/" + item["id"], headers=bot())).status_code == 404
        for action, body in [("requests", dict(track, play_now=True)), ("controls/skip", {}),
                             ("controls/pause", {}), ("dj", {"user_id": item["requested_by"]["id"]})]:
            assert (await c.post(path + "/" + action, json=body, headers=bot(2))).status_code == 403
        assert (await c.get("demo/pulse.wav")).content.startswith(b"RIFF")


@pytest.mark.asyncio
async def test_natural_end_repeated_snapshot_and_dj_handoff():
    from datetime import timedelta
    from app.db.session import async_session_maker
    from app.models.entities import PlaybackState, utc_now
    from sqlalchemy import update

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test/api/v1/") as c:
        room = (await c.post("rooms/group/-12", headers=bot())).json()
        path = "rooms/" + room["id"]
        for song in ["pulse", "orbit", "tide"]:
            res = await c.post(path + "/requests", headers=bot(2),
                               json={"provider": "synth", "provider_track_id": song})
            assert res.status_code == 200
        member = res.json()["requested_by"]
        # Joining the room registers the user as a candidate for DJ.
        assert (await c.get(path, headers=bot(2))).status_code == 200
        for _ in range(2):
            res = await c.post(path + "/dj", headers=bot(), json={"user_id": member["id"]})
            assert res.status_code == 200
        async with async_session_maker.begin() as db:
            await db.execute(update(PlaybackState).values(started_at=utc_now() - timedelta(seconds=33)))
        first = (await c.get(path + "/state", headers=bot())).json()
        second = (await c.get(path + "/state", headers=bot(2))).json()
        assert first["version"] == second["version"]
        assert first["current_queue_item"]["track"]["title"] == "Night Orbit"
        assert (await c.post(path + "/controls/pause", headers=bot(2))).status_code == 200
        assert (await c.get(path, headers=bot(2))).json()["is_admin"] is False
        other = (await c.post("rooms/group/-13", headers=bot())).json()
        assert other["playback_state"]["current_queue_item"] is None


@pytest.mark.asyncio
async def test_bot_request_and_group_link(monkeypatch):
    from bot.config import bot_settings
    from bot.services.api_client import BackendAPIClient
    from bot.handlers.general import get_mini_app_keyboard
    monkeypatch.setattr(bot_settings, "TELEGRAM_BOT_TOKEN", "test-only")
    client = BackendAPIClient()
    assert client._headers(123456)["X-Bot-Signature"] == bot()["X-Bot-Signature"]
    keyboard = get_mini_app_keyboard("sample", is_group=True)
    assert keyboard.inline_keyboard[0][0].url.endswith("?startapp=sample")

    async def reject(method, path, **kwargs):
        from httpx import Response
        assert kwargs["json"]["play_now"] is False
        return Response(400, json={"detail": "Already queued"})
    monkeypatch.setattr(client, "_request", reject)
    assert await client.add_track_request("room", 2, "synth", "pulse") == (False, "Already queued", None)
