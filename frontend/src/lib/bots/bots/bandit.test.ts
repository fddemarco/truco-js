// @vitest-environment node
import { describe, expect, it } from "vitest";
import { resolve } from "../lab/catalog.ts";
import { cardId as c } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Match } from "../sim/match.ts";
import { Rng } from "../sim/rng.ts";
import { BANDIT_DEFAULTS, BanditBot, Beliefs, standingChance } from "./bandit.ts";
import { build, Observation, observe, PRESETS, type Bot, type BotSpec } from "./index.ts";

const half = () => Float64Array.from([0.5, 0.5]);
const arms = (...specs: BotSpec[]) => JSON.stringify(specs);
const PASSIVE: BotSpec = { family: "passive", name: "passive" };
const MANIAC: BotSpec = { family: "maniac", name: "maniac" };

/** Plays `matches` between them; `after` runs at the end of each hand. */
function play(me: Bot, rival: Bot, matches: number, after: (handId: number) => void): void {
  const rng = new Rng(4);
  const obs = new Observation();
  for (let g = 0; g < matches; g++) {
    me.reset?.();
    rival.reset?.();
    const p = new Match(30, g & 1);
    while (!p.finished) {
      const d = p.deal(rng);
      while (!d.finished) {
        const seat = d.toAct;
        d.apply((seat === 0 ? me : rival).act(observe(d, seat, obs), rng));
      }
      after(p.hands);
      p.close();
    }
  }
}

describe("standingChance", () => {
  it("is even at a level score, the same seen from both seats, and sure at the target", () => {
    expect(standingChance(12, 12, 30)).toBe(0.5);
    expect(standingChance(20, 9, 30) + standingChance(9, 20, 30)).toBeCloseTo(1);
    expect(standingChance(30, 29, 30)).toBe(1);
    expect(standingChance(3, 30, 30)).toBe(0);
  });

  it("makes a point worth more near the end", () => {
    const early = standingChance(1, 0, 30) - 0.5;
    const late = standingChance(28, 27, 30) - 0.5;
    expect(late).toBeGreaterThan(2 * early);
  });
});

describe("beliefs", () => {
  const taught = (rule: "thompson" | "exp3" | "fixed") => {
    const b = new Beliefs(half(), { ...BANDIT_DEFAULTS, rule });
    const rng = new Rng(1);
    for (let k = 0; k < 12; k++) {
      b.learn(2, Uint8Array.from([1, 0]));
      b.learn(-2, Uint8Array.from([0, 1]));
    }
    let first = 0;
    for (let k = 0; k < 1000; k++) if (b.choose(rng) === 0) first++;
    return { b, first };
  };

  it("play the arm that brings more, and forget it at the next match", () => {
    for (const rule of ["thompson", "exp3"] as const) {
      const { b, first } = taught(rule);
      expect(first).toBeGreaterThan(950);
      b.reset();
      expect([...b.weights]).toEqual([0.5, 0.5]);
      expect([...b.sum]).toEqual([0, 0]);
    }
  });

  it("stay at the prior when fixed", () => {
    expect(taught("fixed").first).toBeGreaterThan(450);
    expect(taught("fixed").first).toBeLessThan(550);
  });

  it("start ahead with a bigger prior", () => {
    const b = new Beliefs(Float64Array.from([0.8, 0.2]), BANDIT_DEFAULTS);
    expect(b.sum[0] / b.count[0] - b.sum[1] / b.count[1]).toBeCloseTo(Math.log(4));
  });
});

describe("bandit", () => {
  it("lets one arm play a whole hand", () => {
    const bot = new BanditBot({ arms: arms(PASSIVE, MANIAC), rule: "fixed" });
    const seen = new Set<number>();
    play(bot, build(PRESETS[0]), 5, () => {
      seen.add(bot.playing);
      // The arm that played made every move of the hand.
      expect(bot.agrees[bot.playing]).toBe(1);
    });
    expect(seen.size).toBe(2);
  });

  it("gives the result to every arm that would have played the same", () => {
    const bot = new BanditBot({ arms: arms(PASSIVE, PASSIVE, MANIAC) });
    let most = 0;
    play(bot, build(PRESETS[0]), 5, () => {
      const { count, sum } = bot.beliefs;
      expect(count[0]).toBe(count[1]);
      expect(sum[0]).toBe(sum[1]);
      most = Math.max(most, count[0]);
    });
    expect(most).toBeGreaterThan(BANDIT_DEFAULTS.strength);
  });

  it("learns nothing from a hand that went by without it", () => {
    const bot = new BanditBot({ arms: arms(PASSIVE) });
    const cards = [
      c(4, "coin"),
      c(5, "coin"),
      c(6, "cup"),
      c(1, "sword"),
      c(1, "club"),
      c(3, "coin"),
    ];
    const turn = (handId: number, theirs: number) =>
      bot.act(
        observe(new Duel().deal(cards, handId, 0, theirs, 30), 0, new Observation()),
        new Rng(1),
      );
    turn(0, 0);
    turn(0, 3); // seat 0 leads again: seat 1's hand ended before it moved
    expect(bot.beliefs.count[0]).toBe(BANDIT_DEFAULTS.strength);
  });

  it("moves to the arm the rival has no answer to", () => {
    // odds2-pool-1 refuses nearly every falta envido, so falta lover beats it; caller pays them.
    const late = (rival: string) => {
      const bot = new BanditBot(resolve("weathervane-2").params);
      const faltaLover = bot.names.indexOf("falta-lover");
      let hands = 0;
      let played = 0;
      play(bot, build(resolve(rival)), 150, (handId) => {
        if (handId < 6) return;
        hands++;
        if (bot.playing === faltaLover) played++;
      });
      return played / hands;
    };
    expect(late("odds2-pool-1")).toBeGreaterThan(late("caller") + 0.15);
  });

  it("asks for a weight above 0 for each arm", () => {
    expect(() => new BanditBot({ arms: arms(PASSIVE, MANIAC), prior: "1" })).toThrow(/prior/);
    expect(() => new BanditBot({ arms: arms(PASSIVE, MANIAC), prior: "1,0" })).toThrow(/prior/);
  });
});
