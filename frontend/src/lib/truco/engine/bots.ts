/**
 * The engine's own bots: each plays by its cards and the ones on the table, with no eye on its
 * partners. They fill a table, and they make the moves that the page's bots can't (`lib/bots`), such
 * as a flor or declaring the envido.
 *
 * They stay within the rules in the interactive mode too: they sing nothing out of turn or
 * irregular, declare their real tally, object to irregular calls and accept an apology.
 */
import type { BotPreset, BotSettings } from "$lib/api/client";
import { choice, luck } from "../../local/game/luck.ts";
import { act, declare, play, sameAction, type Action } from "./actions.ts";
import {
  ENVIDO_CALLS,
  florValue,
  isEnvido,
  isTruco,
  tally,
  TRUCO_CALLS,
  type EnvidoCall,
} from "./calls.ts";
import { bestRank, DECK, envidoValue, has, rank, SUITS, type Card } from "./cards.ts";
import type { Contest, Pending } from "./contest";
import { isPicaPica, type Hand } from "./match.ts";
import { handWinner, type Result } from "./rounds.ts";
import { byDifference, trucoNoQuiero } from "./scoring.ts";
import { other, teamOf } from "./seats.ts";

type Settings = Required<BotSettings>;
type Policy = Settings["envido_sing"];

const TIDY: Settings = {
  card_order: "strongest_first",
  envido_sing: "threshold",
  envido_sing_threshold: 27,
  envido_call: "envido",
  envido_accept: "threshold",
  envido_accept_threshold: 25,
  envido_raise_threshold: null,
  truco_sing: "threshold",
  truco_sing_threshold: 11,
  truco_accept: "threshold",
  truco_accept_threshold: 10,
  truco_raise_threshold: null,
  bluff: 0,
};
const preset = (key: string, name: string, settings: Partial<Settings>): BotPreset => ({
  key,
  name,
  settings: { ...TIDY, ...settings },
});
export const PRESETS: readonly BotPreset[] = [
  preset("tidy", "Prolijo", {}),
  preset("envido-lover", "Envidioso", {
    envido_sing: "always",
    envido_accept: "always",
    envido_raise_threshold: 28,
    truco_sing_threshold: 12,
    truco_accept_threshold: 11,
  }),
  preset("cautious", "Cauteloso", {
    card_order: "weakest_first",
    envido_sing: "never",
    envido_accept: "never",
    truco_sing_threshold: 13,
    truco_accept_threshold: 12,
  }),
  preset("bluffer", "Mentiroso", {
    card_order: "random",
    envido_sing_threshold: 21,
    envido_call: "real_envido",
    envido_accept_threshold: 22,
    truco_sing_threshold: 12,
    truco_accept_threshold: 8,
    truco_raise_threshold: 12,
    bluff: 0.5,
  }),
  preset("thrifty", "Ahorrativo", {
    card_order: "cheapest_winner",
    envido_sing_threshold: 28,
    envido_accept_threshold: 27,
    envido_raise_threshold: 31,
    truco_sing_threshold: 12,
    truco_raise_threshold: 13,
  }),
];

const decide = (policy: Policy, value: number, threshold: number): boolean =>
  policy === "always" || (policy === "threshold" && value >= threshold);
const reaches = (value: number, threshold: number | null): boolean =>
  threshold !== null && value >= threshold;

/** The move of whoever the hand waits for. */
export function chooseAction(hand: Hand, settings: Settings, seat: number): Action {
  const contest = isPicaPica(hand) ? hand.current : hand;
  const legal = hand.actionsFor(seat);
  const can = (kind: Action["kind"]) => legal.some((a) => a.kind === kind);
  const own = tally(contest.dealt.get(seat)!);
  if (contest.florTurn === seat) return chooseFlor(contest, seat, settings, can);
  if (contest.phase === "declaring") {
    const beaten = can("son_buenas") && !contest.declaration!.beats(seat, own);
    return beaten ? act("son_buenas") : declare(own);
  }
  if (can("accept_apology")) return act("accept_apology");
  if (can("challenge")) return act("challenge");

  const team = teamOf(seat);
  const waiting = contest.pendingCall();
  const pending = waiting && teamOf(waiting.chanter) !== team ? waiting : null;
  const lost = isLost(contest, seat);
  const { level, holder } = contest.truco;
  // Only the next level, and with the right to it (12.1). Nobody raises a hand that all can see
  // is lost.
  const raises = !lost && (pending?.family === "truco" || level === 0 || holder === team);
  const sings = legal
    .map((a) => a.kind)
    .filter((kind) => isEnvido(kind) || (raises && kind === TRUCO_CALLS[level]));
  const action = choose(contest, seat, settings, sings, pending, own);
  const decided = knownAnswer(contest, seat, action, pending, lost);
  return (
    legal.find((a) => sameAction(a, decided)) ?? legal.find((a) => a.kind === "play") ?? legal[0]
  );
}

