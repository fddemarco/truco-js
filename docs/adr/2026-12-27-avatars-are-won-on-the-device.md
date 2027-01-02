# Avatars are won on the device, and the API takes any of them

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

Truco's story gives avatars: its rivals, its champions and the clothes of the two pupils ([story-mode.md](../story-mode.md)).
They could stay in the story or go to every game, and somebody has to stop a player from wearing one that isn't won.
The story's progress is only on the device ([the record](2026-12-27-story-progress-stays-on-the-device.md)), so the API can't know what anybody has won.

## Decision

There is one cast for every game. What is won in the story can be worn in all of them, online too, with its signals.

The lock is in the avatar picker, on the device. The API accepts any id of `Character` (`backend/app/games/characters.py`) without asking whether it was won.

- A look in other clothes is an id of its own (`novice_neighborhood`), so a seat still has one field for its avatar.
- The server gives seats at random only the ten that everybody has, and never someone who is at the table in other clothes.
- The avatars of the story are never sold. The ten that were free stay free.

## Options considered

- **Avatars that only truco has.** The other games would download and test nothing new, but a prize that is only seen in the game where it was won is worth less, and every shared screen would need two casts.
- **The browser proves what it won.** Without accounts, the proof would be made by the same browser that wants the avatar. It adds work and stops nobody.
- **The avatar and the clothes as two fields.** It says what they are, but it changes the API, the stored games and every place that draws a face.

## Consequences

- Someone who knows how can wear an avatar they didn't win. It changes only how they look, so nothing is lost.
- An id of `Character` is stored in games and on devices: once published it is never renamed or removed.
- Another player's avatar may be one this player hasn't won, so every build carries the art of the whole cast. It is 12 MB instead of 4.9.
- Deleting the app's data loses the avatars with the story.
