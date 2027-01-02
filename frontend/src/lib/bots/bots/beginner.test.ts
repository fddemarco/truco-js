// @vitest-environment node
import { describe, expect, it } from "vitest";
import { LEVELS } from "../levels.ts";
import { CHAMPION } from "../roster.ts";
import * as A from "../sim/actions.ts";
import { RANK, cardId as c } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Match } from "../sim/match.ts";
import { Rng } from "../sim/rng.ts";
import { register, type BotSpec, type Params } from "./bot.ts";
import { forget, read, Sparse, INPUTS, MOVES, SLOTS, type Forgets } from "./deep.ts";
import { build, Observation, observe } from "./index.ts";
import { REACH } from "./mistakes.ts";

const beginner = (base: BotSpec, params: Params): BotSpec => ({
  family: "beginner",
  params: { base: JSON.stringify(base), ...params },
});

/** What the bot under a beginner sees: its cards, its tally. It plays the first legal move. */
const seen: { cards: number[]; tally: number; handId: number }[] = [];
register("spy", () => ({
  name: "spy",
  act(obs) {
    const cards: number[] = [];
    obs.myCards(cards);
    seen.push({ cards, tally: obs.myTally(), handId: obs.d.scores[0] * 100 + obs.d.scores[1] });
    return obs.legal[0];
  },
}));

/** Plays matches against the scorekeeper; `on` sees each of the bot's turns. */
function play(spec: BotSpec, matches: number, on: (d: Duel, action: number) => void = () => {}) {
  const [me, rival] = [build(spec), build({ family: "scorekeeper" })];
  const rng = new Rng(3);
  const obs = new Observation();
  for (let g = 0; g < matches; g++) {
    const p = new Match(30, g & 1);
    me.reset?.();
    while (!p.finished) {
      const d = p.deal(rng);
      while (!d.finished) {
        const seat = d.toAct;
        const a = (seat === 0 ? me : rival).act(observe(d, seat, obs), rng);
        expect(obs.isLegal(a)).toBe(true);
        if (seat === 0) on(d, a);
        d.apply(a);
      }
      p.close();
    }
  }
}

describe("a beginner", () => {
  it.each(Object.keys(LEVELS))("plays whole matches with legal moves (level %s)", (level) => {
    let turns = 0;
    play(beginner(CHAMPION.spec, LEVELS[level]), 5, () => turns++);
    expect(turns).toBeGreaterThan(100);
  });

  it("takes its cards for others near them, the same ones all the hand", () => {
    seen.length = 0;
    let wrong = 0;
    const believed = new Map<number, number>();
    let handId = -1;
    play(beginner({ family: "spy" }, { misjudge: 1 }), 5, (d) => {
      const { cards, handId: now } = seen.at(-1)!;
      if (now !== handId) believed.clear();
      handId = now;
      const real = [...d.hand.subarray(0, 3)].filter((x) => x >= 0);
      expect(cards).toHaveLength(real.length);
      for (const [i, card] of real.entries()) {
        expect(Math.abs(RANK[cards[i]] - RANK[card])).toBeLessThanOrEqual(REACH);
        if (cards[i] !== card) {
          wrong++;
          expect(believed.get(card) ?? cards[i]).toBe(cards[i]);
          believed.set(card, cards[i]);
        }
      }
      expect(new Set(cards).size).toBe(cards.length);
    });
    expect(wrong).toBeGreaterThan(100);
  });

  it("counts its envido a few steps off, and never as a tally that doesn't exist", () => {
    seen.length = 0;
    const off = new Set<number>();
    play(beginner({ family: "spy" }, { miscount: 3 }), 10, (d) => {
      const { tally } = seen.at(-1)!;
      expect(tally <= 7 || (tally >= 20 && tally <= 33)).toBe(true);
      if (tally >= 24 && tally <= 29) off.add(tally - d.tallyOf(0));
    });
    expect(Math.max(...off)).toBeLessThanOrEqual(3);
    expect(off.size).toBeGreaterThan(3);
  });

  it("is its bot, move by move, with no mistakes to make", () => {
    const [plain, same] = [build(CHAMPION.spec), build(beginner(CHAMPION.spec, { misjudge: 0 }))];
    play(CHAMPION.spec, 2, (d) => {
      const obs = observe(d, 0, new Observation());
      expect(same.act(obs, new Rng(1))).toBe(plain.act(obs, new Rng(1)));
    });
  });

  it("only forgets with a net, and only what a net reads", () => {
    expect(() => build(beginner({ family: "mirror" }, { forget: "said" }))).toThrow("can't forget");
    expect(() => build(beginner(CHAMPION.spec, { forget: "the rules" }))).toThrow("can't forget");
  });
});

describe("what a net forgets", () => {
  /** What the net reads of `d`, without `what`. */
  function inputs(d: Duel, what: Forgets[]): number[] {
    const x = new Sparse(INPUTS);
    const obs = observe(d, 0, new Observation());
    read(obs, x, new Uint8Array(MOVES), new Int8Array(SLOTS));
    forget(x, d, what);
    return Array.from({ length: x.n }, (_, k) => x.at[k] * 1000 + x.value[k]);
  }
  const mine = [c(3, "coin"), c(4, "cup"), c(5, "club")];
  const played = (score: number, ...moves: number[]) => {
    const d = new Duel().deal([...mine, c(6, "coin"), c(12, "cup"), c(7, "club")], 0, 10, score);
    for (const move of moves) d.apply(move);
    return d;
  };

  it("is the score", () => {
    const [a, b] = [played(5), played(28)];
    expect(inputs(a, [])).not.toEqual(inputs(b, []));
    expect(inputs(a, ["score"])).toEqual(inputs(b, ["score"]));
  });

  it("is what was sung and said in the hand", () => {
    const truco = played(10, A.TRUCO, A.QUIERO);
    const envido = played(10, A.ENVIDO, A.QUIERO);
    for (const d of [truco, envido])
      expect(inputs(d, ["said"]).length).toBeLessThan(inputs(d, []).length);
  });

  it("is the cards of the rounds closed, not the ones on the table", () => {
    const d = played(10, mine[0], c(6, "coin"));
    expect(inputs(d, ["played"])).toHaveLength(inputs(d, []).length - 2);
    const table = played(10, mine[0], c(6, "coin"), mine[1], c(12, "cup"));
    expect(inputs(table, ["played"])).toHaveLength(inputs(table, []).length - 4);
  });
});
