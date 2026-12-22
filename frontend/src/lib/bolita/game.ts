/**
 * ¿Dónde está la bolita?: its rules (docs/reglamento-bolita.md, cited as (B2.1)), with no UI.
 *
 * A game is plain data: the options, the round's seed and the counts. A round (where the ball
 * starts and every swap of the shuffle) comes whole from the seed before anything moves, and
 * the answer is the swaps followed one by one, so the table can only show it, never change it.
 */
import { mix, Rng } from "@juegos/lab/rng";

export const CUPS = [3, 4, 5, 6, 7] as const;
export const SPEEDS = ["tranquila", "normal", "rapida", "relampago"] as const;
export const LENGTHS = ["corta", "media", "larga"] as const;
export type SpeedId = (typeof SPEEDS)[number];
export type LengthId = (typeof LENGTHS)[number];

export interface Options {
  cups: number;
  speed: SpeedId;
  length: LengthId;
  /** Two pairs swap at once (four cups or more). */
  double: boolean;
}

export const DEFAULTS: Options = { cups: 3, speed: "normal", length: "media", double: false };

/** Two cups trade places: `a` < `b`, and the one leaving `a` passes in front or behind. */
export interface Swap {
  a: number;
  b: number;
  front: boolean;
}

/** One movement of the shuffle: a swap, or two at once, at `rate` swaps a second. */
export interface Step {
  swaps: Swap[];
  rate: number;
}

export interface Round {
  start: number;
  steps: Step[];
}

export interface Game {
  options: Options;
  seed: number;
  /** The place of the ball's cup; null before the first round, when it is still outside. */
  at: number | null;
  found: number;
  missed: number;
}

/** The third miss ends the game (B4.3). */
export const MISSES = 3;
/** Cups that trade places are at most this far apart (B2.2). */
export const FARTHEST = 3;

// --- the speed (B3) -----------------------------------------------------------------------

/** Each speed's start and top, in swaps a second. */
export const RATES: Record<SpeedId, readonly [start: number, top: number]> = {
  tranquila: [1, 2],
  normal: [1.2, 3],
  rapida: [1.6, 4],
  relampago: [2.2, 4.8],
};
/** The balls found when the speed is halfway up, and how gently it bends there. */
const HALFWAY = 6;
const BEND = 1.5;

const logistic = (x: number) => 1 / (1 + Math.exp(-x));

/** An S from 0 at x = 0 up to 1: slow, faster and faster, then flat. */
export function sigmoid(x: number, halfway: number, bend: number): number {
  const zero = logistic(-halfway / bend);
  return Math.max(0, (logistic((x - halfway) / bend) - zero) / (1 - zero));
}

/** How far up its curve a game is after `found` balls, from 0 to 1 (B3.2). */
export const progress = (found: number): number => sigmoid(found, HALFWAY, BEND);

/** A round's speed after `found` balls, in swaps a second (B3.2). */
export function rateAfter(speed: SpeedId, found: number): number {
  const [start, top] = RATES[speed];
  return start + (top - start) * progress(found);
}

/** Step `i` of `count` inside a round: it builds up from 60% to the round's speed (B3.3). */
export function rateWithin(rate: number, i: number, count: number): number {
  return rate * (0.6 + 0.4 * sigmoid(i, count * 0.35, count * 0.1));
}

// --- the shuffle (B2) ---------------------------------------------------------------------

const STEPS: Record<LengthId, number> = { corta: 4, media: 6, larga: 9 };

/** How many movements a shuffle has: more as the game goes on (B4.2). */
export const stepsAfter = (length: LengthId, found: number): number =>
  STEPS[length] + Math.round(STEPS[length] * progress(found));

type Pair = readonly [number, number];

function pairs(cups: number): Pair[] {
  const out: Pair[] = [];
  for (let a = 0; a < cups; a++)
    for (let b = a + 1; b < Math.min(cups, a + FARTHEST + 1); b++) out.push([a, b]);
  return out;
}

