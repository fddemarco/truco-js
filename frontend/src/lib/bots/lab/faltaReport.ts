/**
 * How a team bot sings the falta envido (`team falta`): how often a match, out of nothing or to
 * raise, with what tally, and what comes of it. A bot's wins don't say it: a net can win as much
 * and sing it five times more.
 */

import { observeTeam, TeamObservation } from "../bots/team.ts";
import * as A from "../sim/actions.ts";
import { TeamTableMatch, type TeamTable } from "../sim/teamTable.ts";
import { Rng } from "../sim/rng.ts";
import { buildLineup, TABLE } from "./team.ts";

type Falta = { open: boolean; tally: number; wanted: boolean; won: boolean };

export type FaltaReport = { matches: number; hands: number; won: number; faltas: Falta[] };

function bestTally(m: TeamTable, team: number): number {
  let best = 0;
  for (let s = team; s < m.players; s += 2) if (m.isActive(s)) best = Math.max(best, m.tallyOf(s));
  return best;
}

/** `bot` in every seat of its team against `rival`, `matches` times. Its first falta of each
 * hand counts. */
export function faltas(
  bot: string,
  rival: string,
  players: number,
  matches: number,
  seed: number,
): FaltaReport {
  const seat = (name: string) => Array.from({ length: players }, () => buildLineup(name));
  const [ours, theirs] = [seat(bot), seat(rival)];
  const rng = new Rng(seed);
  const obs = new TeamObservation();
  const out: FaltaReport = { matches, hands: 0, won: 0, faltas: [] };
  for (let g = 0; g < matches; g++) {
    const team = g & 1;
    const p = new TeamTableMatch(players, 30, g % players);
    const seats = ours.map((_, s) => {
      const lineup = ((s & 1) === team ? ours : theirs)[s];
      return lineup[(s >> 1) % lineup.length];
    });
    for (const b of seats) b.reset?.();
    while (!p.finished) {
      const m = p.deal(rng);
      m.noticeP = TABLE.noticeP;
      m.leakQ = TABLE.leakQ;
      let sung: Omit<Falta, "wanted" | "won"> | null = null;
      while (!m.finished) {
        const a = seats[m.toAct].act(observeTeam(m, m.toAct, obs), rng);
        if (a === A.FALTA_ENVIDO && (m.toAct & 1) === team)
          sung ??= { open: m.envidoLen === 0, tally: bestTally(m, team) };
        m.apply(a);
      }
      if (sung) out.faltas.push({ ...sung, wanted: m.envidoAccepted, won: m.envidoTeam === team });
      p.close();
      out.hands++;
    }
    if (p.winner === team) out.won++;
  }
  return out;
}

export function faltaTable(
  bots: string[],
  rivals: string[],
  players: number,
  matches: number,
  seed: number,
): string {
  const share = (n: number, of: number) => (of ? `${Math.round((100 * n) / of)}%` : "-");
  const rows = bots.flatMap((bot) =>
    rivals.map((rival) => {
      const r = faltas(bot, rival, players, matches, seed);
      const all = r.faltas;
      const wanted = all.filter((f) => f.wanted);
      const tally = all.reduce((s, f) => s + f.tally, 0) / all.length;
      const open = all.filter((f) => f.open).length;
      return `| ${bot} | ${rival} | ${share(r.won, matches)} | ${(r.hands / matches).toFixed(1)} | ${(all.length / matches).toFixed(2)} | ${(open / matches).toFixed(2)} | ${all.length ? tally.toFixed(1) : "-"} | ${share(wanted.length, all.length)} | ${share(wanted.filter((f) => f.won).length, wanted.length)} |`;
    }),
  );
  return `${players === 4 ? "2 v 2" : "3 v 3"}, ${matches.toLocaleString("en")} matches per rival, seed ${seed}. Faltas a match, all and sung out of nothing; the team's best tally; how many were wanted, and won when wanted.\n\n| Bot | Rival | Won | Hands | Faltas | Out of nothing | Tally | Wanted | Won |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}`;
}
