# Table variants live in the engine's scoring

- **Status:** Accepted
- **Date:** 2026-12-24

## Context

The engine implements one reglamento, Se Pica's, which has no flor (1.6). People play truco with other rules, and asked for them: flor, another falta envido, an envido that doesn't add up ([truco-variants.md](../truco-variants.md)). A game already carries a `Scoring` (the target and the points per canto chain), fixed when it is created.

Flor is more than points: it adds cantos, and a moment when only the player who owes or answers one may act. The browser's bots play on integer simulators of the reglamento (`Duel`, `Mesa`), which are checked move by move against the engine and which their trained weights depend on.

## Decision

- The variants are fields of `Scoring` (`falta`, `flor`, `early_mazo`), next to the target and the chains. The defaults are the reglamento, so stored games and tournaments don't change.
- Each variant is on its own. A named version ("Bonaerense") is a set of them that only the setup screen knows; the API and the engine never see its name.
- The flor is a gate over the phases of a mano: while a flor is owed or waits for an answer, only that seat acts, in both rule modes.
- The simulators don't learn the flor. The server's bot plays the moments of a flor (as [ADR 0010](0010-client-side-bots-play-every-mode.md) does for others), and the browser's bots go on with the envido closed. They do learn the other falta envido, which is only a number.
- Only partidos with the reglamento's points are kept as training material.

## Options considered

- **A `variant` name in the API**, with the rules of each version behind it. Rejected: people mix the rules, and every new mix would be an engine change.
- **A third rule mode.** Rejected: modes say how the table is refereed, and these rules apply in both.
- **Reuse Modo Fiesta's Flor modifier.** Rejected: it is scored at the deal, with no cantos and no contraflor. The two share how much a flor is worth, and Modo Fiesta doesn't draw its Flor at a table that already has it.
- **Teach the flor to the simulators.** Rejected for now: it changes the state the bots were trained on, so every bot would need training and rating again.

## Consequences

- Another variant is a field with a default, its rule in the engine and a switch in the setup.
- The bots play a flor by simple odds, not by search, and the champion's envido isn't tuned for these tables. Their Elo speaks of the reglamento only.
- Modo Fiesta's event is now `flor_fiesta`, since `flor` is the canto.
- A game stored before this change reads the defaults from the class, so a field here must always have one.
