// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  answerOf,
  answersOf,
  backwards,
  bare,
  choose,
  countGame,
  CUPS,
  cupsAfter,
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
  settling,
  SPEEDS,
  stepsAfter,
  surprisesOf,
  widest,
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
import {
  ballsIn,
  PALETTE,
  draw,
  Row,
  SLIPPERY,
  surpriseOf,
  SURPRISES,
  surprisesIn,
  type SurpriseId,
} from "./party";

const options = (o: Partial<Options> = {}): Options => ({
  cups: 3,
  speed: "normal",
  length: "media",
  double: false,
  party: false,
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

/** Plays a round the way a table does: cups carried by the paths alone, the balls in some of them. */
function carryAll(round: Round, cups: number, onFrame: (at: Spot[]) => void = () => {}): number[] {
  const at: Spot[] = Array.from({ length: cups }, (_, i) => ({ x: placeX(i, cups), z: 0 }));
  const balls = [round.start, ...round.extras].map((p) => at[p]);
  for (const step of round.steps) {
    const { moment } = step;
    // Modo Fiesta: a cup goes or comes and the others make a new row, each kept as itself.
    if (moment?.kind === "leave" || moment?.kind === "join") {
      at.sort((a, b) => a.x - b.x);
      if (moment.kind === "join") at.splice(moment.place, 0, { x: 0, z: 0 });
      else expect(balls).not.toContain(at.splice(moment.place, 1)[0]);
      cups = at.length;
      at.forEach((c, i) => (c.x = placeX(i, cups)));
    }
    if (!step.swaps.length) continue;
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
  const xs = at.map((c) => c.x).sort((a, b) => a - b);
  return balls.map((ball) => xs.indexOf(ball.x));
}
const carry = (...args: Parameters<typeof carryAll>): number => carryAll(...args)[0];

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
    const after = choose(game, [0], 9);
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
    game = choose(game, [right], 2);
    expect([game.found, game.missed]).toEqual([1, 0]);
    for (let seed = 3; !isOver(game); seed++) {
      const before = rateAfter("normal", game.found);
      game = choose(game, [(answerOf(roundOf(game)) + 1) % 3], seed);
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
    const game = choose(newGame(options({ cups: 6, double: true }), 7), [0], 8);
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

describe("Modo Fiesta (B7)", () => {
  /** Whole games of Modo Fiesta, round after round, every answer right. */
  function* parties(rounds = 14, seeds = 3): Generator<Game> {
    for (const cups of CUPS)
      for (const double of cups >= 4 ? [false, true] : [false])
        for (let seed = 0; seed < seeds; seed++) {
          let game = newGame(options({ cups, double, party: true, speed: "relampago" }), seed);
          for (let i = 0; i < rounds; i++) {
            yield game;
            game = choose(game, answersOf(roundOf(game)), seed * 100 + i);
          }
        }
  }
  /** A round with just these surprises, whatever the deck. */
  const withOnly = (cups: number, seed: number, ...deck: SurpriseId[]): Round => {
    const round = [0, 1, 5, 10][deck.length];
    return roundOf({ ...newGame(options({ cups, party: true }), seed), round, deck });
  };
  const moments = (round: Round) => round.steps.flatMap((s) => s.moment ?? []);

  it("leaves the shuffle as it was without it", () => {
    for (const game of games(1)) {
      const round = roundOf(game);
      expect(round.extras).toEqual([]);
      expect(moments(round)).toEqual([]);
      expect(settling(game.options.cups, round)).toEqual([]);
    }
  });

  it("starts calm and brings more surprises as it goes on, never two alike (B7.1)", () => {
    expect([0, 1, 4, 5, 9, 10, 40].map(surprisesIn)).toEqual([0, 1, 1, 2, 2, 3, 3]);
    for (const game of parties()) {
      const drawn = surprisesOf(game);
      expect(drawn).toHaveLength(surprisesIn(game.round));
      expect(new Set(drawn).size).toBe(drawn.length);
      const shown = new Set(moments(roundOf(game)).map(surpriseOf));
      if (roundOf(game).extras.length) shown.add("bolitas");
      expect([...shown].sort()).toEqual([...drawn].sort());
    }
  });

  it("plays the whole deck before dealing it again (B7.1)", () => {
    let game = newGame(options({ cups: 5, party: true }), 4);
    const seen: SurpriseId[] = [];
    for (let i = 0; i < 6; i++) {
      seen.push(...surprisesOf(game));
      game = choose(game, [], i);
    }
    expect(seen.slice(0, 6).sort()).toEqual([...SURPRISES].sort());
    // Seven cups have no room for another one: that surprise isn't in their deck.
    expect(newGame(options({ cups: 7, party: true }), 1).deck).not.toContain("vaso");
    const none = { int: () => 0, shuffle: () => {} } as never;
    expect(draw(["patada", "bolitas", "cerveza"], 2, 3, none)).toEqual({
      drawn: ["patada", "cerveza"],
      deck: ["bolitas"],
    });
  });

  it("can always be won by watching: every ball is where its cup went (B7.2)", () => {
    for (const game of parties()) {
      const round = roundOf(game);
      expect(roundOf(game)).toEqual(round); // the same, surprises and all
      const { cups } = game.options;
      expect(carryAll(round, cups)).toEqual(answersOf(round));
      expect(cupsAfter(cups, round)).toBeGreaterThan(answersOf(round).length);
      expect(cupsAfter(cups, round)).toBeLessThanOrEqual(widest(game.options));
    }
  });

  it("keeps the promises about how a cup moves (B2.2, B2.4)", () => {
    for (const game of parties(14, 1)) {
      let before: Spot[] | null = null;
      const round = roundOf(game);
      let size = game.options.cups;
      for (const { swaps, moment } of round.steps) {
        size += moment?.kind === "join" ? 1 : moment?.kind === "leave" ? -1 : 0;
        for (const { a, b } of swaps) expect(a >= 0 && a < b && b < size).toBe(true);
      }
      // The closest two cups get and the most one moves in a frame: checked once a round, since
      // an `expect` for every pair of cups in every frame takes seconds.
      let closest = Infinity;
      let furthest = 0;
      carryAll(round, game.options.cups, (at) => {
        const sorted = at.map((c) => ({ ...c }));
        at.forEach((c, i) => {
          for (const d of at.slice(i + 1))
            closest = Math.min(closest, Math.hypot(c.x - d.x, c.z - d.z));
          // Between surprises only: they put the row in order again.
          if (before?.length === at.length && before.some((s, j) => j === i && s.z !== 0))
            furthest = Math.max(furthest, Math.hypot(c.x - before[i].x, c.z - before[i].z));
        });
        before = sorted;
      });
      expect(closest).toBeGreaterThan(CUP_WIDTH);
      expect(furthest).toBeLessThan(GAP / 2);
    }
  });

  it("hides more balls: two, or three from six cups on (B7.3)", () => {
    expect(CUPS.map(ballsIn)).toEqual([2, 2, 2, 3, 3]);
    for (const cups of CUPS)
      for (let seed = 0; seed < 10; seed++) {
        const { start, extras } = withOnly(cups, seed, "bolitas");
        expect(new Set([start, ...extras]).size).toBe(ballsIn(cups));
      }
  });

  it("counts every ball found, and a wrong cup as one miss (B7.3)", () => {
    const base = newGame(options({ cups: 6, party: true }), 2);
    const game: Game = { ...base, round: 1, deck: ["bolitas"] };
    const [a, b, c] = answersOf(roundOf(game));
    const wrong = [0, 1, 2, 3, 4, 5].find((p) => ![a, b, c].includes(p))!;
    expect(choose(game, [c, a, b])).toMatchObject({ found: 3, missed: 0, round: 2 });
    expect(choose(game, [a, wrong, b])).toMatchObject({ found: 2, missed: 1, at: a });
  });

  it("changes every cup's colour, so the colour can't be followed (B7.3)", () => {
    for (const cups of CUPS)
      for (let seed = 0; seed < 5; seed++) {
        const round = withOnly(cups, seed, "colores");
        const row = new Row(cups, [round.start]);
        let coats: number[] | null = null;
        let changes = 0;
        for (const { moment, swaps } of round.steps) {
          if (moment?.kind === "paint") {
            changes++;
            expect(new Set(moment.colours).size).toBe(cups);
            expect(moment.colours.every((c) => c >= 0 && c < PALETTE.length)).toBe(true);
            moment.colours.forEach((c, i) => expect(c).not.toBe(coats?.[i]));
            coats = [...moment.colours];
          }
          for (const { a, b } of swaps) [coats![a], coats![b]] = [coats![b], coats![a]];
          row.apply({ moment, swaps, rate: 1 });
        }
        expect(changes).toBe(3);
      }
  });

  it("goes faster after the beer (B7.3)", () => {
    const plain = withOnly(4, 3).steps;
    const wet = withOnly(4, 3, "cerveza").steps;
    const at = wet.findIndex((s) => s.moment);
    expect(at).toBeGreaterThan(0);
    wet
      .filter((s) => !s.moment)
      .forEach((s, i) => expect(s.rate).toBeCloseTo(plain[i].rate * (i < at ? 1 : SLIPPERY)));
  });

  it("kicks an empty cup away, and never leaves a shuffle of two (B7.3)", () => {
    for (const cups of CUPS)
      for (let seed = 0; seed < 10; seed++) {
        const round = withOnly(cups, seed, "patada");
        const kick = round.steps.findIndex((s) => s.moment);
        expect(round.steps[kick].moment).toMatchObject({ kind: "leave", kicked: true });
        expect(kick === round.steps.length - 1).toBe(cups === 3);
        expect(cupsAfter(cups, round)).toBe(cups - 1);
      }
  });

  it("lights the lamp again before the answer (B7.3)", () => {
    for (const cups of CUPS) {
      const round = withOnly(cups, 1, "apagon");
      expect(moments(round)).toEqual([
        { kind: "dark", on: true },
        { kind: "dark", on: false },
      ]);
      expect(round.steps.at(-1)!.moment).toEqual({ kind: "dark", on: false });
    }
  });

  it("puts the row back for the next round, the ball in the same cup (B7.4)", () => {
    for (const game of parties(8)) {
      const round = roundOf(game);
      const { cups } = game.options;
      const steps = settling(cups, round);
      const size = cupsAfter(cups, round);
      expect(cupsAfter(size, { ...round, steps })).toBe(cups);
      const after = choose(game, []);
      const back = carry({ start: answerOf(round), extras: [], steps }, size);
      expect(after.at).toBe(back);
      expect(roundOf(after).start).toBe(back);
    }
  });

  it("rewinds a round with its cups that came and went (B7.4)", () => {
    for (const game of parties(8)) {
      const round = roundOf(game);
      const { cups } = game.options;
      const size = cupsAfter(cups, round);
      const back = backwards(round, 3.5);
      expect(carryAll(back, size)).toEqual([round.start, ...round.extras]);
      expect(cupsAfter(size, back)).toBe(cups);
      expect(answersOf(bare(round))).toEqual(answersOf(round));
    }
  });

  it("keeps its own record, and reads games saved before it (B7.5)", () => {
    expect(recordKey(options({ party: true }))).toBe("3-normal-media-fiesta");
    const game = choose(newGame(options({ party: true }), 7), [0], 8);
    expect(parseGame(JSON.parse(JSON.stringify(game)))).toEqual(game);
    expect(parseGame({ ...game, deck: ["tormenta"] })).toBeNull();
    expect(parseGame({ ...game, round: -1 })).toBeNull();
    const { cups, speed, length, double } = options();
    const old = { options: { cups, speed, length, double }, seed: 1, at: 0, found: 2, missed: 1 };
    expect(parseGame(old)).toEqual({
      ...old,
      options: options(),
      round: 0,
      deck: [],
      run: 0,
      bestRun: 0,
    });
  });
});
