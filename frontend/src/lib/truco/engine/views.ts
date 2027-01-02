/** What each one sees of a truco table: `GameView`, as the API gives it. */
import type { ChainSetup, GameView, SeatView, StepView } from "$lib/api/client";
import type { Step } from "$lib/local/game/platform";
import { tally } from "./calls.ts";
import type { Contest } from "./contest";
import { lowerHalfMax } from "./scoring.ts";
import { across, numberOf, seatsAcross, teamOf } from "./seats.ts";
import type { TrucoTable } from "./session";
import { facts, summaries } from "./stats.ts";

export const MAX_EVENTS = 40;
/** How long a signal stays in the views after it ended. */
const SIGNAL_VISIBLE_MS = 6000;

/** The table as it is now for seat `me`; null: somebody who only watches. */
export function buildView(
  game: TrucoTable,
  me: number | null,
  look: number | null,
  now: number,
): GameView {
  const { match, config, contest, seats } = game;
  const { scoring } = config;
  const { hand, result } = match;
  const view: GameView = {
    id: game.id,
    game: game.game,
    mode: config.mode,
    format: config.format,
    version: game.version,
    server_ms: now,
    started: game.started,
    seats: seats.map((_, seat) => seatView(game, seat, contest, now)),
    team_names: [...game.teamNames],
    score: [...match.score],
    target: scoring.target,
    lower_half_max: lowerHalfMax(scoring),
    hand_number: match.history.length + (hand ? 1 : 0),
    hand_kind: game.started ? match.handKind : null,
    dealer: match.dealer,
    phase: hand?.phase ?? null,
    to_act: hand?.toAct ?? null,
    can_deal: game.canDeal,
    deal_at: game.dealAt,
    lobby_until: null,
    ended: null,
    result: result && { kind: result.kind, winner: result.winner },
    events: game.events.slice(-MAX_EVENTS),
    me,
    rules: {
      falta: scoring.falta,
      flor: scoring.flor,
      early_fold: scoring.early_fold,
      pica_pica: scoring.pica_pica,
      own_points: scoring.chains.map((c): ChainSetup => ({ ...c })),
    },
    ...onTable(contest, hand !== null, now),
    looks:
      config.mode === "interactive" && seats.length > 2
        ? seats.map((s) => (s.kind === "human" ? s.look : null))
        : [],
    stats: result ? facts(game.stats, result.winner) : [],
    player_stats: result
      ? summaries(
          game.stats,
          match.history.map((h) => h.points),
        )
      : [],
    my_cards: [],
    my_tally: null,
    actions: [],
    signals_seen: [],
    step: -1,
    steps: [],
    base: null,
  };
  if (me === null) {
    view.signals = []; // they tell about cards (14.4), and who watches sees none
    return view;
  }
  const n = seats.length;
  // One against one the rival is across; else whoever the camera is on.
  const watched = look !== null && seatsAcross(me, n).includes(look) ? look : across(me, n);
  view.signals = view.signals.filter((s) => s.seat === me || s.seat === watched);
  view.my_cards = game.cardsOf(me);
  if (game.started && !game.ended) view.actions = match.actionsFor(me);
  if (contest?.seats.includes(me)) {
    view.my_tally = tally(contest.dealt.get(me)!);
    view.signals_seen = contest.signalsSeen(me);
  }
  return view;
}

type OnTable = Pick<
  GameView,
  | "opener"
  | "last"
  | "duel"
  | "rounds"
  | "results"
  | "pending"
  | "flor"
  | "envido_calls"
  | "truco_level"
  | "truco_accepted"
  | "last_seats"
  | "envido"
  | "declarations"
  | "signals"
>;

/** The hand or the duel being played, or the last one. Signals are only live. */
function onTable(contest: Contest | null, live: boolean, now: number): OnTable {
  if (!contest)
    return {
      opener: null,
      last: null,
      duel: null,
      rounds: [],
      results: [],
      pending: [],
      flor: null,
      envido_calls: [],
      truco_level: 0,
      truco_accepted: 0,
      last_seats: [null, null],
      envido: null,
      declarations: {},
      signals: [],
    };
  const { seats, flor, envido, truco } = contest;
  const pending: OnTable["pending"] = contest.pending.map(
    ({ family, chanter, in_turn, irregular }) => ({ family, chanter, in_turn, irregular }),
  );
  // Last: the flor is answered before any other call.
  if (flor && flor.chanter !== null)
    pending.push({ family: "flor", chanter: flor.chanter, in_turn: true, irregular: false });
  const visible = contest.signalEvents.filter(
    (e) => e.start_ms + e.duration_ms >= now - SIGNAL_VISIBLE_MS,
  );
  return {
    opener: contest.opener,
    last: seats.at(-1)!,
    duel: contest.picaPica ? [...seats] : null,
    rounds: contest.rounds.map((round) => round.map(([seat, card]) => ({ seat, card }))),
    results: [...contest.results],
    pending,
    flor: flor && {
      sung: [...flor.sung],
      calls: [...flor.calls],
      results: flor.results.map(({ chanter: _, ...result }) => result),
    },
    envido_calls: [...contest.envidoCalls],
    truco_level: truco.level,
    truco_accepted: truco.accepted,
    last_seats: [0, 1].map((team) => seats.findLast((s) => teamOf(s) === team) ?? null),
    envido: envido && {
      calls: [...envido.calls],
      accepted: envido.accepted,
      team: envido.team,
      points: envido.points,
      winner_seat: envido.winner_seat,
      tallies: Object.fromEntries(envido.tallies),
    },
    declarations: Object.fromEntries(contest.declaration?.declared ?? []),
    signals: live ? visible : [],
  };
}

function seatView(game: TrucoTable, seat: number, contest: Contest | null, now: number): SeatView {
  const s = game.seats[seat];
  const inPlay = contest?.seats.includes(seat) ?? false;
  return {
    seat,
    team: teamOf(seat),
    number: numberOf(seat, game.seats.length),
    name: s.name,
    character: s.character,
    marker: s.marker,
    kind: s.kind,
    joined: s.kind === "bot" || s.token !== null,
    online: game.online(seat, now),
    forfeit_at: null,
    in_play: inPlay,
    active: inPlay && contest!.active.has(seat),
    cards_left: game.cardsOf(seat).length,
    shown: contest?.shown.has(seat) ? [...contest.dealt.get(seat)!] : [],
    played: game.played(seat),
  };
}

export const toStepView = (step: Step<GameView>, me: number | null): StepView => ({
  index: step.index,
  seat: step.seat,
  events: step.events,
  view: step.views.get(me)!,
});
