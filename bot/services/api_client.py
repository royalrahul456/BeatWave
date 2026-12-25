import hmac
import os
from typing import Optional, Dict, Any, List, Tuple
import httpx
from bot.config import bot_settings


class BackendAPIClient:
    def __init__(self, base_url: Optional[str] = None):
        self._base_url = base_url

    @property
    def candidate_base_urls(self) -> List[str]:
        return [(self._base_url or bot_settings.API_BASE_URL).rstrip("/")]

    def _headers(self, telegram_user_id: int) -> Dict[str, str]:
        return {
            "X-Bot-Signature": hmac.digest(
                bot_settings.TELEGRAM_BOT_TOKEN.encode(), f"bot:{telegram_user_id}".encode(), "sha256"
            ).hex(),
            "X-Telegram-User-Id": str(telegram_user_id),
            "Content-Type": "application/json"
        }

    async def _request(self, method: str, path: str, **kwargs) -> Optional[httpx.Response]:
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                return await client.request(method, f"{self.candidate_base_urls[0]}/{path.lstrip('/')}", **kwargs)
        except httpx.HTTPError as exc:
            print(f"BeatWave API unavailable: {type(exc).__name__}")
            return None

    async def get_or_create_room(self, chat_id: int, user_id: int, title: Optional[str] = None) -> Optional[Dict[str, Any]]:
        res = await self._request(
            "POST",
            f"rooms/group/{chat_id}",
            params={"title": title or f"Group {chat_id}"},
            headers=self._headers(user_id)
        )
        if res and res.status_code == 200:
            return res.json()
        return None

    async def get_room(self, room_id: str, user_id: int) -> Optional[Dict[str, Any]]:
        res = await self._request("GET", f"rooms/{room_id}", headers=self._headers(user_id))
        if res and res.status_code == 200:
            return res.json()
        return None

    async def get_playback_state(self, room_id: str, user_id: int) -> Optional[Dict[str, Any]]:
        res = await self._request("GET", f"rooms/{room_id}/state", headers=self._headers(user_id))
        if res and res.status_code == 200:
            return res.json()
        return None

    async def search_tracks(self, room_id: str, user_id: int, query: str) -> Optional[List[Dict[str, Any]]]:
        res = await self._request(
            "POST",
            f"rooms/{room_id}/search",
            json={"query": query},
            headers=self._headers(user_id)
        )
        if res and res.status_code == 200:
            return res.json().get("results", [])
        return None

    async def add_track_request(
        self,
        room_id: str,
        user_id: int,
        provider: str,
        provider_track_id: str,
        play_now: bool = False
    ) -> Tuple[bool, str, Optional[Dict[str, Any]]]:
        res = await self._request(
            "POST",
            f"rooms/{room_id}/requests",
            json={"provider": provider, "provider_track_id": provider_track_id, "play_now": play_now},
            headers=self._headers(user_id)
        )
        if res and res.status_code == 200:
            return True, "Added to queue", res.json()
        if res:
            try:
                data = res.json()
                return False, data.get("detail", "Failed to add track"), None
            except Exception:
                return False, "Unexpected server response", None
        return False, "Could not reach music server", None

    async def get_queue(self, room_id: str, user_id: int) -> Optional[List[Dict[str, Any]]]:
        res = await self._request("GET", f"rooms/{room_id}/queue", headers=self._headers(user_id))
        if res and res.status_code == 200:
            return res.json()
        return None

    async def control_playback(self, room_id: str, user_id: int, action: str, payload: Optional[Dict[str, Any]] = None) -> Tuple[bool, str]:
        res = await self._request(
            "POST",
            f"rooms/{room_id}/controls/{action}",
            json=payload if payload else None,
            headers=self._headers(user_id)
        )
        if res and res.status_code == 200:
            return True, f"Command {action} successful"
        if res:
            try:
                data = res.json()
                return False, data.get("detail", f"Action {action} failed")
            except Exception:
                return False, "Unexpected server response"
        return False, "Could not reach music server"


api_client = BackendAPIClient()
