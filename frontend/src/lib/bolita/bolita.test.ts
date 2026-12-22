import { describe, expect, it } from "vitest";
import {
  answerOf,
  backwards,
  choose,
  countGame,
  CUPS,
  FARTHEST,
  isOver,
  LENGTHS,
  newGame,
  parseGame,
  parseOptions,
  parseRecords,
  progress,
  RATES,
  rateAfter,
  recordKey,
  roundOf,
  SPEEDS,
  stepsAfter,
  type Game,
  type Options,
  type Round,
} from "./game";
import {
  CUP_WIDTH,
  DEEPEST,
  GAP,
  MAX_FRAME_S,
  placeX,
  stepSeconds,
  swapAt,
  type Spot,
} from "./motion";

const options = (o: Partial<Options> = {}): Options => ({
  cups: 3,
  speed: "normal",
  length: "media",
  double: false,
  ...o,
});

/** Games of every kind, early and late, a few seeds each. */
function* games(seeds = 6): Generator<Game> {
  for (const cups of CUPS)
    for (const speed of SPEEDS)
      for (const double of cups >= 4 ? [false, true] : [false])
        for (const found of [0, 6, 30])
          for (let seed = 0; seed < seeds; seed++)
            yield { ...newGame(options({ cups, speed, double }), seed), found };
}

/** Plays a round the way a table does: cups carried by the paths alone, the ball in one of them. */
function carry(round: Round, cups: number, onFrame: (at: Spot[]) => void = () => {}): number {
  const at: Spot[] = Array.from({ length: cups }, (_, i) => ({ x: placeX(i, cups), z: 0 }));
  const ball = at[round.start];
  for (const step of round.steps) {
    const seconds = stepSeconds(step);
    const moving = step.swaps.map((s) => ({
      s,
      cups: [s.a, s.b].map((p) => at.find((c) => c.x === placeX(p, cups))!),
    }));
    for (let time = 0; time < seconds + MAX_FRAME_S; time += MAX_FRAME_S) {
      for (const { s, cups: pair } of moving)
        swapAt(s, Math.min(1, time / seconds), cups).forEach((p, i) => Object.assign(pair[i], p));
      onFrame(at);
    }
    for (const cup of at) {
      cup.x = placeX(Math.round(cup.x / GAP + (cups - 1) / 2), cups);
      cup.z = 0;
    }
  }
  return at
    .map((c) => c.x)
    .sort((a, b) => a - b)
    .indexOf(ball.x);
}

describe("the shuffle (B2)", () => {
  it("is the same whole round every time it is asked for (B2.1)", () => {
    for (const game of games(2)) expect(roundOf(game)).toEqual(roundOf(game));
  });

  it("leaves the ball where following its cup says (B2.1)", () => {
    for (const game of games()) {
      const round = roundOf(game);
      expect(carry(round, game.options.cups)).toBe(answerOf(round));
    }
  });

  it("swaps cups three places apart at most, and never undoes a swap (B2.2)", () => {
    for (const game of games()) {
      let last: string[] = [];
      for (const { swaps } of roundOf(game).steps) {
        for (const { a, b } of swaps) {
          expect(b - a).toBeGreaterThan(0);
          expect(b - a).toBeLessThanOrEqual(FARTHEST);
          expect(a >= 0 && b < game.options.cups).toBe(true);
          expect(last).not.toContain(`${a}-${b}`);
        }
        last = swaps.map(({ a, b }) => `${a}-${b}`);
      }
    }
  });

  it("moves two pairs at once only when asked, side by side (B2.3)", () => {
    for (const game of games(2)) {
      const { steps } = roundOf(game);
      const two = steps.filter((s) => s.swaps.length === 2);
      // The first step always has room; later ones when the last pairs leave it.
      if (!game.options.double) expect(two).toHaveLength(0);
      else expect(two.length).toBeGreaterThanOrEqual(steps.length / 2);
      for (const { swaps } of two) expect(swaps[0].b).toBeLessThan(swaps[1].a);
    }
    expect(newGame(options({ double: true })).options.double).toBe(false); // three cups
  });

  it("never moves a cup half a place in a frame, or through another cup (B2.4)", () => {
    for (const game of games(3)) {
      let before: Spot[] | null = null;
      let fastest = 0;
      let closest = Infinity;
      let deepest = 0;
      carry(roundOf(game), game.options.cups, (at) => {
        at.forEach((c, i) => {
          if (before) fastest = Math.max(fastest, Math.hypot(c.x - before[i].x, c.z - before[i].z));
          deepest = Math.max(deepest, Math.abs(c.z));
          for (const d of at.slice(i + 1))
            closest = Math.min(closest, Math.hypot(c.x - d.x, c.z - d.z));
        });
        before = at.map((c) => ({ ...c }));
      });
      expect(fastest).toBeLessThan(GAP / 2);
      expect(closest).toBeGreaterThan(CUP_WIDTH);
      expect(deepest + CUP_WIDTH / 2).toBeLessThanOrEqual(DEEPEST + 1e-9);
    }
  });

  it("starts where the last round ended (B1.3), anywhere at first", () => {
    const starts = new Set(
      Array.from({ length: 60 }, (_, s) => roundOf(newGame(options(), s)).start),
    );
    expect([...starts].sort()).toEqual([0, 1, 2]);
    const game = newGame(options(), 5);
    const after = choose(game, 0, 9);
    expect(roundOf(after).start).toBe(answerOf(roundOf(game)));
  });

  it("goes back to its start in the replay (B5.1)", () => {
    for (const game of games(2)) {
      const round = roundOf(game);
      const back = backwards(round, 4);
      expect(back.start).toBe(answerOf(round));
      expect(carry(back, game.options.cups)).toBe(round.start);
    }
  });
});

