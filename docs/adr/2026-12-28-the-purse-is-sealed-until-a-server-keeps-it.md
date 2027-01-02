# The purse is sealed on the phone until a server keeps it

- **Status:** Accepted. That the achievements aren't sealed is superseded by [Matchsticks are sold in packs](2026-12-28-matchsticks-are-sold-in-packs.md): they pay matchsticks now. The server came with [the accounts](2026-12-28-players-sign-in-with-google-and-the-server-keeps-their-matchsticks.md), and the seal stays for who has none
- **Date:** 2026-12-28

## Context

The purse is text in the app's storage, so anyone who can open that storage could write themselves any number of matchsticks.
[The purse stays on the phone](2026-12-24-the-purse-stays-on-the-phone.md) left it unsigned, because the key would be in the app.
Franco now wants casual edits stopped.
Payments and accounts are being thought about for later, and aren't decided here.

In the app from Google Play the storage is only reachable on a rooted phone, or by changing the app itself. In a browser and in the test APKs it is a few clicks away.
Google Play has no version of the app yet, so no player has an unsealed purse.

## Decision

- What is stored is the purse and an HMAC-SHA256 of it, with a key that is in the code (`frontend/src/lib/shop/seal.ts`).
- A purse whose seal doesn't fit starts again, with the welcome.
- A purse with no seal is from before this. Only the developer build believes it, and seals it with its next change. That build gives matchsticks away in `/dev` anyway.
- Nothing sold for money rests on the seal. If matchsticks are ever sold, a balance kept on a server comes first. How is for a later record.

## Options considered

- **A salted hash.** A salt is stored beside what it protects, so whoever edits the purse could make the hash again. What is needed is a key, which is what an HMAC has.
- **A server now.** It is the only real protection, but it needs accounts, a database per player and a connection, for an app that has none of them and sells nothing yet.
- **A key in Android's Keystore.** It can't be copied out of the phone, but a rooted phone can still ask it to seal anything, and it doesn't come back with Android's backup: a new phone would lose the purse.
- **Encrypting the purse.** The same key in the same place: it hides the number and protects no more.
- **A hash of our own, with no package.** Smaller, but easy to get wrong. `@noble/hashes` has no dependencies and answers at once; the browser's `crypto.subtle` doesn't, so closing the app in between would break the player's own seal.

## Consequences

- Whoever reads the code, which is public, can still seal any purse. Putting an old copy of a purse back works too, and so does cheating in what pays: the games, the phone's date.
- The achievements, the story's progress and the username aren't sealed.
- The key and the format never change without still reading the old ones, or every player starts again. A test keeps a seal made today.
- Going back to a version from before the seal starts the purse again.
