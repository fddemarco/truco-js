# The team champion is of two kinds: one shares its cards, one shares signals

- **Status:** Accepted
- **Date:** 2026-12-28

## Context

- One net per table size played every table with partners. It saw its own cards and the signals it noticed, whoever it played against.
- A person can play their whole team alone and see all of its cards. Against the 2 v 2 champion, the same rule bot wins 10 to 15 points more of its matches when it sees its partner's hand (note 0123 of the bots' notebook). Two bots passing signals were playing against one player who needs none.
- The owner asked for bots that share the same vision to be separate from bots that have to use signals.

## Decision

- **Two nets per table size, trained apart.** `team:champion` sees its own cards and uses signals. `team:shared` also sees its partners' cards and makes no signals. Neither ever sees a rival's cards.
- **The table says which one sits.** Whoever plays their whole team meets the shared kind; everyone else, rooms included, the signals kind. Menus, the story and what the browser saves know only `team:champion`.
- **`BotState.mates` brings the partners' cards,** only those of partners that are client-side bots too. The host's browser plays those seats and can read their cards with their tokens already, so it learns nothing new. A person's cards are never there.
- **Without every partner's cards, the shared kind plays as the signals kind.**
- **Each kind trains against its own kind of rival.** Every rule bot in the pools counts its card on the table when it answers a truco.

## Options considered

- **One net that sometimes sees its partners' cards.** One file less per table size, but it splits a net of 32 units between two games, and asks it to play well without what it learned to rely on.
- **The browser asks for each partner's state.** No change in the API, but one more request per partner and hand (ADR 0008).
- **Let the player pick the kind.** Two more choices in the menu, one of which is unfair at every table.

## Consequences

- Two more nets, about 35 KB each before compression, loaded with the others when a table with partners opens.
- A promotion is now of a format and a kind, and a change in the training has four nets to train.
- In a duel of a pica-pica hand nothing changes: it is one against one.
- The other team bots (`<core>@<layer>`) stay as they were, at every table.
