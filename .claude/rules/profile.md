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
- `lib/profile/username.ts`: what a change of username costs (`docs/adr/2026-12-28-changing-the-username-costs-fosforos.md`). Change it only with `rename`; never add another field that edits `profile.name`.
- `lib/avatar/backstories.ts`: who each avatar is. A new avatar needs its own, in both languages, up to some 210 letters: the card keeps room for six rows on the narrowest phone.
  It never tells what the story mode reveals (`docs/story-script.md`).
