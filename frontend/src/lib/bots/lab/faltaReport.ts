/**
 * How a team bot sings the falta envido (`team falta`): how often a partido, out of nothing or to
 * raise, with what tanto, and what comes of it. A bot's wins don't say it: a net can win as much
 * and sing it five times more.
 */

import { observeTeam, TeamObservation } from "../bots/team.ts";
import * as A from "../sim/actions.ts";
import { MesaPartido, type Mesa } from "../sim/mesa.ts";
import { Rng } from "../sim/rng.ts";
import { buildLineup, TABLE } from "./team.ts";

type Falta = { open: boolean; tanto: number; wanted: boolean; won: boolean };

export type FaltaReport = { partidos: number; manos: number; won: number; faltas: Falta[] };

function bestTanto(m: Mesa, team: number): number {
  let best = 0;
  for (let s = team; s < m.players; s += 2) if (m.isActive(s)) best = Math.max(best, m.tantoOf(s));
  return best;
}

/** `bot` in every seat of its team against `rival`, `partidos` times. Its first falta of each
 * mano counts. */
export function faltas(
  bot: string,
  rival: string,
  players: number,
  partidos: number,
  seed: number,
): FaltaReport {
  const seat = (name: string) => Array.from({ length: players }, () => buildLineup(name));
  const [ours, theirs] = [seat(bot), seat(rival)];
  const rng = new Rng(seed);
  const obs = new TeamObservation();
  const out: FaltaReport = { partidos, manos: 0, won: 0, faltas: [] };
  for (let g = 0; g < partidos; g++) {
    const team = g & 1;
    const p = new MesaPartido(players, 30, g % players);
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
          sung ??= { open: m.envidoLen === 0, tanto: bestTanto(m, team) };
        m.apply(a);
      }
      if (sung) out.faltas.push({ ...sung, wanted: m.envidoAccepted, won: m.envidoTeam === team });
      p.close();
      out.manos++;
    }
    if (p.winner === team) out.won++;
  }
  return out;
}

export function faltaTable(
  bots: string[],
  rivals: string[],
  players: number,
  partidos: number,
  seed: number,
): string {
  const share = (n: number, of: number) => (of ? `${Math.round((100 * n) / of)}%` : "-");
  const rows = bots.flatMap((bot) =>
    rivals.map((rival) => {
      const r = faltas(bot, rival, players, partidos, seed);
      const all = r.faltas;
      const wanted = all.filter((f) => f.wanted);
      const tanto = all.reduce((s, f) => s + f.tanto, 0) / all.length;
      const open = all.filter((f) => f.open).length;
      return `| ${bot} | ${rival} | ${share(r.won, partidos)} | ${(r.manos / partidos).toFixed(1)} | ${(all.length / partidos).toFixed(2)} | ${(open / partidos).toFixed(2)} | ${all.length ? tanto.toFixed(1) : "-"} | ${share(wanted.length, all.length)} | ${share(wanted.filter((f) => f.won).length, wanted.length)} |`;
    }),
  );
  return `${players === 4 ? "2 v 2" : "3 v 3"}, ${partidos.toLocaleString("en")} partidos per rival, seed ${seed}. Faltas a partido, all and sung out of nothing; the team's best tanto; how many were wanted, and won when wanted.\n\n| Bot | Rival | Won | Manos | Faltas | Out of nothing | Tanto | Wanted | Won |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}`;
}
