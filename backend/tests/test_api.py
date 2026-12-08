import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.session import engine, Base


@pytest_asyncio.fixture(autouse=True)
async def setup_db():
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
            json={"init_data": "auth_date=1700000000&hash=mockhash&user=%7B%22id%22%3A123456%2C%22first_name%22%3A%22Alice%22%7D"}
        )
        assert sess_res.status_code == 200
        auth_data = sess_res.json()
        token = auth_data["token"]
        assert "token_" in token

        # 2. Create or get group room
        room_res = await client.post(
            "/api/v1/rooms/group/123456789?title=Test+Music+Group",
            headers={"Authorization": f"Bearer {token}"}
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
        # 1. Catalogue endpoint returns 13 repo tracks & 4 genre playlists
        cat_res = await client.get("/api/v1/catalogue")
        assert cat_res.status_code == 200
        cat_data = cat_res.json()
        assert len(cat_data["tracks"]) == 13
        assert len(cat_data["playlists"]) == 4

        # 2. Authenticate and create room
        sess_res = await client.post(
            "/api/v1/telegram/session",
            json={"init_data": "demo_init_data"}
        )
        token = sess_res.json()["token"]
        room_res = await client.post(
            "/api/v1/rooms/group/987654321?title=Repo+Music+Room",
            headers={"Authorization": f"Bearer {token}"}
        )
        room_id = room_res.json()["id"]

        # 3. Search curated track "Get Lucky"
        search_res = await client.post(
            f"/api/v1/rooms/{room_id}/search",
            json={"query": "Get Lucky"},
            headers={"Authorization": f"Bearer {token}"}
        )
        assert search_res.status_code == 200
        results = search_res.json()["results"]
        assert results[0]["provider"] == "beatwave_repo"
        assert results[0]["title"] == "Get Lucky"

        # 4. Queue 3 repo tracks
        for tid in ["rn_1", "rn_2", "rn_3"]:
            req = await client.post(
                f"/api/v1/rooms/{room_id}/requests",
                json={"provider": "beatwave_repo", "provider_track_id": tid, "play_now": False},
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
