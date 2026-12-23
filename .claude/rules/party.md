---
paths:
  - "frontend/src/lib/party/**"
  - "frontend/src/lib/components/party/**"
  - "backend/app/party/**"
  - "backend/app/truco/party/**"
  - "backend/app/bots/party.py"
  - "backend/app/*/party.py"
  - "backend/tests/**/test_party*.py"
  - "docs/party-mode.md"
---

# Modo Fiesta

- **Modo Fiesta** (party mode, `docs/party-mode.md`): an option of one-off games in either mode (`party` in `POST /api/games`): a hidden deck of up to five modifiers, revealed every 10 combined points.
  Each modifier is one pluggable class in `backend/app/truco/party/modifiers/`;
  server bots use powers through `backend/app/bots/party.py`, and for client-side bots too.
  Escoba and chinchón have it too (§11), on the shared core `backend/app/party/core.py` (draft, sorteo, reveal schedule) that truco's run drafts through;
  at their tables `TablePartyStrip` and `PartyReveal` (`frontend/src/lib/components/party/`) with each game's catalogue (`lib/<game>/party.ts`).
- **Modo Fiesta tests:** each modifier has its rule tests (`backend/tests/truco/test_party.py`), whole partidos in every format and mode it can be drawn for with view invariants checked after every move (`tests/test_party_every_modifier.py`), and the views those games produce drawn by the real table (`make party-views` writes `frontend/src/lib/components/party/views.json`, `PartyTables.test.ts` renders them).
  A new modifier is covered by all three once registered; run `make party-views` after adding one.

## Backend

- `backend/app/party/`: Modo Fiesta's shared core (no game, web or DB imports): core.py (Scope, Kind, Grant, Intensity, PartySetup, the draft by power budget, the biased sorteo with its edge ledger, Reveal and Schedule).
  Truco's run drafts through it; escoba's and chinchón's runs are built on it
- `backend/app/truco/party/`: Modo Fiesta (docs/party-mode.md): base.py (the `Modifier` plug-in class: metadata + hooks with neutral defaults;
  `@register` into REGISTRY), run.py (PartyRun: the draft by intensity budget, reveals every `target/3` combined points at the deal, one modifier `in_play` at a time for its `manos`, the biased sorteo grant + edge ledger (each `Reveal` keeps the score and odds: why that team), charges, stage), mano.py (ManoParty: what a Contest asks during a mano: legal powers, `usar_poder`, ranks, tantos, points, the mano's winner, señas;
  the undealt deck, cartas truchas' faces, face-up cards, peeks;
  reactions: a power waiting for another seat's answer (Escudo, Rebobinar, Pase entre socios, Pasala), which then is the only seat to act;
  card marks shown to their owner as `CardModel.effect`; cartas falsas and ocultas), setup.py (PartySetup, in GameConfig.party), modifiers/ (one class per modifier: jugador.py, equipo.py, mesa.py;
  a new module is imported in modifiers/__init__.py)

## Frontend

- `frontend/src/lib/party/`: Modo Fiesta in the UI: catalog.ts (names and texts es/en, scope, power;
  `Catalogue`: escoba's and chinchón's live in lib/<game>/party.ts and are passed to the markers, POWER_COLOURS, a card effect's colour), icons.ts (an icon per modifier and the marker shapes: circle jugador, shield equipo, hexagon mesa), powers.ts (the power picker: narrows the legal `usar_poder` moves one question at a time), inPlay.ts (truco's modifier in play in words: who has it, the manos left, what can be done with its power, why that team got it), events.ts (the party's events in words);
  components/party/: PartyMarker (shape = audience, icon = meaning, colour = power), PartyHud (the modifier in play with its owner, manos left, power button and its why behind a question mark, the deck, the picker and the reaction dialog;
  under the score, a one-line strip on a phone), PartyReveal (a modifier turned up, big for a moment;
  any game: the revealed list, a side's name, the game's catalogue), TablePartyStrip (escoba's and chinchón's: the deck beside the score, a tap lists what each does), CardSmoke (coloured smoke around a card a power touched), EffectCard (a hand card with its smoke and a carta falsa's face)
