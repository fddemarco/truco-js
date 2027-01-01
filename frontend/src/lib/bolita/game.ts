/**
 * ¿Dónde está la bolita?: its rules (docs/reglamento-bolita.md, cited as (B2.1)), with no UI.
 *
 * A game is plain data: the options, the round's seed and the counts. A round (where the ball
 * starts and every swap of the shuffle) comes whole from the seed before anything moves, and
 * the answer is the swaps followed one by one, so the table can only show it, never change it.
 */
import { mix, Rng } from "@juegos/lab/rng";
import {
  ballsIn,
  draw,
  followed,
  MOST_CUPS,
  movedBy,
  Row,
  scheduled,
  shuffled,
  sizeAfter,
  SLIPPERY,
  SURPRISES,
  surprisesIn,
  undone,
  type Moment,
  type SurpriseId,
} from "./party";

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
  /** Modo Fiesta: things happen in the middle of the shuffle (B7). */
  party: boolean;
}

export const DEFAULTS: Options = {
  cups: 3,
  speed: "normal",
  length: "media",
  double: false,
  party: false,
};

/** Two cups trade places: `a` < `b`, and the one leaving `a` passes in front or behind. */
export interface Swap {
  a: number;
  b: number;
  front: boolean;
}

/**
 * One movement of the shuffle: a swap, or two at once, at `rate` swaps a second. In Modo Fiesta
 * also a surprise, which comes alone, between two swaps.
 */
export interface Step {
  swaps: Swap[];
  rate: number;
  moment?: Moment;
}

export interface Round {
  start: number;
  /** Where the other balls start, with more than one (B7.3). */
  extras: number[];
  steps: Step[];
}

export interface Game {
  options: Options;
  seed: number;
  /** The place of the ball's cup; null before the first round, when it is still outside. */
  at: number | null;
  found: number;
  missed: number;
  /** The balls found in a row: since the last miss, and the most of the game. */
  run: number;
  bestRun: number;
  /** The rounds played. */
  round: number;
  /** The surprises still to come, the next one first; empty without Modo Fiesta (B7.1). */
  deck: SurpriseId[];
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
export function roundOf(game: Game): Round {
  const { options, seed, at, found } = game;
  const { cups, speed, length } = options;
  const rng = new Rng(mix(seed, cups, found));
  const start = at ?? rng.int(cups);
  const count = stepsAfter(length, found);
  const rate = rateAfter(speed, found);
  // The surprises have their own numbers, so without them the shuffle is the same.
  const luck = new Rng(mix(seed, PARTY_SEED));
  const surprises = surprisesOf(game);
  const extras = surprises.includes("bolitas") ? extraBalls(cups, start, luck) : [];
  const row = new Row(cups, [start, ...extras]);
  const comeAt = scheduled(surprises, cups, count);
  const steps: Step[] = [];
  let last: Pair[] = [];
  let slide = 1;
  const surprise = (i: number) => {
    for (const id of comeAt(i)) {
      const moment = row.moment(id, luck);
      const step = { swaps: [], rate, moment };
      last = last.flatMap(([a, b]) => {
        const [x, y] = [movedBy(a, moment), movedBy(b, moment)];
        return x === null || y === null ? [] : [[x, y] as const];
      });
      row.apply(step);
      steps.push(step);
      if (id === "cerveza") slide = SLIPPERY;
    }
  };
  for (let i = 0; i < count; i++) {
    surprise(i);
    const all = pairs(row.size);
    // Never the pair that just moved: that would undo it (B2.2).
    const fresh = all.filter(([a, b]) => !last.some((l) => l[0] === a && l[1] === b));
    // Two at once: one pair lies wholly on one side of the other, so their paths never meet
    // (B2.3). When the last step leaves no such two, one pair moves alone.
    const doubles = options.double
      ? fresh.flatMap((one) => fresh.filter((two) => two[0] > one[1]).map((two) => [one, two]))
      : [];
    last = doubles.length ? doubles[rng.int(doubles.length)] : [fresh[rng.int(fresh.length)]];
    const step = {
      swaps: last.map(([a, b]) => ({ a, b, front: rng.int(2) === 0 })),
      rate: rateWithin(rate, i, count) * slide,
    };
    row.apply(step);
    steps.push(step);
  }
  surprise(count);
  return { start, extras, steps };
}

const PARTY_SEED = 0xf1e57a;

const drawFor = ({ options, seed, round, deck }: Game) =>
  draw(deck, options.party ? surprisesIn(round) : 0, options.cups, new Rng(mix(seed, round)));

/** The surprises of the round about to be played (B7.1). */
export const surprisesOf = (game: Game): SurpriseId[] => drawFor(game).drawn;

function extraBalls(cups: number, start: number, rng: Rng): number[] {
  const free = Array.from({ length: cups }, (_, i) => i).filter((p) => p !== start);
  rng.shuffle(free);
  return free.slice(0, ballsIn(cups) - 1);
}

/** The widest the row can get: the table is made for it, so it never changes in a game. */
export const widest = ({ cups, party }: Options): number =>
  party ? Math.min(cups + 1, MOST_CUPS) : cups;

export const canDouble = (options: Pick<Options, "cups">): boolean => options.cups >= 4;

/** Where the ball ends: the only place the answer comes from (B2.1). */
export const answerOf = ({ start, steps }: Pick<Round, "start" | "steps">): number =>
  steps.reduce(followed, start);

/** Where every ball ends, the first one first (B7.3). */
export const answersOf = ({ start, extras, steps }: Round): number[] =>
  [start, ...extras].map((ball) => answerOf({ start: ball, steps }));

/** How many cups are left when the shuffle ends. */
export const cupsAfter = (cups: number, { steps }: Round): number =>
  steps.reduce((n, { moment }) => sizeAfter(n, moment), cups);

/** The round without what doesn't move a cup: what the glass replay shows (B7.4). */
export const bare = (round: Round): Round => ({
  ...round,
  steps: round.steps.filter(({ moment }) => !moment || undone(moment)),
});

/** The same shuffle from its end to its start, for the glass replay (B5.1). */
export function backwards(round: Round, rate: number): Round {
  const [start, ...extras] = answersOf(round);
  return {
    start,
    extras,
    steps: bare(round)
      .steps.toReversed()
      .map(({ swaps, moment }) => ({
        // The cup now at `a` is the one that passed on the other side.
        swaps: swaps.map((w) => ({ ...w, front: !w.front })),
        rate,
        ...(moment && { moment: undone(moment)! }),
      })),
  };
}

/**
 * What brings the row back to `cups` after a round: a cup without the ball goes, or a new one
 * comes in at the end (B7.4). Before it, the other balls are taken away.
 */
export function settling(cups: number, round: Round): Step[] {
  const size = cupsAfter(cups, round);
  const ball = answerOf(round);
  if (size === cups) return [];
  const moment: Moment =
    size < cups
      ? { kind: "join", place: size }
      : { kind: "leave", place: ball === size - 1 ? size - 2 : size - 1, kicked: false };
  return [{ swaps: [], rate: 1, moment }];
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
  run: 0,
  bestRun: 0,
  round: 0,
  deck: options.party ? shuffled(options.cups, new Rng(mix(seed, PARTY_SEED))) : [],
});

