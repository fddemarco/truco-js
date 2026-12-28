---
paths:
  - "tools/marketing/**"
---

# The marketing pieces

Google Play's icon, banners and screenshots, the social posts, the avatars' cards and the gameplay video.

- `make marketing` makes them all from nothing into `data/marketing/`, in about seven minutes. It needs `make install` done once, and `ffmpeg`.
- Only the scripts are in the repository: the pieces are never committed, and `make clean` deletes them.
- **To change one piece**, run its own script, in the Makefile's order: each one starts from what the ones before it left in `data/marketing/work/`. Most take the names of what to make, as their headers say.
- **A new post** is an entry in `POSTS` (`images.mjs`), and an avatar's card is one in `CAST` (`cards.mjs`). Build it with what is there: the letters, the logo of matches, the dots and the avatars in `kit.mjs`, and the speech bubble, the explosion, the thick letters and the rays in `comic.mjs`.
  What a piece needs and another could use goes in one of those two, not in the piece. `node tools/marketing/comic.mjs` draws a sample of each.
- The screenshots and the video are the real app, served from this repository, so running it again after a change to the app is enough. The cards dealt are staged as the browser asks for the engine: `phone.mjs` patches two Python files on their way, never in the repository. If those lines change, it stops and says which.
- One thing in the video is drawn over the app: in the round of the eight señas, each face comes forward, big and with the seña's name. The app shows only the señas of the player looked at.
- `film.mjs` films again when the bot doesn't play what the scene needs. The video's cuts follow the marks of the take, not fixed times.
- The avatars' cards use the drawings of the MVP's scenes, as stills. Their clips move and sound like the scenes, which are experimental, so `make marketing` doesn't make them: `cards.mjs --clips` and then `clips.py` do.
- The texts are in Spanish and English, because Google Play's page is in both. The rest is in Spanish.
- The pieces say only what the published app has: no online play, no other games, no prices, and nothing whose flag is off (Modo Fiesta, the MVP's scenes). What shows the story mode goes to `story-mode/`, to be held until it is published.
- The store page's words and each post's caption are in [a document of their own](https://claude.ai/artifact/D41e2JqtLChJfxCZuGDmeW).
