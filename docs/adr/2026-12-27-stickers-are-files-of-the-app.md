# The chat stickers are files of the app, and Telegram's a public pack

- **Status:** Accepted
- **Date:** 2026-12-27

## Context

Ignitro gives its players stickers for their chats, free, with matchsticks the first time they add a pack.
The app has no server, and each chat app takes stickers in its own way:

- **WhatsApp** has no public packs. An app on the phone offers them through a content provider, and WhatsApp reads them from it, then and whenever they change. A pack is all still (100 KB each) or all moving (500 KB each).
- **Telegram** has public packs with a link. It also lets an app import stickers into a player's account, but its rules say not to use that to share our own, because each player would create one more copy of the pack.

## Decision

The stickers are files of the app, in `static/stickers/`, with one list of what they are (`packs.json`).
The page shows them, and `StickersProvider` gives those same files to WhatsApp, which is the only one with permission to read them.

In Telegram they are two public packs of the owner's account, uploaded with a bot (`tools/stickers/telegram.py`), and the app only opens their links.

The gift of 500 matchsticks is given once in total, whichever the app. For WhatsApp, it is given when WhatsApp says it has the pack.
Telegram can't be asked, so opening the link is enough.
It is a third way to earn matchsticks, after playing and [sharing the app](2026-12-27-sharing-pays-not-installing.md). They are still never sold.

## Options considered

- **Importing into Telegram from the app.** One mechanism for both, but against Telegram's rules, and a pack added that way would never get new stickers.
- **Stickers downloaded from a server.** New ones without updating the app, but it needs a public address, and the site is private.
- **An app of only stickers.** What most sticker packs are. It would split the players in two, and couldn't give matchsticks in this one.
- **A gift for each app, or for each pack.** More matchsticks for more taps, and Telegram's can't be checked.
- **No gift for Telegram.** Safer, but someone who only uses Telegram would get nothing. The matchsticks only buy looks for their own phone, so a false one hurts nobody.

## Consequences

- The app is 3 MB bigger. The site doesn't keep them offline.
- New stickers need a new version of the app. WhatsApp then updates the packs by itself, but Telegram's have to be uploaded again.
- The provider's address (`app.ignitro.stickers`) and the packs' ids can't change: players would lose their packs.
- WhatsApp needs the app to stay on the phone: whoever deletes it may lose the packs, though not the stickers already sent.
- An iPhone app would need its own way to hand them to WhatsApp. Telegram's links already work there.
