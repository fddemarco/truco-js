/**
 * Assisted mode's hints: what the champion (the strongest rated bot, `ROSTER[0]`) would play in
 * a player's own seat (`CHAMPION` in roster.ts).
 *
 * The advice needs only the seat's state in the sim's codes (`BotState`: own cards, the score
 * at the deal, every move, the points, the tantos said, the legal codes), the same state a
 * client-side bot gets. Where it comes from is the caller's business: `GET /api/games/{id}/sim`
 * today, an engine running in the browser tomorrow (`SeatStateSource`). The advisor rebuilds the
 * mano as a sim duel (hidden cards dealt to fit, as for the host's bots), asks the champion,
 * and `toGameAction` turns the code back into the table's move.
 */
import type { BotState, GameAction } from "$lib/api/client";
import { build, Observation, observe, type Bot } from "./bots/index.ts";
import { duelState, rebuild } from "./host.ts";
import { CHAMPION, type RatedBot } from "./roster.ts";
import * as A from "./sim/actions.ts";
import { NUMBERS, SUITS } from "./sim/cards.ts";
import { Rng } from "./sim/rng.ts";

/** A seat's state in the sim's codes, from wherever the game runs (null: not available). */
export type SeatStateSource = () => Promise<BotState | null>;

/** One player's advisor for a partido: the champion, with its memory of this rival. */
export class Advisor {
  private readonly bot: Bot;
  private readonly rng: Rng;
  private readonly asked = new Map<string, number | null>();

  constructor(bot: RatedBot = CHAMPION, seed = Date.now() >>> 0) {
    this.bot = build(bot.spec);
    this.bot.reset?.();
    this.rng = new Rng(seed);
  }

  /**
   * The champion's move for the seat whose turn it is in `s` (one of `s.legal`), or null when
   * there is nothing to suggest: not its turn, a table with partners, or a mano it can't
   * replay. The same state asked twice gets the same answer (and the bot sees it once).
   */
  suggest(state: BotState): number | null {
    const s = duelState(state);
    if (s.players !== 2 || s.to_act !== s.seat || !s.legal.length) return null;
    const key = `${s.version}:${s.seat}:${s.moves.length}`;
    const known = this.asked.get(key);
    if (known !== undefined) return known;
    const d = rebuild(s, this.rng);
    let action: number | null = null;
    if (d) {
      const a = this.bot.act(observe(d, s.seat, new Observation()), this.rng);
      if (s.legal.includes(a)) action = a;
    }
    if (this.asked.size > 64) this.asked.clear();
    this.asked.set(key, action);
    return action;
  }
}

const KINDS: Record<number, GameAction["kind"]> = {
  [A.ENVIDO]: "envido",
  [A.REAL_ENVIDO]: "real_envido",
  [A.FALTA_ENVIDO]: "falta_envido",
  [A.TRUCO]: "truco",
  [A.RETRUCO]: "retruco",
  [A.VALE_CUATRO]: "vale_cuatro",
  [A.QUIERO]: "quiero",
  [A.NO_QUIERO]: "no_quiero",
  [A.MAZO]: "me_voy_al_mazo",
};

/** The table's move with that sim code among `actions`, or null if none is legal now. */
export function toGameAction(code: number, actions: GameAction[]): GameAction | null {
  if (A.isPlay(code)) {
    const number = NUMBERS[code % 10];
    const suit = SUITS[Math.floor(code / 10)];
    return (
      actions.find(
        (a) => a.kind === "jugar" && a.card?.number === number && a.card.suit === suit,
      ) ?? null
    );
  }
  const kind = KINDS[code];
  return kind ? (actions.find((a) => a.kind === kind) ?? null) : null;
}
