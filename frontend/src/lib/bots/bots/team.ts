/**
 * Team bots: one seat of a strict mano redonda with partners (`sim/mesa.ts`, 2 v 2 or 3 v 3).
 *
 * A `TeamObservation` is what that seat may know: its own cards, every card played, every
 * canto, the tantos said, and only the señas it noticed itself (a partner's or a rival's).
 * Everyone else's unplayed cards are hidden (-1), so a team bot can't cheat; what it knows of
 * its partners' hands comes from señas, and its rivals may have seen the same señas (14.4).
 *
 * Families:
 * - `team-random`: any legal move but señas.
 * - `team-local`: the server's local strategy (`backend/app/bots/strategy.py`) on its own
 *   cards, with the threshold settings (`threshold.ts`); never signals, ignores señas.
 * - `socio`: a partner. Signals its best card (and "buen envido") once per mano, reads its
 *   partners' señas into the team's strength for the truco and the envido, plays low when a
 *   partner already wins the ronda, and reads rivals' leaked señas too. Its params switch each
 *   part on or off, so experiments can measure what coordination is worth and what it leaks.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { ANSWERING, Mesa, MESA_MAX_LEGAL, NOBODY, SENA, isSena } from "../sim/mesa.ts";
import type { Rng } from "../sim/rng.ts";
import { DEFAULTS, type Settings } from "./threshold.ts";
import type { Params } from "./bot.ts";

/** The señas of Anexo C.2 in code order (`SENA + i`), with the rank each one shows. */
export const SENA_RANK = [14, 13, 12, 11, 10, 9, 8, 0]; // ..., ancho falso; buen envido
export const BUEN_ENVIDO = 7;

export class TeamObservation {
  readonly m = new Mesa();
  seat = 0;
  readonly legal = new Int8Array(MESA_MAX_LEGAL);
  nLegal = 0;
  /** The señas this seat noticed: seat, seña (0-7) and ronda of each. */
  readonly seenSeat = new Int8Array(64);
  readonly seenSena = new Int8Array(64);
  readonly seenRonda = new Int8Array(64);
  nSeen = 0;

  get team(): number {
    return this.seat & 1;
  }

  myCards(out: { [i: number]: number }): number {
    return this.m.cardsOf(this.seat, out);
  }

  myTanto(): number {
    return this.m.tantoOf(this.seat);
  }

  isLegal(action: number): boolean {
    for (let i = 0; i < this.nLegal; i++) if (this.legal[i] === action) return true;
    return false;
  }

  /** The best rank `seat` showed by seña (0 if none noticed). */
  shownRank(seat: number): number {
    let best = 0;
    for (let k = 0; k < this.nSeen; k++) {
      if (this.seenSeat[k] === seat && SENA_RANK[this.seenSena[k]] > best) {
        best = SENA_RANK[this.seenSena[k]];
      }
    }
    return best;
  }

  /** Whether `seat` was seen signalling "buen envido". */
  shownEnvido(seat: number): boolean {
    for (let k = 0; k < this.nSeen; k++) {
      if (this.seenSeat[k] === seat && this.seenSena[k] === BUEN_ENVIDO) return true;
    }
    return false;
  }

  /** Whether `seat` already played a card of that rank this mano. */
  playedRank(seat: number, rank: number): boolean {
    const m = this.m;
    for (let i = 0; i < m.nPlayed; i++) {
      if (m.playedBy[i] === seat && RANK[m.played[i]] === rank) return true;
    }
    return false;
  }
}

/** Fills `obs` with what `seat` knows of `mesa` (the seat to act). */
export function observeTeam(mesa: Mesa, seat: number, obs: TeamObservation): TeamObservation {
  const m = obs.m.copyFrom(mesa);
  obs.seat = seat;
  for (let s = 0; s < m.players; s++) {
    if (s === seat) continue;
    for (let i = s * 3; i < s * 3 + 3; i++) {
      m.hand[i] = -1;
      m.dealt[i] = -1;
    }
  }
  // Played cards are public: back in `dealt`, in play order.
  const next = new Int8Array(6);
  for (let i = 0; i < m.nPlayed; i++) {
    const s = m.playedBy[i];
    if (s !== seat) m.dealt[s * 3 + next[s]++] = m.played[i];
  }
  obs.nSeen = 0;
  for (let k = 0; k < mesa.nSeen; k++) {
    if (mesa.seenBy[k] !== seat) continue;
    obs.seenSeat[obs.nSeen] = mesa.seenSeat[k];
    obs.seenSena[obs.nSeen] = mesa.seenSena[k];
    obs.seenRonda[obs.nSeen++] = mesa.seenRonda[k];
  }
  // Nobody else's notice is known: the copy keeps none.
  m.nSeen = 0;
  m.rng = null;
  obs.nLegal = mesa.legal(obs.legal);
  return obs;
}

export interface TeamBot {
  readonly name: string;
  act(obs: TeamObservation, rng: Rng): number;
  reset?(): void;
}

export type TeamSpec = { family: string; name?: string; params?: Params };
type TeamFamily = (params: Params) => TeamBot;
const FAMILIES = new Map<string, TeamFamily>();

