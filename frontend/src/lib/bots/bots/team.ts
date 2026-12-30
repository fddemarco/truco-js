/**
 * Team bots: one seat of a strict mano redonda with partners (`sim/mesa.ts`, 2 v 2 or 3 v 3).
 *
 * A `TeamObservation` is what that seat may know: its own cards, every card played, every
 * canto, the tantos said, and only the señas it noticed itself (a partner's or a rival's).
 * Everyone else's unplayed cards are hidden (-1), so a team bot can't cheat; what it knows of
 * its partners' hands comes from señas, and its rivals may have seen the same señas (14.4).
 *
 * A team bot is two decoupled parts (`compose`):
 * - a **core** strategy (`TeamCore`): how it sings, answers and picks a card from a strength.
 *   `team-random` (any legal move) and `team-local` (the server's local strategy,
 *   `backend/app/bots/strategy.py`, with the threshold settings of `threshold.ts`).
 * - a **seña layer** (`SenaLayer`): what it signals (honest, mute, or lying), how it folds the
 *   señas it noticed into the strength the core plays on (partners' cards and tantos, rivals'
 *   leaks), and when it overrides the core's card for the team (cover, lean on a partner).
 * Any core takes any layer, so every strategy can answer señas the same way, and a seña
 * policy is measured on its own: `TEAM_BOTS` names them `<core>@<layer>`.
 *
 * A team may speak a private code (`CODES`): partners decode the faces they see, rivals who
 * spy read them at the official meanings, so a code can hide señas or mislead the spies.
 *
 * Families: `team-random` and `team-local` (core alone, the `alone` layer), and `composed`
 * (`params.core`, `params.layer` and the params of both). `socio` is `team-local` thresholds
 * with the `socio` layer.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { ANSWERING, Mesa, MESA_MAX_LEGAL, NOBODY, NOS_VAMOS, SENA, isSena } from "../sim/mesa.ts";
import type { Rng } from "../sim/rng.ts";
import { highestTanto, lost, sure } from "./decided.ts";
import { DEFAULTS, type Settings } from "./threshold.ts";
import type { Params } from "./bot.ts";

/** The señas of Anexo C.2 in code order (`SENA + i`), with the rank each one shows. */
export const SENA_RANK = [14, 13, 12, 11, 10, 9, 8, 0]; // ..., ancho falso; buen envido
export const BUEN_ENVIDO = 7;

/** A team's private seña code: meaning `i` (the official seña order, `SENA + i`) is shown
 * with face `encode[i]`; a partner decodes the face back. Rivals who spy read faces at their
 * official meaning, so they read the code wrong. `rank[i]` is the card rank meaning i shows. */
export type SenaCode = { encode: number[]; decode: number[]; rank: number[]; weak: number };

function makeCode(encode: number[], rank: number[], weak = -1): SenaCode {
  const decode = new Array(8);
  encode.forEach((face, meaning) => (decode[face] = meaning));
  return { encode, decode, rank, weak };
}

/** The codes (`code` param of the seña layer): 1 scrambles the faces (privacy only); 2 is
 * deceptive: the card señas reversed, so the ancho de espadas is shown with the ancho falso's
 * face and a hand with no truco card (meaning 6, "nothing", in place of the ancho falso) with
 * the ancho de espadas' face. A spying rival reads our bravas as weak and our weak hands as
 * bravas. */
export const CODES: (SenaCode | null)[] = [
  null,
  makeCode([5, 2, 7, 0, 6, 3, 1, 4], SENA_RANK),
  makeCode([6, 5, 4, 3, 2, 1, 0, 7], [14, 13, 12, 11, 10, 9, 0, 0], 6),
];

export class TeamObservation {
  readonly m = new Mesa();
  seat = 0;
  readonly legal = new Int8Array(MESA_MAX_LEGAL);
  nLegal = 0;
  /** The señas this seat noticed: seat, seña (0-7) and ronda of each. */
  readonly seenSeat = new Int8Array(1024);
  readonly seenSena = new Int8Array(1024);
  readonly seenRonda = new Int8Array(1024);
  nSeen = 0;
  /** My partners' unplayed cards (by seat, -1 elsewhere) and their tantos: for the net that
   * plays a whole team in sight of all its cards (`share`, `teamdeep.ts`), and the lab's clique
   * oracle (`oracleLayer`, the bound on what señas can share) and planner. No other bot reads
   * these. */
  readonly mateHand = new Int8Array(18);
  readonly mateTanto = new Int8Array(6);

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

