from aiogram import Router, types, F
from aiogram.filters import Command
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from bot.services.api_client import api_client
from bot.handlers.general import get_mini_app_keyboard

router = Router()


async def room_for(message: types.Message, uid: int):
    return await api_client.get_or_create_room(message.chat.id, uid, message.chat.title)


def keyboard(message, room):
    return get_mini_app_keyboard(room["id"], is_group=message.chat.type != "private")


async def request_song(message, room, uid, provider, key):
    ok, reason, item = await api_client.add_track_request(room["id"], uid, provider, key)
    if not ok or not item:
        return await message.answer(str(reason), parse_mode=None)
    track = item["track"]
    status = "Now playing" if item["status"] == "current" else "Added to queue"
    await message.answer(
        f"{status} / {track['title']}\n{track['artist']} · Original demo",
        parse_mode=None, reply_markup=keyboard(message, room)
    )


@router.message(Command("play", "p"))
@router.message(F.chat.type == "private", F.text, ~F.text.startswith("/"))
async def cmd_play(message: types.Message):
    query = message.text.strip()
    if query.startswith("/"):
        query = (query.split(maxsplit=1) + [""])[1]
    if not 1 <= len(query) <= 100:
        return await message.answer("Try /play Cyan Pulse or /play demo. Use up to 100 characters.")
    uid = message.from_user.id
    room = await room_for(message, uid)
    if not room:
        return await message.answer("Cannot open this room. Check the bot's group permissions.")
    results = await api_client.search_tracks(room["id"], uid, query)
    if results is None:
        return await message.answer("Search is unavailable. Please try again.")
    if not results:
        return await message.answer("No matching original demo. Use /play demo to browse.")
    if len(results) == 1:
        track = results[0]
        return await request_song(message, room, uid, track["provider"], track["provider_track_id"])
    rows = [[InlineKeyboardButton(text=t["title"], callback_data=f"req:{t['provider']}:{t['provider_track_id']}")]
            for t in results[:8]]
    await message.answer("Pick a demo to queue", reply_markup=InlineKeyboardMarkup(inline_keyboard=rows))


@router.callback_query(F.data.startswith("req:"))
async def cb_add_request(callback: types.CallbackQuery):
    await callback.answer()
    uid = callback.from_user.id
    room = await room_for(callback.message, uid)
    parts = callback.data.split(":")
    if not room or len(parts) != 3:
        return await callback.message.answer("Selection unavailable. Try /play demo again.")
    await request_song(callback.message, room, uid, *parts[1:])


def duration(ms):
    return f"{ms // 60000}:{ms // 1000 % 60:02d}"


@router.message(Command("queue", "nowplaying", "np"))
async def cmd_queue(message: types.Message):
    uid = message.from_user.id
    room = await room_for(message, uid)
    if not room:
        return await message.answer("Room unavailable. Try /room.")
    state = room["playback_state"]
    item = state.get("current_queue_item")
    keys = keyboard(message, room)
    lines = []
    if item:
        track = item["track"]
        lines.append(f"{state['status'].title()} / {track['title']}")
        lines.append(f"{duration(state['position_ms'])} / {duration(track['duration_ms'])}")
        toggle = "pause" if state["status"] == "playing" else "resume"
        keys.inline_keyboard.append([
            InlineKeyboardButton(text=toggle.title(), callback_data=f"dj:{toggle}"),
            InlineKeyboardButton(text="Skip", callback_data="dj:skip")
        ])
    if message.text.split("@")[0] == "/queue":
        queue = await api_client.get_queue(room["id"], uid)
        if queue is None:
            return await message.answer("Cannot load the queue. Try again.")
        upcoming = [q for q in queue if q["status"] == "queued"]
        lines.append(f"Up next ({len(upcoming)})")
        lines.extend(f"{i}. {q['track']['title']}" for i, q in enumerate(upcoming[:12], 1))
    if not item:
        lines.append("Try /play demo to start listening.")
    await message.answer("\n".join(lines), parse_mode=None, reply_markup=keys)


async def control(message, uid, action):
    room = await room_for(message, uid)
    if not room:
        return "Cannot open this room."
    payload = None
    if action == "loop":
        mode = room["playback_state"]["loop_mode"]
        payload = {"mode": {"off": "track", "track": "queue", "queue": "off"}[mode]}
    ok, reason = await api_client.control_playback(room["id"], uid, action, payload)
    if not ok:
        return str(reason)
    return f"Repeat {payload['mode']}" if payload else reason


@router.callback_query(F.data.in_({"dj:pause", "dj:resume", "dj:skip", "ctrl:skip"}))
async def cb_dj_control(callback: types.CallbackQuery):
    result = await control(callback.message, callback.from_user.id, callback.data.split(":")[1])
    await callback.answer(result[:180])
    if result.startswith("Command"):
        room = await room_for(callback.message, callback.from_user.id)
        if not room:
            return
        state = room["playback_state"]
        item = state.get("current_queue_item")
        toggle = "pause" if state["status"] == "playing" else "resume"
        keys = callback.message.reply_markup
        if keys:
            rows = [row for row in keys.inline_keyboard if any(b.url or b.web_app for b in row)]
            text = "Queue finished. Try /play demo."
            if item:
                rows.append([InlineKeyboardButton(text=toggle.title(), callback_data=f"dj:{toggle}"),
                             InlineKeyboardButton(text="Skip", callback_data="dj:skip")])
                track = item["track"]
                text = (f"{state['status'].title()} / {track['title']}\n"
                        f"{duration(state['position_ms'])} / {duration(track['duration_ms'])}")
            if callback.message.text != text or rows != keys.inline_keyboard:
                await callback.message.edit_text(text, parse_mode=None,
                    reply_markup=InlineKeyboardMarkup(inline_keyboard=rows))


@router.message(Command("pause", "resume", "skip", "stop", "shuffle", "loop"))
async def cmd_control(message: types.Message):
    action = message.text.split()[0].split("@")[0][1:]
    result = await control(message, message.from_user.id, action)
    await message.answer(result, parse_mode=None)


@router.message(Command("lyrics"))
async def cmd_lyrics(message: types.Message):
    await message.answer("Lyrics are unavailable for the instrumental demos.")