export function registerTeam(family: string, make: TeamFamily): void {
  FAMILIES.set(family, make);
}

export function buildTeam(spec: TeamSpec): TeamBot {
  const make = FAMILIES.get(spec.family);
  if (!make) throw new Error(`unknown team bot family: ${spec.family}`);
  const bot = make(spec.params ?? {});
  return spec.name ? { ...bot, name: spec.name, act: bot.act.bind(bot) } : bot;
}

export function teamFamilies(): string[] {
  return [...FAMILIES.keys()];
}

// --- helpers --------------------------------------------------------------------------------

const cards = new Int8Array(3);

/** The best card on the table this ronda, and whether my team holds it alone. */
function tableBest(m: Mesa, team: number): { rank: number; mine: boolean } {
  const from = m.rondaStart[m.rondas];
  let rank = -1;
  let teams = 0;
  for (let i = from; i < m.nPlayed; i++) {
    const r = RANK[m.played[i]];
    if (r > rank) {
      rank = r;
      teams = 0;
    }
    if (r === rank) teams |= 1 << (m.playedBy[i] & 1);
  }
  return { rank, mine: teams === 1 << team };
}

/** Seats still to play this ronda after `seat`, by team: [mine, theirs]. */
function stillToPlay(m: Mesa, seat: number): [number, number] {
  const out: [number, number] = [0, 0];
  for (let k = 1; k < m.players; k++) {
    const s = (seat + k) % m.players;
    if (m.isActive(s) && (m.rondaMask & (1 << s)) === 0) out[(s & 1) ^ (seat & 1)]++;
  }
  return out;
}

function sorted(obs: TeamObservation): number {
  const n = obs.myCards(cards);
  for (let i = 1; i < n; i++) {
    for (let j = i; j > 0 && RANK[cards[j]] < RANK[cards[j - 1]]; j--) {
      const t = cards[j];
      cards[j] = cards[j - 1];
      cards[j - 1] = t;
    }
  }
  return n; // weakest first
}

function decide(policy: string, value: number, threshold: number): boolean {
  if (policy === "always") return true;
  if (policy === "never") return false;
  return value >= threshold;
}

function settingsOf(params: Params): Settings {
  return { ...DEFAULTS, ...(params as Partial<Settings>) };
}

function anyLegal(obs: TeamObservation, rng: Rng, avoid: (a: number) => boolean): number {
  let n = 0;
  const ok = new Int8Array(MESA_MAX_LEGAL);
  for (let i = 0; i < obs.nLegal; i++) if (!avoid(obs.legal[i])) ok[n++] = obs.legal[i];
  return n ? ok[rng.int(n)] : obs.legal[0];
}

// --- team-random ----------------------------------------------------------------------------

registerTeam("team-random", () => ({
  name: "team-random",
  act: (obs, rng) => anyLegal(obs, rng, isSena),
}));

// --- team-local: the server's strategy, alone ------------------------------------------------

/** The local strategy's decision with the team's strength folded in: `best` is the truco rank
 * it plays on, `tanto` the envido it plays on, `card` how it picks a card. */
function local(
  obs: TeamObservation,
  s: Settings,
  rng: Rng,
  best: number,
  tanto: number,
  card: () => number,
): number {
  const m = obs.m;
  const team = obs.team;
  const answering = m.phase === ANSWERING;
  const envidoPending = answering && m.envidoPending !== NOBODY;
  const envidoCall = (): number => {
    const preferred = A.ENVIDO + ["envido", "real_envido", "falta_envido"].indexOf(s.envido_call);
    if (obs.isLegal(preferred)) return preferred;
    for (let a = A.ENVIDO; a <= A.FALTA_ENVIDO; a++) if (obs.isLegal(a)) return a;
    return NOBODY;
  };
  const wantsEnvido = decide(s.envido_sing, tanto, s.envido_sing_threshold);
  let truco = NOBODY;
  for (let a = A.TRUCO; a <= A.VALE_CUATRO; a++) if (obs.isLegal(a)) truco = a;
  if (envidoPending) {
    const raise = envidoCall();
    if (raise !== NOBODY && s.envido_raise_threshold !== null && tanto >= s.envido_raise_threshold)
      return raise;
    return decide(s.envido_accept, tanto, s.envido_accept_threshold) ? A.QUIERO : A.NO_QUIERO;
  }
  if (answering) {
    const call = envidoCall();
    if (call !== NOBODY && wantsEnvido) return call;
    if (truco !== NOBODY && s.truco_raise_threshold !== null && best >= s.truco_raise_threshold)
      return truco;
    return decide(s.truco_accept, best, s.truco_accept_threshold) ? A.QUIERO : A.NO_QUIERO;
  }
  const call = envidoCall();
  if (call !== NOBODY && wantsEnvido) return call;
  if (truco !== NOBODY && (m.trucoLevel === 0 || m.trucoHolder === team)) {
    const sing =
      truco === A.TRUCO
        ? decide(s.truco_sing, best, s.truco_sing_threshold) ||
          (s.truco_sing === "threshold" && rng.next() < s.bluff)
        : s.truco_raise_threshold !== null && best >= s.truco_raise_threshold;
    if (sing) return truco;
  }
  return card();
}

