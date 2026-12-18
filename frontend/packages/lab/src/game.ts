/**
 * The contract between the lab and a game. The lab treats a game as a black box: it builds
 * bots from JSON specs, seats a candidate against an opponent, and asks for the candidate's
 * value in one game of a duplicate unit. Everything else in the lab (worker threads,
 * evaluation, tuning, round robins, Elo) is written against these types and imports no game.
 *
 * A game plugs in with an adapter module whose default export is a `LabGame` (truco's is
 * `src/lib/bots/lab/play.ts`). Worker threads import that module by its `module` URL, so it
 * must load in plain Node: relative `.ts` imports, no Vite aliases, no DOM.
 *
 * Duplicate units: a unit is `rotations` games on the same deals with the candidate in a
 * different seat each time, so the luck of the deal cancels. Its value is the mean of the
 * candidate's values over the rotations. Two rules keep candidates comparable (paired):
 * - a rotation's deals depend on (seed, unit) only, never on the rotation or the bots;
 * - a bot's random stream depends on (seed, unit, rotation, role), never on the other bot.
 * `checkGame` (`./conformance.ts`) tests both for an adapter.
 */

/** A bot's parameters, as JSON. */
export type Params = Record<string, number | string | null>;

/** A bot by family and params: what the lab stores, tunes and ships (JSON). */
export type Spec = { family: string; name?: string; params?: Params };

/** What a metric's values mean, for reports and ratings. */
export type MetricInfo = {
  /** `win`: +1 for a win, -1 for a loss, 0 for a draw (reported as a win rate).
   * `points`: any number, such as points per hand (reported as is). */
  kind: "win" | "points";
  /** What the values count, for reports: "partidos won", "points per mano". */
  label: string;
};

export interface LabGame<Agent = unknown> {
  /** A short id: "truco". */
  readonly id: string;
  /** This module's URL (`import.meta.url`): worker threads import it for the game. */
  readonly module: string;
  /** Games per duplicate unit, one per seat the candidate takes (2 for heads-up games). */
  readonly rotations: number;
  /** The ways to score a unit, by name (`partido`, `mano`...). */
  readonly metrics: Readonly<Record<string, MetricInfo>>;
  /** A bot from its spec. Throws on an unknown family. */
  build(spec: Spec): Agent;
  /** The bot's name in reports. */
  name(spec: Spec): string;
  /** A table to play many units on, to a target score where the game has one. */
  table(target: number): LabTable<Agent>;
}

export interface LabTable<Agent> {
  /** Plays rotation `rotation` of `unit` and returns the candidate's value. The candidate's
   * decisions are timed into `clock`. Throws when a bot makes an illegal move. */
  play(
    metric: string,
    seed: number,
    unit: number,
    rotation: number,
    me: Agent,
    opp: Agent,
    clock: Clock,
  ): number;
}

/** Times the candidate's decisions: total, count, and every 16th one for percentiles. */
export class Clock {
  total = 0;
  count = 0;
  readonly samples: number[] = [];

  record(ms: number): void {
    this.total += ms;
    if ((this.count++ & 15) === 0) this.samples.push(ms);
  }
}