/** What the bot answers if it can tell how the call ends, whatever its settings. */
function knownAnswer(
  contest: Contest,
  seat: number,
  action: Action,
  pending: Pending | null,
  lost: boolean,
): Action {
  if (!pending) return action;
  const truco = pending.family === "truco";
  if (action.kind === "no_quiero" && (truco ? isWon : isEnvidoWon)(contest, seat))
    return act("quiero");
  if (action.kind === "quiero" && truco && lost && !refusingEndsTheMatch(contest, seat))
    return act("no_quiero");
  return action;
}

function choose(
  contest: Contest,
  seat: number,
  s: Settings,
  sings: Action["kind"][],
  pending: Pending | null,
  own: number,
): Action {
  const cards = contest.hands.get(seat)!;
  const best = bestRank(cards);
  const favourite = s.envido_call as EnvidoCall;
  const envido = [favourite, ...ENVIDO_CALLS].find((call) => sings.includes(call));
  const truco = sings.find(isTruco);
  const answer = (accept: boolean) => act(accept ? "quiero" : "no_quiero");

  if (pending?.family === "envido") {
    if (envido && reaches(own, s.envido_raise_threshold)) return act(envido);
    return answer(decide(s.envido_accept, own, s.envido_accept_threshold));
  }
  // Also with a truco to answer: the envido goes first (11.11).
  if (envido && decide(s.envido_sing, own, s.envido_sing_threshold)) return act(envido);
  if (pending) {
    if (truco && reaches(best, s.truco_raise_threshold)) return act(truco);
    return answer(decide(s.truco_accept, best, s.truco_accept_threshold));
  }
  if (truco) {
    const sing =
      truco === "truco"
        ? decide(s.truco_sing, best, s.truco_sing_threshold) ||
          (s.truco_sing === "threshold" && luck.rng.random() < s.bluff)
        : reaches(best, s.truco_raise_threshold);
    if (sing) return act(truco);
  }
  const table = contest.rounds.at(-1)!.map(([, card]) => card);
  return play(chooseCard(cards, table, s.card_order));
}

function chooseCard(cards: Card[], table: Card[], order: Settings["card_order"]): Card {
  const byRank = [...cards].sort((a, b) => rank(a) - rank(b));
  if (order === "random") return choice(luck.rng, cards);
  if (order === "weakest_first") return byRank[0];
  if (order === "strongest_first" || !table.length) return byRank.at(-1)!;
  // The cheapest that beats the table, or the worst one.
  return byRank.find((c) => rank(c) > bestRank(table)) ?? byRank[0];
}

// --- flor -------------------------------------------------------------------------------

// The chance of having the best flor from which each move pays. A no quiero gives 4 and a contraflor
// lost 6, so it takes a poor one not to play it; al resto may be the whole match.
const CONTRAFLOR = 0.4;
const ACCEPT_CONTRAFLOR = 0.3;
const AL_RESTO = 0.92;
const ACCEPT_AL_RESTO = 0.65;

function chooseFlor(
  contest: Contest,
  seat: number,
  settings: Settings,
  can: (kind: Action["kind"]) => boolean,
): Action {
  if (can("flor")) return act("flor");
  const chance = florChance(contest, seat);
  if (can("contraflor_al_resto") && chance >= AL_RESTO) return act("contraflor_al_resto");
  if (can("contraflor")) {
    const sings = chance >= CONTRAFLOR || luck.rng.random() < settings.bluff;
    return act(sings ? "contraflor" : "no_quiero");
  }
  const least = can("contraflor_al_resto") ? ACCEPT_CONTRAFLOR : ACCEPT_AL_RESTO;
  return act(chance >= least ? "quiero" : "no_quiero");
}

/** The chance that a flor beats a rival's, with any they could hold as likely. */
export function florChance(contest: Contest, seat: number): number {
  const held = contest.dealt.get(seat)!;
  const mine = florValue(held)!;
  const winsTies = seat === contest.opener;
  let won = 0;
  let total = 0;
  for (const suit of SUITS) {
    const unseen = DECK.filter((c) => c.suit === suit && !has(held, c));
    unseen.forEach((a, i) =>
      unseen.slice(i + 1).forEach((b, j) => {
        for (const c of unseen.slice(i + j + 2)) {
          const theirs = florValue([a, b, c])!;
          total += 1;
          if (mine > theirs || (mine === theirs && winsTies)) won += 1;
        }
      }),
    );
  }
  return won / total;
}

// --- when the hand is decided -----------------------------------------------------------------
// So that no bot bets on a hand it has lost, nor leaves one it has won
// (docs/adr/2026-12-28-bots-know-when-the-hand-is-decided.md). The page's have the same in
// `lib/bots/bots/decided.ts`.

/** The results with one more round, our best rank against theirs. */
const closed = (results: Result[], team: number, ours: number, theirs: number): Result[] => [
  ...results,
  ours === theirs ? null : ours > theirs ? team : other(team),
];

