# Only la bolita has Modo Fiesta

- **Status:** Accepted
- **Date:** 2027-01-01

## Context

Truco, escoba and chinchón had a Modo Fiesta: a hidden deck of modifiers, revealed during the partida, that changed the cards, the cantos, the count or the score.
It was behind a flag, and never released.
Those games already have plenty: truco alone has five formats, flor, its table variants, two rule modes and a story.
It cost a lot to keep: truco's engine, its views and its bots asked about it in every phase, and every change to them had to work with each modifier.

## Decision

It is deleted from the three: the engines' hooks, the shared core (`app/party`), the routes' `party`, the powers, the texts, the art and truco's Fiestero achievement.
Dónde está la bolita keeps its own, which is simpler and only in the browser (B7 of its reglamento): without it, its base game has little in it.
Truco's looser way to play is the interactive mode.

## Options considered

- **Turning it off and keeping the code,** as it was until now. Nothing is planned for it, and every change to the engines would go on paying for it.
- **Keeping it in escoba and chinchón,** whose modifiers were fewer and simpler. The shared core would stay for two games that don't need it.

## Consequences

- A view has no `party`, a card no `effect`, and a move no `power`, `target` or `suit`. A request that still sends `party` plays a normal game.
- A game in progress keeps loading, unless it was played in Modo Fiesta: only a developer build can have one, and it is dropped.
- The `party` flag is only la bolita's.