  /** The best rank `seat` showed by seña (0 if none noticed). `code` reads the señas in a
   * team's private code (`CODES`): the face seen is decoded to its meaning first. */
  shownRank(seat: number, code: SenaCode | null = null): number {
    let best = 0;
    for (let k = 0; k < this.nSeen; k++) {
      if (this.seenSeat[k] !== seat) continue;
      const rank = code ? code.rank[code.decode[this.seenSena[k]]] : SENA_RANK[this.seenSena[k]];
      if (rank > best) best = rank;
    }
    return best;
  }

  /** Whether `seat` was seen signalling "buen envido" (in `code`, if given). */
  shownEnvido(seat: number, code: SenaCode | null = null): boolean {
    for (let k = 0; k < this.nSeen; k++) {
      const meaning = code ? code.decode[this.seenSena[k]] : this.seenSena[k];
      if (this.seenSeat[k] === seat && meaning === BUEN_ENVIDO) return true;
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

const placed = new Int8Array(6);

/** Fills `obs` with what `seat` knows of `mesa` (the seat to act). */
export function observeTeam(mesa: Mesa, seat: number, obs: TeamObservation): TeamObservation {
  const m = obs.m.copyFrom(mesa);
  obs.seat = seat;
  obs.mateHand.fill(-1);
  for (let s = seat & 1; s < mesa.players; s += 2) {
    if (s === seat) continue;
    for (let i = s * 3; i < s * 3 + 3; i++) obs.mateHand[i] = mesa.hand[i];
    obs.mateTanto[s] = mesa.tantoOf(s);
  }
  for (let s = 0; s < m.players; s++) {
    if (s === seat) continue;
    for (let i = s * 3; i < s * 3 + 3; i++) {
      m.hand[i] = -1;
      m.dealt[i] = -1;
    }
  }
  // Played cards are public: back in `dealt`, in play order.
  const next = placed.fill(0);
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
  if (seat === mesa.toAct) {
    obs.nLegal = mesa.legal(obs.legal);
    dropNonsense(obs);
  } else {
    obs.nLegal = 0; // off turn: only señas, if the table allows them
    if (mesa.canSignalOffTurn(seat)) for (let s = 0; s < 8; s++) obs.legal[obs.nLegal++] = SENA + s;
  }
  return obs;
}

const known = new Uint8Array(RANK.length);

/** Every card, strongest first. */
const STRONGEST = Uint8Array.from(RANK.keys()).sort((a, b) => RANK[b] - RANK[a]);

/** The `count` highest ranks not played yet, strongest first, but for `mine` (cards I know the
 * rivals don't hold). A mano has no room for more than three. */
function highest(m: Mesa, count: number, mine: readonly number[] = []): number[] {
  known.fill(0);
  for (let i = 0; i < m.nPlayed; i++) known[m.played[i]] = 1;
  for (let i = 0; i < mine.length; i++) known[mine[i]] = 1;
  const best: number[] = [];
  for (let i = 0; best.length < count; i++) if (!known[STRONGEST[i]]) best.push(RANK[STRONGEST[i]]);
  return best;
}

/** `team`'s best rank on the table this ronda. */
function topOf(m: Mesa, team: number): number {
  let top = 0;
  for (let i = m.rondaStart[m.rondas]; i < m.nPlayed; i++)
    if ((m.playedBy[i] & 1) === team && RANK[m.played[i]] > top) top = RANK[m.played[i]];
  return top;
}

/** Whether `team` has anyone left to play this ronda. */
function hasLeft(m: Mesa, team: number): boolean {
  for (let s = team; s < m.players; s += 2)
    if (m.isActive(s) && (m.rondaMask & (1 << s)) === 0) return true;
  return false;
}

/** Whether everybody at the table can see that my team has lost the mano (`decided.ts`). */
function publiclyLost(obs: TeamObservation): boolean {
  const m = obs.m;
  const us = obs.team;
  // One ronda decides nothing, nor does one where they have played nothing.
  if (m.rondas === 0) return false;
  const theirs = topOf(m, 1 - us);
  if (!theirs) return false;
  const top = topOf(m, us);
  const ours = hasLeft(m, us) ? Math.max(top, highest(m, 1)[0]) : top;
  return lost(m.results, m.rondas, us, m.mano & 1, ours, theirs);
}

/** Whether the cards I know of win the mano against anything the rivals may hold: mine, and with
 * `share` my partners' too. */
export function surelyWon(obs: TeamObservation, share = false): boolean {
  const m = obs.m;
  const us = obs.team;
  const now: number[] = [];
  const later: number[] = [];
  const mine: number[] = [];
  for (let s = us; s < m.players; s += 2) {
    if (s !== obs.seat && !share) continue;
    const hand = s === obs.seat ? m.hand : obs.mateHand;
    for (let i = s * 3; i < s * 3 + 3; i++) {
      if (hand[i] < 0) continue;
      mine.push(hand[i]);
      if (m.isActive(s)) (m.rondaMask & (1 << s) ? later : now).push(RANK[hand[i]]);
    }
  }
  const left = hasLeft(m, 1 - us);
  const unseen = highest(m, 3, mine);
  return sure(
    m.results,
    m.rondas,
    us,
    m.mano & 1,
    now,
    later,
    topOf(m, us),
    topOf(m, 1 - us),
    left,
    unseen,
  );
}

/** The same for the envido: the best tanto I know of on my side beats any the rivals may have. A
 * tie goes to whoever is closer to the mano (11.6). */
export function sureEnvido(obs: TeamObservation, share = false): boolean {
  const m = obs.m;
  const n = m.players;
  const place = (seat: number) => (seat - m.mano + n) % n;
  known.fill(0);
  let best = -1;
  let from = n;
  for (let s = obs.team; s < n; s += 2) {
    if (!m.isActive(s) || (s !== obs.seat && !share)) continue;
    const tanto = s === obs.seat ? obs.myTanto() : obs.mateTanto[s];
    if (tanto > best || (tanto === best && place(s) < from)) from = place(s);
    best = Math.max(best, tanto);
    const hand = s === obs.seat ? m.dealt : obs.mateHand;
    for (let i = s * 3; i < s * 3 + 3; i++) if (hand[i] >= 0) known[hand[i]] = 1;
  }
  let first = n;
  for (let s = 1 - obs.team; s < n; s += 2) if (m.isActive(s)) first = Math.min(first, place(s));
  const theirs = highestTanto(known);
  return best > theirs || (best === theirs && from < first);
}

/** Takes out of the legal moves what makes no sense once the mano is decided. */
function dropNonsense(obs: TeamObservation): void {
  const m = obs.m;
  const asked = m.phase === ANSWERING && m.envidoPending === NOBODY;
  const isLost = publiclyLost(obs);
  const isWon = !isLost && surelyWon(obs);
  const envido = m.envidoPending !== NOBODY && sureEnvido(obs);
  if (!isLost && !isWon && !envido) return;
  const foldLosesAll = m.liveScore(1 - obs.team) + m.trucoLevel >= m.target;
  let n = 0;
  for (let i = 0; i < obs.nLegal; i++) {
    const a = obs.legal[i];
    if (isLost && (A.isTruco(a) || (asked && !foldLosesAll && a === A.QUIERO))) continue;
    if (isWon && (a === A.MAZO || a === NOS_VAMOS || (asked && a === A.NO_QUIERO))) continue;
    if (envido && a === A.NO_QUIERO) continue;
    obs.legal[n++] = a;
  }
  obs.nLegal = n;
}

export interface TeamBot {
  readonly name: string;
  act(obs: TeamObservation, rng: Rng): number;
  /** With off-turn señas (`Mesa.offTurn`): a seña to make while another seat is to act, or
   * -1. Called with this seat's observation; its legal moves are the señas it may make. */
  signal?(obs: TeamObservation, rng: Rng): number;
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
  if (!spec.name) return bot;
  // Bound one by one: a class's methods aren't its own properties.
  return {
    name: spec.name,
    act: (obs, rng) => bot.act(obs, rng),
    signal: bot.signal && ((obs, rng) => bot.signal!(obs, rng)),
    reset: () => bot.reset?.(),
  };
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

// --- cores ----------------------------------------------------------------------------------

/** What the seña layer tells the core: the team's strength as this seat knows it. */
export type Beliefs = {
  /** The truco rank to play on: mine, or a partner's shown card still in hand. */
  best: number;
  /** The tanto to play the envido on. */
  tanto: number;
};

/** A core strategy: picks a move on `beliefs`; `card()` is the card it would play, after the
 * layer had its say (a core may ignore both). */
export interface TeamCore {
  act(obs: TeamObservation, rng: Rng, beliefs: Beliefs, card: () => number): number;
}

type CoreFactory = (params: Params) => TeamCore;
const CORES = new Map<string, CoreFactory>();

export function registerCore(name: string, make: CoreFactory): void {
  CORES.set(name, make);
}

registerCore("team-random", () => ({
  act: (obs, rng) => anyLegal(obs, rng, isSena),
}));

/** The local strategy's decision on the team's strength: `best` is the truco rank it plays on,
 * `tanto` the envido it plays on, `card` how it picks a card. */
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

/** The truco rank to answer on, counting the card that is winning this ronda for my team as if
 * it were still in hand. */
function withTable(obs: TeamObservation, best: number): number {
  const m = obs.m;
  if (m.phase !== ANSWERING || m.envidoPending !== NOBODY) return best;
  const table = tableBest(m, obs.team);
  return table.mine ? Math.max(best, table.rank) : best;
}

/** With `table: 1` it answers a truco on `withTable`. Without it (the bots on offer) it looks
 * only at its hand, so once its cards are played it folds a mano it is winning (note 0123). */
registerCore("team-local", (params) => {
  const s = settingsOf(params);
  const table = Number(params.table ?? 0) === 1;
  return {
    act: (obs, rng, b, card) =>
      local(obs, s, rng, table ? withTable(obs, b.best) : b.best, b.tanto, () => {
        const c = card();
        return c >= 0 ? c : localCard(obs, s, rng);
      }),
  };
});

// --- the seña layer ---------------------------------------------------------------------------

/** How a seat uses señas, whatever its core: send, read into beliefs, and steer the card. */
export interface SenaLayer {
  /** A seña to make now (`SENA + i`), or -1. */
  send(obs: TeamObservation, rng: Rng): number;
  /** The team's strength for the core, from my cards and the señas I noticed. */
  beliefs(obs: TeamObservation): Beliefs;
  /** A card the team needs played (cover, lean on a partner), or -1 to leave it to the core. */
  card(obs: TeamObservation): number;
  /** A seña to make off turn (when the table allows it), or -1. */
  offTurn?(obs: TeamObservation, rng: Rng): number;
}

export type LayerParams = {
  /** Signal my best card (and buen envido) to my partners. */
  signal: number;
  /** Read my partners' señas into the team's strength. */
  read: number;
  /** Read the rivals' señas I noticed (their leaks) into my answers. */
  spy: number;
  /** Play low when a partner already wins the ronda and no rival is left to beat it. */
  cover: number;
  /** Play low when a partner still to play this ronda showed a card that beats the table. */
  lean: number;
  /** With a hand below `signal_rank`, show a brava I don't hold with this chance (to fool
   * spying rivals; partners are fooled too). */
  lie: number;
  /** Signal only cards of this rank or more (11 = the bravas). */
  signal_rank: number;
  /** Buen envido from this tanto. */
  signal_tanto: number;
  /** Lean only on a shown card of this rank or more. */
  lean_rank: number;
  /** The team's private seña code (`CODES`): 0 the official meanings. */
  code: number;
};

export const LAYER_DEFAULTS: LayerParams = {
  signal: 1,
  read: 1,
  spy: 1,
  cover: 1,
  lean: 0,
  lie: 0,
  signal_rank: 10,
  signal_tanto: 28,
  lean_rank: 12,
  code: 0,
};

/** Named seña layers: `<core>@<layer>`; params given to a bot override them. */
export const LAYERS: Record<string, Partial<LayerParams>> = {
  alone: { signal: 0, read: 0, spy: 0, cover: 0 },
  socio: {},
  mute: { signal: 0 },
  deaf: { read: 0 },
  blind: { spy: 0 },
  nocover: { cover: 0 },
  lean: { lean: 1 },
  liar: { lie: 0.5 },
  "lean-liar": { lean: 1, lie: 0.5 },
  coded: { code: 1 },
  trickster: { code: 2 },
};

/** The seña for a card: by rank (ancho de espadas ... ancho falso), else -1. */
function senaFor(card: number): number {
  const r = RANK[card];
  if (r >= 8 && r <= 14) return 14 - r;
  return -1;
}

function signalledThisMano(m: Mesa, seat: number): boolean {
  for (let i = 0; i < m.logLen; i++) {
    if (m.log[i] >> 6 === seat && isSena(m.log[i] & 63)) return true;
  }
  return false;
}

export function senaLayer(params: Params): SenaLayer {
  const p: LayerParams = { ...LAYER_DEFAULTS, ...(params as Partial<LayerParams>) };
  const code = CODES[p.code] ?? null;
  return {
    send(obs, rng) {
      const m = obs.m;
      if (!p.signal || m.signalled || signalledThisMano(m, obs.seat)) return -1;
      // Once per mano: my best card worth showing, then buen envido while it matters.
      const n = sorted(obs);
      const face = (meaning: number) => SENA + (code ? code.encode[meaning] : meaning);
      if (n && RANK[cards[n - 1]] >= p.signal_rank) {
        const sena = senaFor(cards[n - 1]);
        if (sena >= 0 && !(code && sena === code.weak) && obs.isLegal(face(sena)))
          return face(sena);
      } else if (
        code &&
        code.weak >= 0 &&
        n &&
        !(m.envidoOpen() && obs.myTanto() >= p.signal_tanto) // buen envido says more
      ) {
        // A weak hand, said in code: partners read "nothing", spies a brava.
        if (obs.isLegal(face(code.weak))) return face(code.weak);
      } else if (p.lie > 0 && n && rng.next() < p.lie) {
        const fake = rng.int(4); // one of the four bravas
        if (obs.isLegal(face(fake))) return face(fake);
      }
      if (m.envidoOpen() && obs.myTanto() >= p.signal_tanto && obs.isLegal(face(BUEN_ENVIDO)))
        return face(BUEN_ENVIDO);
      return -1;
    },
    beliefs(obs) {
      const m = obs.m;
      const seat = obs.seat;
      let best = myBest(obs);
      let tanto = obs.myTanto();
      let rivalBest = 0;
      for (let o = 0; o < m.players; o++) {
        if (o === seat || !m.isActive(o)) continue;
        const mate = (o & 1) === obs.team;
        // Partners speak the team's code; rivals are read at the official meanings.
        const shown = obs.shownRank(o, mate ? code : null);
        if (mate) {
          if (p.read && shown > best && !obs.playedRank(o, shown)) best = shown;
          if (p.read && obs.shownEnvido(o, code) && tanto < 30) tanto = 30;
        } else if (p.spy && shown && !obs.playedRank(o, shown)) {
          rivalBest = Math.max(rivalBest, shown);
        }
      }
      // A rival known to hold a better card than ours: answer as if one step weaker.
      if (p.spy && rivalBest > best) best = Math.max(1, best - 2);
      return { best, tanto };
    },
    card(obs) {
      const m = obs.m;
      const n = sorted(obs);
      if (n === 0) return -1;
      const { rank, mine } = tableBest(m, obs.team);
      const [, rivalsLeft] = stillToPlay(m, obs.seat);
      if (p.cover && mine && rivalsLeft === 0) return cards[0]; // the ronda is ours
      if (p.cover && mine && rank >= 12) return cards[0]; // a brava holds it: save mine
      if (p.lean && partnerWillBeat(obs, Math.max(rank + 1, p.lean_rank), code)) return cards[0];
      return -1;
    },
  };
}

/** Whether a partner still to play this ronda showed a card of `rank` or more, unplayed. */
function partnerWillBeat(obs: TeamObservation, rank: number, code: SenaCode | null): boolean {
  const m = obs.m;
  for (let k = 1; k < m.players; k++) {
    const o = (obs.seat + k) % m.players;
    if ((o & 1) !== obs.team || !m.isActive(o) || (m.rondaMask & (1 << o)) !== 0) continue;
    const shown = obs.shownRank(o, code);
    if (shown >= rank && !obs.playedRank(o, shown)) return true;
  }
  return false;
}

/** A team bot from a core and a seña layer. */
export function compose(core: TeamCore, layer: SenaLayer, name = "team"): TeamBot {
  return {
    name,
    signal: layer.offTurn ? (obs, rng) => layer.offTurn!(obs, rng) : undefined,
    act(obs, rng) {
      const sena = layer.send(obs, rng);
      if (sena >= 0) return sena;
      const a = core.act(obs, rng, layer.beliefs(obs), () => layer.card(obs));
      if (obs.isLegal(a)) return a;
      // An answer that isn't offered, since the mano is decided: the other one.
      if (a === A.NO_QUIERO && obs.isLegal(A.QUIERO)) return A.QUIERO;
      return a === A.QUIERO && obs.isLegal(A.NO_QUIERO) ? A.NO_QUIERO : anyLegal(obs, rng, isSena);
    },
  };
}

// --- the clique oracle: the bound on what señas can share --------------------------------------

/** Every teammate sees the whole team's cards, as if one bot held all of them: the core plays
 * on the team's best unplayed card and best tanto, a seat plays low when a partner still to
 * play truly holds a card that beats the table, and nothing is signalled (so nothing leaks).
 * Each seat still picks its own card: a joint planner over all the team's cards could do
 * more, so the gap to this oracle is a lower bound on the gap to one bot playing every card. */
export function oracleLayer(params: Params): SenaLayer {
  const base = senaLayer({ ...params, signal: 0, read: 0, lean: 0 });
  const share = Number(params.share ?? 1);
  const lean = Number(params.lean ?? 1);
  const leanRank = Number(params.oracle_lean_rank ?? 0);
  const minRank = Number(params.oracle_min_rank ?? 0);
  const coarseTanto = Number(params.oracle_coarse_tanto ?? 0);
  const mateBest = (obs: TeamObservation, seat: number): number => {
    let best = 0;
    for (let i = seat * 3; i < seat * 3 + 3; i++) {
      const c = obs.mateHand[i];
      if (c >= 0 && RANK[c] > best) best = RANK[c];
    }
    return best;
  };
  return {
    send: () => -1,
    beliefs(obs) {
      const b = base.beliefs(obs); // mine, and the rivals' leaks
      const m = obs.m;
      if (!share) return b;
      for (let o = obs.seat & 1; o < m.players; o += 2) {
        if (o === obs.seat || !m.isActive(o)) continue;
        const mb = mateBest(obs, o);
        if (mb >= minRank) b.best = Math.max(b.best, mb);
        const mt = obs.mateTanto[o];
        if (!coarseTanto) b.tanto = Math.max(b.tanto, mt);
        else if (mt >= 28 && b.tanto < 30) b.tanto = 30; // what buen envido says
      }
      return b;
    },
    card(obs) {
      const c = base.card(obs); // cover
      if (c >= 0 || !lean) return c;
      const m = obs.m;
      const n = sorted(obs);
      if (n === 0) return -1;
      const { rank } = tableBest(m, obs.team);
      for (let k = 1; k < m.players; k++) {
        const o = (obs.seat + k) % m.players;
        if ((o & 1) !== obs.team || !m.isActive(o) || (m.rondaMask & (1 << o)) !== 0) continue;
        const mb = mateBest(obs, o);
        if (mb >= leanRank && mb > Math.max(rank, RANK[cards[n - 1]])) return cards[0];
      }
      return -1;
    },
  };
}

// --- the clique: a seña protocol between teammates ------------------------------------------

/** Clique messages: in ronda 0, `A` = my best card's class (0: 13-14, 1: 11-12, 2: 9-10,
 * 3: 8 or less) x 2 + (tanto of 28 or more); from ronda 1, `B` = my best unplayed card exactly
 * (0-6 the card señas' ranks, 7 none of them). Each player sends one message a ronda, on its
 * first turn of the ronda, so every partner who noticed it knows which kind it is by its
 * ronda. Faces are reversed (meaning i shown as face 7 - i), so a spy reading the official
 * meanings reads our strong hands as weak ones and the other way round. */
const A_RANK = [13, 11, 9, 0];
const B_RANK = [14, 13, 12, 11, 10, 9, 8, 0];
const classA = (rank: number) => (rank >= 13 ? 0 : rank >= 11 ? 1 : rank >= 9 ? 2 : 3);
const classB = (rank: number) => (rank >= 8 ? 14 - rank : 7);
const FACE = (meaning: number) => 7 - meaning;

/** What the clique knows of a partner from its messages: the rank it still holds (a lower
 * bound), and whether it has a tanto of 28 or more. */
function cliqueHeard(obs: TeamObservation, seat: number): { rank: number; tanto: boolean } {
  let rank = 0;
  let ronda = -1;
  let tanto = false;
  for (let k = 0; k < obs.nSeen; k++) {
    if (obs.seenSeat[k] !== seat || obs.seenRonda[k] < ronda) continue;
    const meaning = FACE(obs.seenSena[k]);
    ronda = obs.seenRonda[k];
    if (ronda === 0) {
      rank = A_RANK[meaning >> 1];
      tanto = (meaning & 1) === 1;
    } else rank = B_RANK[meaning];
  }
  // Played since: a card of that class or better is gone, so the message is stale.
  if (rank && ronda >= 0) {
    const m = obs.m;
    for (let i = m.rondaStart[Math.max(ronda, 0)]; i < m.nPlayed; i++) {
      if (m.playedBy[i] === seat && RANK[m.played[i]] >= rank) rank = 0;
    }
  }
  return { rank, tanto };
}

export function cliqueLayer(params: Params): SenaLayer {
  const base = senaLayer({ ...params, signal: 0, read: 0, lean: 0 });
  const lean = Number(params.lean ?? 1);
  const relay = Number(params.relay ?? 1);
  return {
    send(obs) {
      const m = obs.m;
      if (m.signalled) return -1;
      // One message a ronda: not if I already signalled this ronda.
      for (let i = 0; i < m.logLen; i++) {
        if (m.log[i] >> 6 === obs.seat && isSena(m.log[i] & 63) && logRonda(m, i) === m.rondas)
          return -1;
      }
      let best = myBest(obs);
      let tanto = obs.myTanto() >= 28;
      // 3 v 3: partners on one side can't see each other, only the teammate across (the hub).
      // With `relay`, the hub says the best it knows of the team, not only its own hand.
      if (relay && m.players === 6 && isHub(m, obs.seat)) {
        for (let o = obs.seat & 1; o < m.players; o += 2) {
          if (o === obs.seat || !m.isActive(o)) continue;
          const h = cliqueHeard(obs, o);
          best = Math.max(best, h.rank);
          tanto ||= h.tanto;
        }
      }
      const meaning = m.rondas === 0 ? classA(best) * 2 + (tanto ? 1 : 0) : classB(best);
      return obs.isLegal(SENA + FACE(meaning)) ? SENA + FACE(meaning) : -1;
    },
    beliefs(obs) {
      const b = base.beliefs(obs);
      const m = obs.m;
      for (let o = obs.seat & 1; o < m.players; o += 2) {
        if (o === obs.seat || !m.isActive(o)) continue;
        const h = cliqueHeard(obs, o);
        b.best = Math.max(b.best, h.rank);
        if (h.tanto && b.tanto < 30) b.tanto = 30;
      }
      return b;
    },
    card(obs) {
      const c = base.card(obs); // cover
      if (c >= 0 || !lean) return c;
      const m = obs.m;
      const n = sorted(obs);
      if (n === 0) return -1;
      const { rank } = tableBest(m, obs.team);
      for (let k = 1; k < m.players; k++) {
        const o = (obs.seat + k) % m.players;
        if ((o & 1) !== obs.team || !m.isActive(o) || (m.rondaMask & (1 << o)) !== 0) continue;
        if (cliqueHeard(obs, o).rank > Math.max(rank, RANK[cards[n - 1]])) return cards[0];
      }
      return -1;
    },
  };
}

/** Whether `seat` is its team's hub: the one teammate on the other side of the table. */
function isHub(m: Mesa, seat: number): boolean {
  const half = m.players >> 1;
  const side = (s: number) => (s / half) | 0;
  for (let o = seat & 1; o < m.players; o += 2)
    if (o !== seat && side(o) === side(seat)) return false;
  return true;
}

/** The ronda the `i`-th log entry was made in: the cards played before it, by ronda. */
function logRonda(m: Mesa, i: number): number {
  let cardsBefore = 0;
  for (let j = 0; j < i; j++) if ((m.log[j] & 63) < 40) cardsBefore++;
  let r = 0;
  while (r + 1 <= m.rondas && m.rondaStart[r + 1] <= cardsBefore) r++;
  return r;
}

// --- live señas: the reglamento's señas, used as often as the table allows -------------------

/** Official señas at their official meanings only, true (14.4, Anexo C), so a reglamento table
 * allows it: as soon as it can (on its turn or, if the table allows, off turn), each seat shows
 * its best card still in hand (from the tres up) once per ronda, and buen envido while the
 * envido is open. Partners read the latest, lean on a shown card that beats the table, cover,
 * and read rivals' leaks. With more señas per turn and off-turn señas, a partner who plays
 * after me can say what it holds before I choose my card. */
export function liveLayer(params: Params): SenaLayer {
  const p: LayerParams = { ...LAYER_DEFAULTS, lean: 1, ...(params as Partial<LayerParams>) };
  const base = senaLayer({ ...p, signal: 0 });
  const show = Number(params.show ?? 1);
  const said = (m: Mesa, seat: number, sena: number): boolean => {
    // Already shown this ronda (the cards played before each log entry place it).
    let cardsBefore = 0;
    let shown = false;
    const from = m.rondaStart[m.rondas];
    for (let i = 0; i < m.logLen; i++) {
      const a = m.log[i] & 63;
      if (a < 40) cardsBefore++;
      else if (m.log[i] >> 6 === seat && a === SENA + sena && cardsBefore >= from) shown = true;
    }
    return shown;
  };
  const send = (obs: TeamObservation): number => {
    const m = obs.m;
    if (!p.signal) return -1;
    const n = sorted(obs);
    // The best card, or with `show` that many, the best first.
    for (let i = n - 1; i >= 0 && i >= n - show; i--) {
      if (RANK[cards[i]] < p.signal_rank) break;
      const sena = senaFor(cards[i]);
      if (sena >= 0 && !said(m, obs.seat, sena) && obs.isLegal(SENA + sena)) return SENA + sena;
    }
    if (
      m.envidoOpen() &&
      obs.myTanto() >= p.signal_tanto &&
      !said(m, obs.seat, BUEN_ENVIDO) &&
      obs.isLegal(SENA + BUEN_ENVIDO)
    )
      return SENA + BUEN_ENVIDO;
    return -1;
  };
  return {
    send,
    offTurn: send,
    beliefs: (obs) => base.beliefs(obs),
    card: (obs) => base.card(obs),
  };
}

/** Seña layers that aren't `senaLayer` params: name -> factory. */
const LAYER_KINDS: Record<string, (params: Params) => SenaLayer> = {
  oracle: oracleLayer,
  "oracle-beliefs": (params) => oracleLayer({ ...params, lean: 0 }),
  "oracle-cards": (params) => oracleLayer({ ...params, share: 0 }),
  "oracle-lean12": (params) => oracleLayer({ ...params, oracle_lean_rank: 12 }),
  "oracle-nolean": (params) => oracleLayer({ ...params, lean: 0 }),
  "oracle-coarse-rank": (params) => oracleLayer({ ...params, lean: 0, oracle_min_rank: 10 }),
  "oracle-coarse-tanto": (params) => oracleLayer({ ...params, lean: 0, oracle_coarse_tanto: 1 }),
  clique: cliqueLayer,
  live: liveLayer,
  "live-all": (params) => liveLayer({ ...params, show: 3 }),
  "live-nolean": (params) => liveLayer({ ...params, lean: 0 }),
  "clique-norelay": (params) => cliqueLayer({ ...params, relay: 0 }),
  "clique-nolean": (params) => cliqueLayer({ ...params, lean: 0 }),
};

/** Every seña layer by name: the `senaLayer` presets and the other kinds. */
export function layerNames(): string[] {
  return [...Object.keys(LAYERS), ...Object.keys(LAYER_KINDS)];
}

/** A seña layer by name; `params` override the preset's. */
export function layerOf(layer: string, params: Params): SenaLayer {
  if (LAYER_KINDS[layer]) return LAYER_KINDS[layer](params);
  if (!(layer in LAYERS)) throw new Error(`unknown seña layer: ${layer}`);
  return senaLayer({ ...(LAYERS[layer] as Params), ...params });
}

function composed(core: string, layer: string, params: Params): TeamBot {
  const make = CORES.get(core);
  if (!make) throw new Error(`unknown team core: ${core}`);
  return compose(make(params), layerOf(layer, params), core);
}

registerTeam("composed", (params) =>
  composed(String(params.core ?? "team-local"), String(params.layer ?? "socio"), params),
);
registerTeam("team-random", (params) => composed("team-random", "alone", params));
registerTeam("team-local", (params) => composed("team-local", "alone", params));
registerTeam("socio", (params) => composed("team-local", "socio", params));