const onTable = (contest: Contest, team: number): number =>
  bestRank(contest.rounds.at(-1)!.flatMap(([s, card]) => (teamOf(s) === team ? [card] : [])));

function stillToPlay(contest: Contest, team: number): boolean {
  const played = contest.rounds.at(-1)!.map(([s]) => s);
  return [...contest.active].some((s) => teamOf(s) === team && !played.includes(s));
}

/** The three best ranks still to come out, but for the cards that are `known`. */
function unseenRanks(contest: Contest, known: readonly Card[] = []): number[] {
  const out = [...contest.rounds.flat().map(([, card]) => card), ...known];
  return DECK.filter((c) => !has(out, c))
    .map(rank)
    .sort((a, b) => b - a)
    .slice(0, 3);
}

/** Everybody at the table can tell: no card still to come out takes this round from the rivals. */
export function isLost(contest: Contest, seat: number): boolean {
  const team = teamOf(seat);
  const theirs = onTable(contest, other(team));
  if (contest.finished || !theirs) return false;
  const table = onTable(contest, team);
  const ours = stillToPlay(contest, team) ? Math.max(table, unseenRanks(contest)[0]) : table;
  const results = closed(contest.results, team, ours, theirs);
  return handWinner(results, teamOf(contest.opener)) === other(team);
}

/** Some way to play its cards wins against anything, with no help from its partners. */
export function isWon(contest: Contest, seat: number): boolean {
  if (contest.finished || !contest.active.has(seat)) return false;
  const team = teamOf(seat);
  const hand = contest.hands.get(seat)!;
  const mine = hand.map(rank);
  const played = contest.rounds.at(-1)!.some(([s]) => s === seat);
  return wins(contest.results, team, teamOf(contest.opener), {
    now: played ? [] : mine,
    later: played ? mine : [],
    ours: onTable(contest, team),
    theirs: onTable(contest, other(team)),
    rivalsLeft: stillToPlay(contest, other(team)),
    unseen: unseenRanks(contest, hand),
  });
}

interface Left {
  /** My ranks for this round, and the ones that wait for the next. */
  now: number[];
  later: number[];
  /** Each side's best on the table. */
  ours: number;
  theirs: number;
  rivalsLeft: boolean;
  /** Each of these beats me in one round only. */
  unseen: number[];
}

function wins(results: Result[], team: number, opener: number, left: Left): boolean {
  const { now, later, ours, theirs, rivalsLeft, unseen } = left;
  const without = (list: number[], at: number | null) => list.filter((_, i) => i !== at);
  const holds = (card: number | null, rival: number | null): boolean => {
    const best = card === null ? ours : Math.max(ours, now[card]);
    const against = rival === null ? theirs : Math.max(theirs, unseen[rival]);
    const after = closed(results, team, best, against);
    const winner = handWinner(after, opener);
    if (winner !== null) return winner === team;
    const rest = [...without(now, card), ...later];
    const next = { now: rest, later: [], ours: 0, theirs: 0, rivalsLeft: true };
    return (
      rest.length > 0 && wins(after, team, opener, { ...next, unseen: without(unseen, rival) })
    );
  };
  const cards = now.length ? [...now.keys()] : [null];
  const rivals = [...(rivalsLeft ? unseen.keys() : []), null];
  return cards.some((card) => rivals.every((rival) => holds(card, rival)));
}

/** Its tally beats any that a rival could hold. A tie goes to whoever is closer to the opener. */
export function isEnvidoWon(contest: Contest, seat: number): boolean {
  if (!contest.active.has(seat)) return false;
  const team = teamOf(seat);
  const played = contest.rounds.flat().flatMap(([s, c]) => (teamOf(s) === team ? [c] : []));
  const ours = [...contest.dealt.get(seat)!, ...played];
  const best = Math.max(
    ...SUITS.map((suit) => {
      const values = DECK.filter((c) => c.suit === suit && !has(ours, c))
        .map(envidoValue)
        .sort((a, b) => b - a);
      return values.length > 1 ? 20 + values[0] + values[1] : (values[0] ?? 0);
    }),
  );
  const mine = tally(contest.dealt.get(seat)!);
  const at = (s: number) => contest.seats.indexOf(s);
  const first = [...contest.active].every((s) => teamOf(s) === team || at(seat) < at(s));
  return mine > best || (mine === best && first);
}

/** A no quiero to the truco would give the rivals the match, so paying it loses no more. */
export function refusingEndsTheMatch(contest: Contest, seat: number): boolean {
  const { scoring } = contest.config;
  if (contest.picaPica && byDifference(scoring)) return false; // only the whole hand scores
  const points = trucoNoQuiero(scoring, contest.truco.calls);
  return contest.liveScores[other(teamOf(seat))] + points >= scoring.target;
}
