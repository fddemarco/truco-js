/**
 * What this device keeps of the solitaire (docs/adr/0013): the game being played, as its deal
 * and the moves made on it, the options of the last one, and the records of each way to play.
 */
import { soloSave } from "$lib/solo/save";
import {
  apply,
  deal,
  DECK_SIZE,
  DEFAULT_OPTIONS,
  isWon,
  type Move,
  type Options,
  type Source,
  type State,
  type Target,
} from "./game";

export interface SavedGame {
  options: Options;
  seed: number;
  moves: Move[];
  /** Time played, in ms. */
  ms: number;
  /** Already in the records as played (from its first move). */
  counted: boolean;
}

/** The records of one way to play (how many cards each turn shows). */
export interface WayStats {
  played: number;
  won: number;
  bestMs: number | null;
  bestMoves: number | null;
}

type Raw = Record<string, unknown>;
const isObject = (x: unknown): x is Raw => typeof x === "object" && x !== null;
const isCount = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;

export function parseOptions(raw: unknown): Options | null {
  if (!isObject(raw)) return null;
  const { draw } = raw;
  return draw === 1 || draw === 3 ? { draw } : null;
}

function parseSource(raw: unknown): Source | null {
  if (!isObject(raw)) return null;
  if (raw.from === "waste") return { from: "waste" };
  if (raw.from === "pile" && isCount(raw.suit)) return { from: "pile", suit: raw.suit };
  if (raw.from === "column" && isCount(raw.column) && isCount(raw.index))
    return { from: "column", column: raw.column, index: raw.index };
  return null;
}

function parseTarget(raw: unknown): Target | null {
  if (!isObject(raw)) return null;
  if (raw.to === "pile") return { to: "pile" };
  if (raw.to === "column" && isCount(raw.column)) return { to: "column", column: raw.column };
  return null;
}

function parseMove(raw: unknown): Move | null {
  if (!isObject(raw)) return null;
  if (raw.kind === "draw") return { kind: "draw" };
  const source = parseSource(raw.source);
  const target = parseTarget(raw.target);
  return raw.kind === "move" && source && target ? { kind: "move", source, target } : null;
}

/** The states a game went through, its deal first; null if some move breaks the rules. */
export function replay(game: Pick<SavedGame, "options" | "seed" | "moves">): State[] | null {
  const states = [deal(game.options, game.seed)];
  for (const move of game.moves) {
    const next = apply(states[states.length - 1], move);
    if (!next) return null;
    states.push(next);
  }
  return states;
}

/** A game kept when there was a deck of 40, without eights and nines: its deal is no longer one. */
const isOf40 = (raw: Raw) => isObject(raw.options) && raw.options.deck === 40;

/** A stored game, only if every move of it is legal. */
export function parseGame(raw: unknown): SavedGame | null {
  if (!isObject(raw) || !isCount(raw.seed) || !Array.isArray(raw.moves)) return null;
  if (isOf40(raw)) return null;
  const options = parseOptions(raw.options);
  const moves = raw.moves.map(parseMove);
  if (!options || !moves.every((m) => m !== null)) return null;
  const game: SavedGame = {
    options,
    seed: raw.seed,
    moves,
    ms: typeof raw.ms === "number" && raw.ms >= 0 ? raw.ms : 0,
    counted: raw.counted === true,
  };
  return replay(game) ? game : null;
}

export const NO_STATS: WayStats = { played: 0, won: 0, bestMs: null, bestMoves: null };
export type Stats = Record<string, WayStats>;

function parseStats(raw: unknown): Stats | null {
  if (!isObject(raw)) return null;
  const best = (x: unknown) => (typeof x === "number" && x >= 0 ? x : null);
  return Object.fromEntries(
    Object.entries(raw).flatMap(([way, s]) =>
      isObject(s) && isCount(s.played) && isCount(s.won)
        ? [
            [
              way,
              {
                played: s.played,
                won: s.won,
                bestMs: best(s.bestMs),
                bestMoves: best(s.bestMoves),
              },
            ],
          ]
        : [],
    ),
  );
}

const game = soloSave("solitaire", parseGame);
const options = soloSave("solitaire", parseOptions, "options");
const stats = soloSave("solitaire", parseStats, "records");

export const loadGame = () => game.load();
export const saveGame = (g: SavedGame) => game.save(g);
export const loadOptions = (): Options => options.load() ?? DEFAULT_OPTIONS;
export const saveOptions = (o: Options) => options.save(o);

/** With the size of the deck, from when there were two to choose from. */
const wayOf = (o: Options) => `${DECK_SIZE}-${o.draw}`;
export const statsOf = (o: Options): WayStats => stats.load()?.[wayOf(o)] ?? NO_STATS;

function change(o: Options, next: (s: WayStats) => WayStats): void {
  const all = stats.load() ?? {};
  stats.save({ ...all, [wayOf(o)]: next(all[wayOf(o)] ?? NO_STATS) });
}

export const countPlayed = (o: Options) => change(o, (s) => ({ ...s, played: s.played + 1 }));

const less = (a: number | null, b: number) => (a === null ? b : Math.min(a, b));
export const countWon = (o: Options, ms: number, moves: number) =>
  change(o, (s) => ({
    ...s,
    won: s.won + 1,
    bestMs: less(s.bestMs, ms),
    bestMoves: less(s.bestMoves, moves),
  }));

/** Whether a stored game can go on: started, and not won yet. */
export function inPlay(g: SavedGame | null): g is SavedGame {
  const states = g?.moves.length ? replay(g) : null;
  return !!states && !isWon(states[states.length - 1]);
}
