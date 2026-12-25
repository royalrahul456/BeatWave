"""Original synthesized demo music. No external catalogue or stream extraction."""
from array import array
from functools import lru_cache
from io import BytesIO
from math import exp, sin, tau
from uuid import NAMESPACE_URL, uuid5
import wave

from app.schemas.domain import TrackResponse

SONGS = {
    "pulse": ("Cyan Pulse", 110, (0, 3, 7, 10, 12, 7, 3, 10)),
    "orbit": ("Night Orbit", 130.81, (7, 12, 14, 16, 19, 16, 14, 12)),
    "tide": ("Low Tide", 98, (12, 7, 5, 3, 0, 5, 7, 10)),
    "haze": ("Solar Haze", 146.83, (0, 7, 14, 12, 9, 7, 4, 7)),
}


@lru_cache(maxsize=len(SONGS))
def render_demo(key: str) -> bytes:
    """Render a 4-bar synth phrase and repeat it for 32 seconds."""
    _, root, notes = SONGS[key]
    rate = 22050
    samples = array("h")
    for i in range(rate * 8):
        t = i / rate
        beat = t % 0.5
        step = t % 0.25
        note = notes[int(t * 4) % 8] + (0, 5, 0, -2)[int(t // 2)]
        phase = tau * root * 2 ** (1 + note / 12) * step
        pluck = (sin(phase) + 0.23 * sin(2 * phase)) * exp(-13 * step)
        bass = sin(tau * root * beat) * exp(-5 * beat)
        kick = sin(tau * (49 * beat + 2 * (1 - exp(-40 * beat)))) * exp(-19 * beat)
        envelope = min(1, step * 150, (0.25 - step) * 90)
        samples.append(int(envelope * (9000 * pluck + 6800 * bass + 9400 * kick)))
    out = BytesIO()
    with wave.open(out, "wb") as wav:
        wav.setparams((1, 2, rate, 0, "NONE", ""))
        wav.writeframes(samples.tobytes() * 4)
    return out.getvalue()


def demo(key: str) -> TrackResponse:
    return TrackResponse(
        id=uuid5(NAMESPACE_URL, "beatwave:demo:" + key),
        provider="synth", provider_track_id=key, title=SONGS[key][0],
        artist="BeatWave Studio", duration_ms=32000,
        audio_url=f"/api/v1/demo/{key}.wav",
        source_attribution="BeatWave original demo", availability_status="available",
    )


class DemoProvider:
    def get_catalogue(self):
        return {"tracks": [demo(key) for key in SONGS], "playlists": []}

    async def search(self, query: str):
        return [demo(key) for key, (title, *_) in SONGS.items()
                if query.strip().casefold() in (title + " BeatWave Studio demo").casefold()]

    async def get_track(self, provider: str, provider_track_id: str):
        if provider == "synth" and provider_track_id in SONGS:
            return demo(provider_track_id)
        return None


provider_service = DemoProvider()