/** The local strategy's card: the settings' order (cheapest winner beats the table). */
function localCard(obs: TeamObservation, s: Settings, rng: Rng): number {
  const n = sorted(obs);
  if (n === 0) return obs.legal[0];
  if (s.card_order === "strongest_first") return cards[n - 1];
  if (s.card_order === "weakest_first") return cards[0];
  if (s.card_order === "random") return cards[rng.int(n)];
  const { rank } = tableBest(obs.m, obs.team);
  if (rank < 0) return cards[n - 1];
  for (let i = 0; i < n; i++) if (RANK[cards[i]] > rank) return cards[i];
  return cards[0];
}

function myBest(obs: TeamObservation): number {
  const n = obs.myCards(cards);
  let best = 0;
  for (let i = 0; i < n; i++) if (RANK[cards[i]] > best) best = RANK[cards[i]];
  return best;
}

registerTeam("team-local", (params) => {
  const s = settingsOf(params);
  return {
    name: "team-local",
    act(obs, rng) {
      const a = local(obs, s, rng, myBest(obs), obs.myTanto(), () => localCard(obs, s, rng));
      return obs.isLegal(a) ? a : anyLegal(obs, rng, isSena);
    },
  };
});

// --- socio: a partner -----------------------------------------------------------------------

export type SocioParams = {
  /** Signal my best card (and buen envido) to my partners. */
  signal: number;
  /** Read my partners' señas into the team's strength. */
  read: number;
  /** Read the rivals' señas I noticed (their leaks) into my answers. */
  spy: number;
  /** Play low when a partner already wins the ronda and no rival is left to beat it. */
  cover: number;
  /** Signal only cards of this rank or more (11 = the bravas). */
  signal_rank: number;
  /** Buen envido from this tanto. */
  signal_tanto: number;
};

export const SOCIO_DEFAULTS: SocioParams = {
  signal: 1,
  read: 1,
  spy: 1,
  cover: 1,
  signal_rank: 10,
  signal_tanto: 28,
};

/** The seña for a card: by rank (ancho de espadas ... ancho falso), else -1. */
function senaFor(card: number): number {
  const r = RANK[card];
  if (r === 14) return 0;
  if (r === 13) return 1;
  if (r === 12) return 2;
  if (r === 11) return 3;
  if (r === 10) return 4;
  if (r === 9) return 5;
  if (r === 8) return 6;
  return -1;
}

registerTeam("socio", (params) => {
  const s = settingsOf(params);
  const p: SocioParams = { ...SOCIO_DEFAULTS, ...(params as Partial<SocioParams>) };
  return {
    name: "socio",
    act(obs, rng) {
      const m = obs.m;
      const seat = obs.seat;
      // Señas: once per mano, my best card worth showing, then buen envido while it matters.
      if (p.signal && !m.signalled) {
        let signalled = false;
        for (let i = 0; i < m.logLen; i++) {
          if (m.log[i] >> 6 === seat && isSena(m.log[i] & 63)) signalled = true;
        }
        if (!signalled) {
          const n = sorted(obs);
          if (n && RANK[cards[n - 1]] >= p.signal_rank) {
            const sena = senaFor(cards[n - 1]);
            if (sena >= 0 && obs.isLegal(SENA + sena)) return SENA + sena;
          }
          if (m.envidoOpen() && obs.myTanto() >= p.signal_tanto && obs.isLegal(SENA + BUEN_ENVIDO))
            return SENA + BUEN_ENVIDO;
        }
      }
      // The team's strength: my best card and what my partners showed and still hold.
      let best = myBest(obs);
      let tanto = obs.myTanto();
      let rivalBest = 0;
      for (let o = 0; o < m.players; o++) {
        if (o === seat || !m.isActive(o)) continue;
        const shown = obs.shownRank(o);
        if ((o & 1) === obs.team) {
          if (p.read && shown > best && !obs.playedRank(o, shown)) best = shown;
          if (p.read && obs.shownEnvido(o) && tanto < 30) tanto = 30;
        } else if (p.spy && shown && !obs.playedRank(o, shown)) {
          rivalBest = Math.max(rivalBest, shown);
        }
      }
      // A rival known to hold a better card than ours: answer as if one step weaker.
      if (p.spy && rivalBest > best) best = Math.max(1, best - 2);
      const card = (): number => {
        const n = sorted(obs);
        if (n === 0) return obs.legal[0];
        const { rank, mine } = tableBest(m, obs.team);
        const [, rivalsLeft] = stillToPlay(m, seat);
        if (p.cover && mine && rivalsLeft === 0) return cards[0]; // the ronda is ours
        if (p.cover && mine && rank >= 12) return cards[0]; // a brava holds it: save mine
        return localCard(obs, s, rng);
      };
      const a = local(obs, s, rng, best, tanto, card);
      return obs.isLegal(a) ? a : anyLegal(obs, rng, isSena);
    },
  };
});
