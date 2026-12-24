import { describe, expect, it } from "vitest";
import type { BotState, GameAction } from "$lib/api/client";
import { Advisor, toGameAction } from "./advisor.ts";
import { build, Observation, observe } from "./bots/index.ts";
import { CHAMPION } from "./roster.ts";
import * as A from "./sim/actions.ts";
import { cardId } from "./sim/cards.ts";
import { Duel } from "./sim/duel.ts";
import { Partido } from "./sim/partido.ts";
import { Rng } from "./sim/rng.ts";

/** What `GET /api/games/{id}/sim` sends a player's seat, from a sim duel. */
function stateOf(start: Duel, d: Duel, seat: number, version: number): BotState {
  const legal: number[] = [];
  const n = d.legal(legal);
  return {
    seat,
    version,
    target: d.target,
    to_act: d.toAct,
    finished: false,
    mano: d.mano,
    score: [start.scores[0], start.scores[1]],
    hand: Array.from(start.dealt.slice(seat * 3, seat * 3 + 3)),
    moves: Array.from(d.log.slice(0, d.logLen), (x) => [x >> 6, x & 63]),
    points: [d.points[0], d.points[1]],
    said: [d.said[0], d.said[1]],
    legal: legal.slice(0, n).sort((a, b) => a - b),
    players: 2,
    seen: [],
    duel: [],
    falta: 0,
    flor: false,
    next: null,
  };
}

describe("assisted mode's advisor", () => {
  it("suggests, in the player's seat, exactly the champion's legal move", () => {
    const rng = new Rng(11);
    const advisor = new Advisor(CHAMPION, 3);
    // The same champion playing seat 0 itself, fed the same turns (its rival memory too).
    const champion = build(CHAMPION.spec);
    champion.reset?.();
    const rival = build({ family: "odds" });
    let version = 0;
    let asked = 0;
    const p = new Partido(30, 0);
    for (let mano = 0; mano < 12; mano++) {
      const d = p.deal(rng);
      const start = new Duel().copyFrom(d);
      while (!d.finished) {
        const seat = d.toAct;
        const obs = observe(d, seat, new Observation());
        let action: number;
        if (seat === 0) {
          const s = stateOf(start, d, 0, ++version);
          const hint = advisor.suggest(s);
          action = champion.act(obs, rng);
          expect(hint).toBe(action);
          expect(s.legal).toContain(hint);
          // Asked again (a re-render), the same answer.
          expect(advisor.suggest(s)).toBe(hint);
          asked++;
        } else {
          action = rival.act(obs, rng);
        }
        d.apply(action);
      }
      p.close();
      if (p.finished) break;
    }
    expect(asked).toBeGreaterThan(5);
  });

  it("suggests nothing out of turn or at a table with partners", () => {
    const d = new Partido(30, 0).deal(new Rng(1));
    const start = new Duel().copyFrom(d);
    const advisor = new Advisor(CHAMPION, 1);
    const other = 1 - d.toAct;
    expect(advisor.suggest(stateOf(start, d, other, 1))).toBeNull();
    expect(advisor.suggest({ ...stateOf(start, d, d.toAct, 2), players: 4 })).toBeNull();
  });

  it("turns a code into the table's move, if it is legal now", () => {
    const actions: GameAction[] = [
      {
        kind: "jugar",
        card: { number: 7, suit: "oro" },
        number: null,
        sena: null,
        power: null,
        target: null,
        suit: null,
      },
      {
        kind: "jugar",
        card: { number: 1, suit: "espada" },
        number: null,
        sena: null,
        power: null,
        target: null,
        suit: null,
      },
      {
        kind: "truco",
        card: null,
        number: null,
        sena: null,
        power: null,
        target: null,
        suit: null,
      },
      {
        kind: "me_voy_al_mazo",
        card: null,
        number: null,
        sena: null,
        power: null,
        target: null,
        suit: null,
      },
    ];
    expect(toGameAction(cardId(1, "espada"), actions)).toBe(actions[1]);
    expect(toGameAction(cardId(7, "oro"), actions)).toBe(actions[0]);
    expect(toGameAction(A.TRUCO, actions)).toBe(actions[2]);
    expect(toGameAction(A.MAZO, actions)).toBe(actions[3]);
    expect(toGameAction(cardId(7, "espada"), actions)).toBeNull();
    expect(toGameAction(A.QUIERO, actions)).toBeNull();
  });
});