describe("the speed (B3)", () => {
  it("climbs in an S: slowly, faster and faster, then flat (B3.2)", () => {
    for (const speed of SPEEDS) {
      const [start, top] = RATES[speed];
      const at = Array.from({ length: 25 }, (_, found) => rateAfter(speed, found));
      const steps = at.slice(1).map((r, i) => r - at[i]);
      expect(at[0]).toBeCloseTo(start);
      expect(steps.every((s) => s > 0)).toBe(true);
      const steepest = steps.indexOf(Math.max(...steps));
      expect(steepest).toBeGreaterThanOrEqual(4);
      expect(steepest).toBeLessThanOrEqual(7);
      for (let i = 1; i <= steepest; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
      for (let i = steepest + 2; i < steps.length; i++) expect(steps[i]).toBeLessThan(steps[i - 1]);
      expect(at[24]).toBeCloseTo(top, 2);
    }
    expect(progress(0)).toBe(0);
  });

  it("builds up inside a round too, to the round's speed (B3.3)", () => {
    for (const game of games(1)) {
      const rates = roundOf(game).steps.map((s) => s.rate);
      const rate = rateAfter(game.options.speed, game.found);
      expect(rates[0]).toBeCloseTo(rate * 0.6);
      for (let i = 1; i < rates.length; i++) expect(rates[i]).toBeGreaterThan(rates[i - 1]);
      expect(rates.at(-1)!).toBeGreaterThan(rate * 0.95);
      expect(rates.at(-1)!).toBeLessThanOrEqual(rate);
    }
  });

  it("gives far cups more time, and every speed is a different one (B3.4)", () => {
    const step = (b: number) => ({ swaps: [{ a: 0, b, front: true }], rate: 4.8 });
    expect(stepSeconds(step(1))).toBeCloseTo(1 / 4.8, 2);
    expect(stepSeconds(step(3))).toBeGreaterThan(2 * stepSeconds(step(1)));
    const tops = SPEEDS.map((s) => RATES[s][1]);
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
  });
});

describe("the game (B4)", () => {
  it("counts what is found and ends at the third miss", () => {
    let game = newGame(options(), 1);
    const right = answerOf(roundOf(game));
    game = choose(game, right, 2);
    expect([game.found, game.missed]).toEqual([1, 0]);
    for (let seed = 3; !isOver(game); seed++) {
      const before = rateAfter("normal", game.found);
      game = choose(game, (answerOf(roundOf(game)) + 1) % 3, seed);
      expect(rateAfter("normal", game.found)).toBe(before); // a miss changes no speed
    }
    expect([game.found, game.missed]).toEqual([1, 3]);
  });

  it("makes the shuffle longer as it goes on, up to twice as long (B4.2)", () => {
    for (const length of LENGTHS) {
      expect(stepsAfter(length, 40)).toBe(2 * stepsAfter(length, 0));
      expect(roundOf({ ...newGame(options({ length }), 1), found: 40 }).steps).toHaveLength(
        stepsAfter(length, 40),
      );
    }
  });
});

describe("what is kept (B6)", () => {
  it("keeps a record for each set of options", () => {
    const game = { ...newGame(options({ cups: 5, double: true }), 1), found: 4 };
    const first = countGame({}, game);
    expect(first).toEqual({ records: { [recordKey(game.options)]: 4 }, isBest: true });
    expect(countGame(first.records, game).isBest).toBe(false);
    expect(recordKey(game.options)).not.toBe(recordKey(options({ cups: 5 })));
  });

  it("reads back what it saved, and nothing broken", () => {
    const game = choose(newGame(options({ cups: 6, double: true }), 7), 0, 8);
    expect(parseGame(JSON.parse(JSON.stringify(game)))).toEqual(game);
    for (const bad of [
      null,
      [],
      { ...game, at: 6 },
      { ...game, seed: -1 },
      { ...game, missed: 3 },
      { ...game, options: { ...game.options, cups: 9 } },
      { ...game, options: { ...game.options, speed: "warp" } },
    ])
      expect(parseGame(bad)).toBeNull();
    expect(parseOptions({ ...options(), double: true })?.double).toBe(false);
    expect(parseRecords({ a: 3, b: "x" })).toEqual({ a: 3 });
    expect(parseRecords(4)).toBeNull();
  });
});
