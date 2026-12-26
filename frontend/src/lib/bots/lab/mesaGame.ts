/**
 * Truco with partners for the lab (`@juegos/lab`): the adapter that lets `evaluate` run team
 * bots on every core, paired and by duplicate units, as `play.ts` does one against one. The
 * partidos are `team.ts`'s: the same deals twice with the teams swapped.
 *
 * The metric is the table: `parejas` (2 v 2) and `redonda` (3 v 3), partidos won with the
 * strict table's señas; and `-sin-senas`, the same where nobody can make any, which is how the
 * bots meet an interactive table (señas there are gestures, not moves).
 *
 * A side is a lineup (`a+b+c`, one bot per seat) as one spec: family `lineup`, its bots' specs
 * as JSON in `params.bots`.
 */

import type { Clock, LabGame, LabTable, Spec } from "@juegos/lab/game";
import type { TeamBot, TeamSpec } from "../bots/team.ts";
import { buildLineup, lineupSpecs, playPartido, TABLE, type Lineup } from "./team.ts";

export type Side = { bots: Lineup; clock: Clock | null };

/** A lineup's names (`a+b+c`) as one spec. */
export function lineup(name: string): Spec {
  return lineupOf(name, lineupSpecs(name));
}

export function lineupOf(name: string, bots: TeamSpec[]): Spec {
  return { family: "lineup", name, params: { bots: JSON.stringify(bots) } };
}

export function specsOf(spec: Spec): TeamSpec[] {
  return spec.family === "lineup" ? JSON.parse(String(spec.params!.bots)) : [spec];
}

const MUTE = "-sin-senas";
export const metricOf = (players: number, senas = true) =>
  (players === 4 ? "parejas" : "redonda") + (senas ? "" : MUTE);

/** The bot, its decisions timed while its side is the candidate. */
function timed(bot: TeamBot, side: Side): TeamBot {
  return {
    name: bot.name,
    signal: bot.signal && ((obs, rng) => bot.signal!(obs, rng)),
    reset: () => bot.reset?.(),
    act(obs, rng) {
      const t = side.clock ? performance.now() : 0;
      const a = bot.act(obs, rng);
      side.clock?.record(performance.now() - t);
      if (!obs.isLegal(a)) throw new Error(`${bot.name} played an illegal move: ${a}`);
      return a;
    },
  };
}

class Table implements LabTable<Side> {
  private readonly target: number;
  constructor(target: number) {
    this.target = target;
  }

  play(
    metric: string,
    seed: number,
    unit: number,
    game: number,
    me: Side,
    opp: Side,
    clock: Clock,
  ): number {
    me.clock = clock;
    opp.clock = null;
    const mute = metric.endsWith(MUTE);
    const { winner } = playPartido(
      game === 0 ? [me.bots, opp.bots] : [opp.bots, me.bots],
      metric.startsWith("parejas") ? 4 : 6,
      seed,
      unit,
      game,
      this.target,
      mute ? { ...TABLE, senasPerTurn: 0 } : TABLE,
    );
    return winner === game ? 1 : -1;
  }
}

export const mesa: LabGame<Side> = {
  id: "truco-mesa",
  module: import.meta.url,
  rotations: 2,
  metrics: Object.fromEntries(
    [4, 6].flatMap((n) =>
      [true, false].map((senas) => [
        metricOf(n, senas),
        { kind: "win" as const, label: `partidos won${senas ? "" : ", no señas"}` },
      ]),
    ),
  ),
  build(spec) {
    const side: Side = { bots: [], clock: null };
    side.bots = buildLineup(specsOf(spec)).map((b) => timed(b, side));
    return side;
  },
  name: (spec) => spec.name ?? spec.family,
  table: (target) => new Table(target),
};

export default mesa;
