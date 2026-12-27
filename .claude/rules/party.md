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

Its rules and its catalogue are in `docs/party-mode.md`; the code cites its sections (§).
It is behind the `party` flag: a game's setup only has it when the flag is on.

- `backend/app/party/core.py` is the core that every game with sides shares: the draft, the sorteo, the reveals. Truco's run is `app/truco/party/`, escoba's and chinchón's are their `party.py`, and bolita's lives in the browser only (`lib/bolita/party.ts`).
- **A game without it is untouched:** the engine calls the party only where a modifier can change something, and skips every call when it is None. The party has its own `random.Random(seed)`, so the deals stay the same.
- Strategy code reads cards through `Contest.seen_hand`, `seen_tanto`, `rank_of` and `real_card`, so a bot is fooled by a carta trucha like a person.
- A reaction (Rebobinar, Pase entre socios, Pasala) makes the seat that answers the only one to act.

## A new modifier of truco

1. A class in `app/truco/party/modifiers/`, with `@register` and the hooks it needs (`base.py`).
2. If it is a power, its rule in `app/bots/party.py`: bots never use a power without one.
3. Its texts and icon in `frontend/src/lib/party/` (`catalog.ts`, `icons.ts`).
4. Its rule test in `tests/truco/test_party.py`. `test_party_every_modifier.py` plays it by itself.
5. `make party-views`, so that `PartyTables.test.ts` draws it.
