# Skins are characters, and the API takes them from anyone

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The ten avatars that everybody has get skins, three each, sold for 500 matchsticks.
At a table everyone has to see them, online too, so the server has to know them.
What a player bought is in the purse, on their device ([why](2026-12-24-the-purse-stays-on-the-phone.md)), so the server can't know who has one.

## Decision

- A skin is a character of its own, `<avatar>_<skin>`, as the story's clothes already are. It goes through the seats, the rooms and the saved games as any other.
- The list is written twice: in `backend/app/games/characters.py` and in `frontend/src/lib/avatar/skins.ts`, which also has the names and the price. The API's generated types and the frontend's lint say if a table meets one that the frontend doesn't know.
- The API takes a skin from anyone. Only the app's own screens ask for it to be bought.
- No seat gets one at random, and nobody gets the avatar of someone who is at the table in a skin.
- An id is permanent: it is in players' purses, in their profiles and in saved games.
- The website keeps a skin for playing offline only once it was seen, since the thirty weigh 9 MB. The Android app has them all inside.

## Options considered

- **A second field on the seat, `skin`.** Cleaner to read, but every game, view and saved game would carry it, and the art, the preloading and the story's clothes already go by one id.
- **The server checks who bought it.** It needs accounts and a purse on the server, for something that changes nothing in a game.
- **Only the buyer sees it,** as with the card backs. Nobody would buy clothes that the others can't see.

## Consequences

- Someone who calls the API by hand can wear a skin without buying it.
- A new skin needs a deploy of the backend before the app that sells it.
- Each skin adds about 300 KB to the Android app.
