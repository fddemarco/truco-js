# Changing the username costs matchsticks, and it is kept on the device

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

The player's name was a field that could be edited at any time, in the settings, in the story and for each table.
The name should be a username: chosen once, and changed for a price that grows, which also gives matchsticks something to be spent on beyond looks.
There are no accounts and no server that knows the players, and on the website there is no shop today, so nobody can earn matchsticks there.

## Decision

- The username is the profile's `name`, on this device, with how many times it was changed (`renames`).
- Choosing it on the first visit is free. The first change costs 1000 matchsticks and each one after costs 1000 more (`renamePrice`, `frontend/src/lib/profile/username.ts`).
- Without the shop's flag a change is free, and it doesn't count for the price later.
- The player goes by it everywhere: no screen asks this player for another name.
- A new one has at most 15 letters. Longer ones from before are kept as they were.

## Options considered

- **The same price each time.** Simpler, but Clash of Clans, Clash Royale and Brawl Stars all raise it, which lets someone fix a bad choice and still makes a name worth keeping.
- **The first change free,** as in those games. Franco asked for 1000 from the first one.
- **No changes where there is no shop.** A typo on the first visit would stay for ever.
- **Unique usernames.** They need accounts and a server that keeps them, for an app that plays offline.

## Consequences

- Two players can have the same username, online too: it says who someone is at a table, and proves nothing.
- Deleting the app's data starts again, with a free name. Someone who knows how can change the storage, as with [the purse](2026-12-24-the-purse-stays-on-the-phone.md).
- If accounts ever come, uniqueness and the price have to move to the server together.
- Switching the shop on for the website starts charging players who had been changing their name for free.
