# Former team champions stay on offer, by a name of their own

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

- A promotion replaced a team champion everywhere: the net before it was left only in the bots' notebook, where no table can seat it.
- The nets don't differ only in strength. One sings falta envido all the time, another hardly ever, another raises more than anyone. The owner wants them for the story mode and for the game modes.
- One against one, a bot is one line in a list (`PICKS`). With partners there was no such list: only the champion and the rule bots.

## Decision

- **A list of nets with partners, `TEAM_NETS`** (`teamCatalog.ts`): a key, a name, a hint and a marker. `teamNets.json` has a copy of its net for each table size, put there by `pnpm lab team offer`.
- **Its name is `team:<key>`,** and `team:<key>~50` a weaker level, with the levels of the champion. Menus, dice, ratings, the host's browser and the story know it by that name.
- **A promotion never touches it.** `team:champion` is whoever holds the title; `team:faltero` is always the same net.
- **In a duelo of a pica-pica mano it plays as the one against one champion,** as the team champion does: these nets only know tables with partners.

## Options considered

- **Load each net from the notebook when it is asked for.** Less to load, but the host's browser would have to wait for it in the middle of a game, and the notebook isn't part of the app.
- **More levels of the champion.** A level is the same way of playing with mistakes; these are other ways of playing.

## Consequences

- The keys travel in saved games, so one that is on offer can't be renamed.
- Six more nets, about 34 KB each before compression, load with the champions' when a table with partners opens.
- They use señas in front of anyone, a player with a whole team included: there is no former net of the kind that sees its team's cards on offer.
- The story can name one as a rival, but its leagues are still one against one.
