/**
 * Escoba's browser bots at the table: the host's browser plays a bot seat from that seat's
 * view (`$lib/table/seatBots`), turned into the bots' `Obs` (the lifted cards and the last taker
 * are in every view: they were lifted face up). The bot is the roster's by name.
 */
import { api } from "$lib/api/client";
import { cardId, type SuitName } from "$lib/bots/sim/cards";
import { log } from "$lib/log";
import type { HostedBot, SeatBotPlayer } from "$lib/table/seatBots";
import { specIn } from "$lib/table/roster";
import { Rng, mix } from "@juegos/lab/rng";
import type { Move } from "../sim/game";
import type { Card, EscobaView } from "../types";
import { BASELINES, build, type Bot, type Obs } from "./bots";
import { ROSTER } from "./roster";

const id = (c: Card) => cardId(c.number, c.suit as SuitName);
const ids = (cards: readonly Card[]) => cards.map(id);

/** What the view's seat knows, as the bots see it. */
export function observeView(v: EscobaView): Obs {
  const me = v.me ?? 0;
  const legal: Move[] = v.moves.map((m) => ({ card: id(m.card), take: ids(m.take) }));
  return {
    seating: { players: v.seats.length, teams: v.teams },
    seat: me,
    dealer: v.dealer ?? 0,
    hand: ids(v.my_cards),
    table: ids(v.table),
    legal,
    lifted: v.lifted.map(ids),
    escobas: [...v.escobas],
    stock: v.stock,
    holding: v.seats.map((s) => s.cards),
    lastTaker: v.last_taker ?? -1,
    score: [...v.score],
    target: v.target,
  };
}

const bots = new Map<string, Bot>();
function botFor(name: string): Bot {
  let bot = bots.get(name);
  if (!bot) {
    bot = build(specIn(ROSTER, name) ?? BASELINES[name] ?? BASELINES.dificil);
    bots.set(name, bot);
  }
  return bot;
}

/** The move the bot picks in this view: an index into `view.moves`. */
export function decide(view: EscobaView, name: string): number {
  const seed = mix(view.version, view.me ?? 0, ...[...view.id].map((c) => c.charCodeAt(0)));
  const i = botFor(name).decide(observeView(view), new Rng(seed));
  return view.moves[i] ? i : 0;
}

export const playEscoba: SeatBotPlayer<EscobaView> = async (view: EscobaView, bot: HostedBot) => {
  if (!view.moves.length) return null;
  let i = 0;
  try {
    i = decide(view, bot.name);
  } catch (e) {
    log.warn("escoba.bot_failed", { bot: bot.name, error: String(e) });
  }
  const move = view.moves[i];
  const res = await api.POST("/api/escoba/{game_id}/play", {
    params: { path: { game_id: view.id }, header: { "X-Seat-Token": bot.token } },
    body: {
      card: move.card as EscobaCardBody,
      take: move.take as EscobaCardBody[],
    },
  });
  return (res.data as EscobaView | undefined) ?? null;
};

type EscobaCardBody = { number: number; suit: "espada" | "basto" | "oro" | "copa" };
