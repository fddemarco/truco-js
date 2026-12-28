---
paths:
  - "frontend/src/lib/stickers/**"
  - "frontend/src/routes/stickers/**"
  - "frontend/scripts/stickers.mjs"
  - "frontend/static/stickers/**"
  - "frontend/android/app/src/main/java/app/ignitro/Stickers*.java"
  - "tools/stickers/**"
---

# The chat stickers

How to publish them is in `docs/android.md` (The stickers), and why they are like this in `docs/adr/2026-12-27-stickers-are-files-of-the-app.md`.

- `pnpm gen-stickers` makes everything in `static/stickers/` and `assets/stickers/` from the avatars and `static/cheers/`: never edit those by hand. Run it again after changing that art.
- `static/stickers/packs.json` is read by the page, by Android's `StickersProvider` and by `tools/stickers/telegram.py`. Change its shape in the four places.
- A pack's `id` never changes: WhatsApp knows by it who has the pack. A pack is all still or all moving, with 3 to 30 stickers.
- WhatsApp refuses a whole pack for one file out of its limits, and only says so on the phone: `packs.test.ts` checks them.
- No cards in any sticker: `tools/stickers/avatars.py` draws the avatars as the MVP's scenes have them, without cards or hands.
- The page shows only a few of each pack (`shown`, in `scripts/stickers.mjs`).
- An animated sticker's first frame has the whole picture, because WhatsApp stops there.
- Only the avatars everybody has (`CHARACTERS`), never the story's: some of them are a secret.
- Each pack has its own button. WhatsApp's rules forbid adding them all at once, and Telegram's, importing ours from the app.
- The gift is `gift("stickers", ...)` in the purse (after changing it, `make shop-prices`): once ever, for either app. What WhatsApp says it has is what counts, never the button.
- A browser has no WhatsApp: `/dev` seen as the app gets a pretend one. The site's visitors are sent to the app.
