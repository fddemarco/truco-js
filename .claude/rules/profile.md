---
paths:
  - "frontend/src/lib/profile/**"
  - "frontend/src/lib/profile.svelte.ts"
  - "frontend/src/routes/profile/**"
  - "frontend/src/lib/avatar/**"
  - "frontend/src/lib/components/CharacterPicker.svelte"
  - "frontend/src/lib/components/FaceTile.svelte"
---

# The player's profile and the avatars

- `/profile` (`lib/profile/ProfilePage.svelte`) is where the player changes who they are: username, avatar and clothes. `CharacterPicker` is the small one, for the first visit and for a table's seats.
- Which avatars there are to choose and to win is `lib/story/roster.ts`, for both.
- What the story gives is a shape named "???" until it is won (`isUntold`), and says only which league gives it. The end's prize has not even a shape (`isHidden`).
- What an avatar wears is won in the story (`clothesOf`) or bought (`skinsOf`): `isMine` in `roster.ts` says whether the player has it. The profile sells the skins; the picker has only the ones bought.
- A new skin: its drawing (`docs/art-prompts.md` §1.5), its line in `lib/avatar/skins.ts` and its id in the backend's `characters.py`, then `make gen-api`. Its name fits under a face on a phone: up to some 10 letters.
  An id never changes and is never used again (`docs/adr/2026-12-28-skins-are-characters-the-api-takes-from-anyone.md`).
- `lib/profile/username.ts`: what a change of username costs (`docs/adr/2026-12-28-changing-the-username-costs-matchsticks.md`). Change it only with `rename`; never add another field that edits `profile.name`.
- `profile.name` is empty until the player sets up a local game or comes into a room, where `WelcomeDialog` asks for it. A table that doesn't ask takes `nameAs(character)`.
- `lib/avatar/backstories.ts`: who each avatar is. A new avatar needs its own, in both languages, up to some 210 letters: the card keeps room for six rows on the narrowest phone.
  It never tells what the story mode reveals (`docs/story-script.md`).