export const isOver = (game: Game): boolean => game.missed >= MISSES;

/**
 * The player says where the balls are: the game after it, ready for another round. Every ball
 * found counts, and a wrong cup or more is one miss (B7.3).
 */
export function choose(game: Game, places: readonly number[], seed = randomSeed()): Game {
  const round = roundOf(game);
  const balls = answersOf(round);
  const right = balls.filter((b) => places.includes(b)).length;
  const all = right === balls.length;
  const run = all ? game.run + right : 0;
  return {
    ...game,
    seed,
    at: answerOf({ start: balls[0], steps: settling(game.options.cups, round) }),
    found: game.found + right,
    missed: game.missed + (all ? 0 : 1),
    run,
    bestRun: Math.max(game.bestRun, run),
    round: game.round + 1,
    deck: drawFor(game).deck,
  };
}

// --- what is kept (B6) --------------------------------------------------------------------

/** The best count of each set of options. */
export type Records = Partial<Record<string, number>>;

export const recordKey = ({ cups, speed, length, double, party }: Options): string =>
  [cups, speed, length, ...(double ? ["dos"] : []), ...(party ? ["fiesta"] : [])].join("-");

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
  const { cups, speed, length, double, party } = raw as Partial<Options>;
  if (!CUPS.some((n) => n === cups)) return null;
  if (!SPEEDS.some((s) => s === speed) || !LENGTHS.some((s) => s === length)) return null;
  return allowed({
    cups,
    speed,
    length,
    double: double === true,
    party: party === true,
  } as Options);
}

export function parseGame(raw: unknown): Game | null {
  if (!isObject(raw)) return null;
  const options = parseOptions(raw.options);
  // An old game has no rounds and no deck, or doesn't know its runs.
  const { seed, at, found, missed, run = 0, bestRun = 0, round = 0, deck = [] } = raw;
  if (!options || !isCount(seed) || !isCount(found) || !isCount(missed)) return null;
  if (!isCount(run) || !isCount(bestRun)) return null;
  if (at !== null && !(isCount(at) && at < options.cups)) return null;
  const isSurprise = (id: unknown): id is SurpriseId => SURPRISES.some((s) => s === id);
  if (!isCount(round) || !Array.isArray(deck) || !deck.every(isSurprise)) return null;
  const game = { options, seed, at, found, missed, run, bestRun, round, deck };
  return isOver(game) ? null : game;
}

export function parseRecords(raw: unknown): Records | null {
  if (!isObject(raw)) return null;
  return Object.fromEntries(Object.entries(raw).filter(([, n]) => isCount(n))) as Records;
}