/** The round, whole, from the game's seed (B2.1). */
export function roundOf({ options, seed, at, found }: Game): Round {
  const { cups, speed, length } = options;
  const rng = new Rng(mix(seed, cups, found));
  const start = at ?? rng.int(cups);
  const count = stepsAfter(length, found);
  const rate = rateAfter(speed, found);
  const all = pairs(cups);
  const steps: Step[] = [];
  let last: Pair[] = [];
  while (steps.length < count) {
    // Never the pair that just moved: that would undo it (B2.2).
    const fresh = all.filter(([a, b]) => !last.some((l) => l[0] === a && l[1] === b));
    // Two at once: one pair lies wholly on one side of the other, so their paths never meet
    // (B2.3). When the last step leaves no such two, one pair moves alone.
    const doubles = options.double
      ? fresh.flatMap((one) => fresh.filter((two) => two[0] > one[1]).map((two) => [one, two]))
      : [];
    last = doubles.length ? doubles[rng.int(doubles.length)] : [fresh[rng.int(fresh.length)]];
    steps.push({
      swaps: last.map(([a, b]) => ({ a, b, front: rng.int(2) === 0 })),
      rate: rateWithin(rate, steps.length, count),
    });
  }
  return { start, steps };
}

export const canDouble = (options: Pick<Options, "cups">): boolean => options.cups >= 4;

/** Where the cup at `place` is after one swap. */
const follow = (place: number, { a, b }: Swap) => (place === a ? b : place === b ? a : place);

/** Where the ball ends: the only place the answer comes from (B2.1). */
export const answerOf = ({ start, steps }: Round): number =>
  steps.flatMap((s) => s.swaps).reduce(follow, start);

/** The same shuffle from its end to its start, for the glass replay (B5.1). */
export function backwards({ start, steps }: Round, rate: number): Round {
  return {
    start: answerOf({ start, steps }),
    // The cup now at `a` is the one that passed on the other side.
    steps: steps.toReversed().map((s) => ({
      swaps: s.swaps.map((w) => ({ ...w, front: !w.front })),
      rate,
    })),
  };
}

// --- the game (B4) ------------------------------------------------------------------------

export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0];

/** The options a game can be played with: two at once needs four cups. */
export const allowed = (o: Options): Options => ({ ...o, double: o.double && canDouble(o) });

export const newGame = (options: Options, seed = randomSeed()): Game => ({
  options: allowed(options),
  seed,
  at: null,
  found: 0,
  missed: 0,
});

export const isOver = (game: Game): boolean => game.missed >= MISSES;

/** The player says where the ball is: the game after it, ready for another round. */
export function choose(game: Game, place: number, seed = randomSeed()): Game {
  const at = answerOf(roundOf(game));
  const right = place === at;
  return {
    ...game,
    seed,
    at,
    found: game.found + (right ? 1 : 0),
    missed: game.missed + (right ? 0 : 1),
  };
}

// --- what is kept (B6) --------------------------------------------------------------------

/** The best count of each set of options. */
export type Records = Partial<Record<string, number>>;

export const recordKey = ({ cups, speed, length, double }: Options): string =>
  [cups, speed, length, ...(double ? ["dos"] : [])].join("-");

export function countGame(records: Records, game: Game): { records: Records; isBest: boolean } {
  const key = recordKey(game.options);
  if (game.found <= (records[key] ?? 0)) return { records, isBest: false };
  return { records: { ...records, [key]: game.found }, isBest: true };
}

const isObject = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === "object" && raw !== null && !Array.isArray(raw);
const isCount = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

export function parseOptions(raw: unknown): Options | null {
  if (!isObject(raw)) return null;
  const { cups, speed, length, double } = raw as Partial<Options>;
  if (!CUPS.some((n) => n === cups)) return null;
  if (!SPEEDS.some((s) => s === speed) || !LENGTHS.some((s) => s === length)) return null;
  return allowed({ cups, speed, length, double: double === true } as Options);
}

export function parseGame(raw: unknown): Game | null {
  if (!isObject(raw)) return null;
  const options = parseOptions(raw.options);
  const { seed, at, found, missed } = raw;
  if (!options || !isCount(seed) || !isCount(found) || !isCount(missed)) return null;
  if (at !== null && !(isCount(at) && at < options.cups)) return null;
  const game = { options, seed, at, found, missed };
  return isOver(game) ? null : game;
}

export function parseRecords(raw: unknown): Records | null {
  if (!isObject(raw)) return null;
  return Object.fromEntries(Object.entries(raw).filter(([, n]) => isCount(n))) as Records;
}
