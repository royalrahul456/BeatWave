from aiogram import Router, types, F
from aiogram.filters import Command
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo
from bot.config import bot_settings
from bot.services.api_client import api_client

router = Router()


def get_mini_app_keyboard(room_id: str, text: str = "Open BeatWave", is_group: bool = False):
    if is_group or not bot_settings.MINI_APP_URL.startswith("https://"):
        url = f"https://t.me/{bot_settings.BOT_USERNAME}/{bot_settings.MINI_APP_SHORT_NAME}?startapp={room_id}"
        button = InlineKeyboardButton(text=text, url=url)
    else:
        url = f"{bot_settings.MINI_APP_URL.rstrip('/')}?room_id={room_id}"
        button = InlineKeyboardButton(text=text, web_app=WebAppInfo(url=url))
    return InlineKeyboardMarkup(inline_keyboard=[[button]])


GUIDE = (
    "BeatWave / Group listening\n\n"
    "Open the room on each phone to listen together.\n"
    "Try /play Cyan Pulse or /play demo for all original demos.\n\n"
    "/queue  Upcoming songs\n/nowplaying  Player and controls\n"
    "/room  Open the Mini App\n/dj  Who controls playback?\n\n"
    "DJ and group admins\n/pause  /resume  /skip  /loop  /shuffle  /stop"
)


@router.message(Command("help"))
async def cmd_help(message: types.Message):
    await message.answer(GUIDE, parse_mode=None)


@router.callback_query(F.data == "help_menu")
async def cb_help_menu(query: types.CallbackQuery):
    await query.answer()
    await query.message.answer(GUIDE, parse_mode=None)


@router.message(Command("start", "room", "theme", "dj"))
async def cmd_room(message: types.Message):
    args = message.text.split(maxsplit=1)
    user = message.from_user
    private = message.chat.type == "private"
    if private and len(args) == 2:
        from uuid import UUID
        try:
            target = str(UUID(args[1]))
        except ValueError:
            return await cmd_help(message)
        room = await api_client.get_room(target, user.id)
    else:
        room = await api_client.get_or_create_room(message.chat.id, user.id, message.chat.title)
    if not room:
        return await message.answer("Room unavailable. Check group membership and bot admin access.")
    dj = room.get("current_dj") or {}
    name = dj.get("display_name") or dj.get("username") or "Group admins"
    label = room.get("group_title") if not private or len(args) > 1 else "Personal room"
    text = f"BeatWave / {label}\nDJ: {name}\nEveryone can request music. Try /play demo."
    keyboard = get_mini_app_keyboard(room["id"], is_group=not private)
    if private:
        keyboard.inline_keyboard.append([InlineKeyboardButton(
            text="Add to a group", url=f"https://t.me/{bot_settings.BOT_USERNAME}?startgroup=true"
        )])
    await message.answer(text, parse_mode=None, reply_markup=keyboard)


@router.message(Command("owner"))
@router.message(Command("developer"))
async def cmd_owner(message: types.Message):
    await message.answer(
        "BeatWave support / Rahul",
        reply_markup=InlineKeyboardMarkup(inline_keyboard=[[
            InlineKeyboardButton(text="Message Rahul", url="https://t.me/royalrahul456")
        ]]),
    )
