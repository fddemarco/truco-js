# An avatar's id can go, and it is still read

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

Rookie and Novice had two looks to start with: their own, and the one with a scarf that the story started with (`rookie_inicio`, `novice_inicio`).
They are now one, so two of the ids of `Character` have nothing to name.
[Avatars are won on the device](2026-12-27-avatars-are-won-on-the-device.md) says that an id is never renamed or removed, because it is stored in games and on devices.

## Decision

An id can leave `Character` when another avatar takes its place, and it is read for good as that one.
`RETIRED` has them, in `backend/app/games/characters.py` and in `frontend/src/lib/avatar/avatar.ts`.
Nothing gives, shows or writes a retired id again, and its art is deleted.

The rest of that record stays as it is.

## Options considered

- **Keep both ids with the same drawing.** Nothing stored changes, but the picker, the prizes and the art would have the same avatar twice, and two seats could look alike.
- **Remove them and nothing else.** A stored game with one of them wouldn't load, and a profile would go back to the default avatar.
- **Change what is stored.** The API can migrate its games, but not what is on each device.

## Consequences

- An old copy of the app, a stored game and a profile with a retired id go on working, with the new look.
- A retired id can't be used again for another avatar.
- The two lists must say the same.
