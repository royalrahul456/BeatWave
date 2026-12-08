import uuid
from typing import List, Optional
from app.schemas.domain import TrackResponse
from app.services.real_music import real_music_service


REPO_RAW_BASE = "https://raw.githubusercontent.com/m-inan/react-native-music-app/master/data"


class MusicProviderService:
    """
    Music Provider combining the curated MP3 & artwork catalogue from
    m-inan/react-native-music-app with live search fallback for synchronized playback.
    """

    REPO_CATALOGUE = [
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111101"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_1",
            "title": "Get Lucky",
            "artist": "Daft Punk ft. Pharrell Williams, Nile Rodgers",
            "album": "Pop",
            "duration_ms": 249000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/getlucky.png",
            "audio_url": f"{REPO_RAW_BASE}/sounds/getlucky.mp3",
            "source_attribution": "Pop • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111102"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_2",
            "title": "Counting Stars",
            "artist": "OneRepublic",
            "album": "Pop",
            "duration_ms": 258000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/countingstars.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/countingstars.mp3",
            "source_attribution": "Pop • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111103"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_3",
            "title": "Lights",
            "artist": "Ellie Goulding",
            "album": "Pop",
            "duration_ms": 242000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/lights.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/lights.mp3",
            "source_attribution": "Pop • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111104"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_4",
            "title": "Grenade",
            "artist": "Bruno Mars",
            "album": "Pop",
            "duration_ms": 230000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/grenade.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/grenade.mp3",
            "source_attribution": "Pop • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111105"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_5",
            "title": "Addicted To You",
            "artist": "Avicii",
            "album": "Pop",
            "duration_ms": 146000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/addictedtoyou.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/addictedtoyou.mp3",
            "source_attribution": "Pop • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111106"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_6",
            "title": "Renegades",
            "artist": "X Ambassadors",
            "album": "Pop",
            "duration_ms": 200000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/renegades.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/renegades.mp3",
            "source_attribution": "Pop • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111107"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_7",
            "title": "Riptide",
            "artist": "Vance Joy",
            "album": "Pop",
            "duration_ms": 198000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/riptide.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/riptide.mp3",
            "source_attribution": "Pop • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111108"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_8",
            "title": "Dont Stop Me Now",
            "artist": "Queen",
            "album": "Rock",
            "duration_ms": 212000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/dontstopmenow.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/dontstopmenow.mp3",
            "source_attribution": "Rock • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111109"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_9",
            "title": "Another Brick In The Wall",
            "artist": "Pink Floyd",
            "album": "Rock",
            "duration_ms": 236000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/anotherbrickinthewall.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/anotherbrickinthewall.mp3",
            "source_attribution": "Rock • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111110"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_10",
            "title": "Piano Sonata No. 1 in F minor",
            "artist": "Ludwig van Beethoven",
            "album": "Classic",
            "duration_ms": 1072000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/pianosonata.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/pianosonata.mp3",
            "source_attribution": "Classic • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111111"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_11",
            "title": "Symphony No. 40 in G minor K.550",
            "artist": "Wolfgang Amadeus Mozart",
            "album": "Classic",
            "duration_ms": 1585000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/symphony.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/symphony.mp3",
            "source_attribution": "Classic • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111112"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_12",
            "title": "Violin Sonata No. 2 in A minor BWV.1003",
            "artist": "Johann Sebastian Bach",
            "album": "Baroque",
            "duration_ms": 1476000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/violinsonata.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/violinsonata.mp3",
            "source_attribution": "Baroque • Curated MP3",
            "availability_status": "available",
        },
        {
            "id": uuid.UUID("11111111-1111-1111-1111-111111111113"),
            "provider": "beatwave_repo",
            "provider_track_id": "rn_13",
            "title": "Cello Sonata No. 3 in A Minor RV.43",
            "artist": "Antonio Vivaldi",
            "album": "Baroque",
            "duration_ms": 887000,
            "artwork_url": f"{REPO_RAW_BASE}/artworks/cellosonata.jpg",
            "audio_url": f"{REPO_RAW_BASE}/sounds/cellosonata.mp3",
            "source_attribution": "Baroque • Curated MP3",
            "availability_status": "available",
        },
    ]

    REPO_PLAYLISTS = [
        {"id": 1, "title": "Pop", "items": ["rn_1", "rn_2", "rn_3", "rn_4", "rn_5", "rn_6", "rn_7", "rn_8"]},
        {"id": 2, "title": "Rock", "items": ["rn_8", "rn_9"]},
        {"id": 3, "title": "Classic", "items": ["rn_10", "rn_11"]},
        {"id": 4, "title": "Baroque", "items": ["rn_12", "rn_13"]},
    ]

    # Featured trending tracks shown before user searches (uses curated repo tracks)
    FEATURED_TRENDING = REPO_CATALOGUE[:6]

    def get_catalogue(self):
        return {
            "tracks": [TrackResponse(**t) for t in self.REPO_CATALOGUE],
            "playlists": self.REPO_PLAYLISTS,
        }

    async def search(self, query: str) -> List[TrackResponse]:
        if not query or not query.strip():
            return [TrackResponse(**t) for t in self.REPO_CATALOGUE]

        q_lower = query.strip().lower()

        # 1. Check curated repo catalogue first (by title, artist, or genre/album)
        repo_matches = [
            TrackResponse(**t)
            for t in self.REPO_CATALOGUE
            if q_lower in t["title"].lower()
            or q_lower in t["artist"].lower()
            or q_lower in (t.get("album") or "").lower()
        ]
        if repo_matches:
            return repo_matches

        # 2. Search live music tracks via real_music_service
        raw_results = await real_music_service.search(query, limit=6)
        if not raw_results:
            return [TrackResponse(**t) for t in self.FEATURED_TRENDING]

        tracks = []
        for r in raw_results:
            tracks.append(
                TrackResponse(
                    id=uuid.uuid5(uuid.NAMESPACE_DNS, f"{r['provider']}:{r['provider_track_id']}"),
                    provider=r["provider"],
                    provider_track_id=r["provider_track_id"],
                    title=r["title"],
                    artist=r["artist"],
                    album=r.get("album"),
                    duration_ms=r.get("duration_ms", 180000),
                    artwork_url=r.get("artwork_url"),
                    audio_url=None,
                    source_attribution=r.get("source_attribution", "Real Music"),
                    availability_status="available"
                )
            )
        return tracks

    async def get_track(self, provider: str, provider_track_id: str) -> Optional[TrackResponse]:
        # Check curated repo catalogue first
        for t in self.REPO_CATALOGUE:
            if t["provider_track_id"] == provider_track_id:
                return TrackResponse(**t)

        # Extract direct or authorized fallback stream
        info = await real_music_service.get_audio_url(provider_track_id)
        if not info:
            info = {
                "audio_url": real_music_service.get_fallback_audio_url(provider_track_id),
                "title": f"Track {provider_track_id}",
                "artist": "BeatWave Artist",
                "duration_ms": 180000,
                "artwork_url": f"https://i.ytimg.com/vi/{provider_track_id}/hqdefault.jpg"
            }

        return TrackResponse(
            id=uuid.uuid5(uuid.NAMESPACE_DNS, f"{provider}:{provider_track_id}"),
            provider=provider,
            provider_track_id=provider_track_id,
            title=info.get("title", f"Track {provider_track_id}"),
            artist=info.get("artist", "BeatWave Artist"),
            album=info.get("album"),
            duration_ms=info.get("duration_ms", 180000),
            artwork_url=info.get("artwork_url") or f"https://i.ytimg.com/vi/{provider_track_id}/hqdefault.jpg",
            audio_url=info.get("audio_url") or real_music_service.get_fallback_audio_url(provider_track_id),
            source_attribution=info.get("source_attribution", "BeatWave Audio Stream"),
            availability_status="available"
        )


provider_service = MusicProviderService()
