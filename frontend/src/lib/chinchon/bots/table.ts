/**
 * Chinchón's browser bots at the table: the host's browser plays a bot seat from that seat's
 * view (`$lib/table/seatBots`), turned into the bots' `Obs` (the pozo and the cards others took
 * from it are in every view: they were seen). The bot is the roster's by name.
 */
import { api } from "$lib/api/client";
import { log } from "$lib/log";
import type { HostedBot, SeatBotPlayer } from "$lib/table/seatBots";
import { specIn } from "$lib/table/roster";
import { Rng, mix } from "@juegos/lab/rng";
import { DISCARD, DRAW, type Move } from "../sim/game";
import type { DeckSize } from "../sim/melds";
import type { Card, ChinchonView } from "../types";
import { BASELINES, build, type Bot, type Obs } from "./bots";
import { ROSTER } from "./roster";

const SUITS = ["espada", "basto", "oro", "copa"];

/** The sim's id of a card: suit x 12 + number - 1; 48 and 49 for the comodines. */
export const pieceId = (c: Card) =>
  c.suit === "comodin" ? 47 + c.number : SUITS.indexOf(c.suit) * 12 + c.number - 1;
const ids = (cards: readonly Card[]) => cards.map(pieceId);

/** What the view's seat knows, as the bots see it. */
export function observeView(v: ChinchonView): Obs {
  const legal: Move[] = v.moves.map((m) =>
    m.kind === "robar"
      ? { kind: "robar", source: m.source ?? "mazo" }
      : { kind: m.kind, card: pieceId(m.card!) },
  );
  return {
    config: {
      players: v.seats.length,
      deck: v.deck as DeckSize,
      limit: v.limit,
      menosDiez: v.menos_diez,
      reenganche: v.reenganche,
    },
    seat: v.me ?? 0,
    seats: v.seats.filter((s) => !s.out).map((s) => s.seat),
    phase: v.phase === "robar" ? DRAW : DISCARD,
    hand: ids(v.my_cards),
    pozo: ids(v.pozo_cards),
    known: v.known.map(ids),
    holding: v.seats.map((s) => s.cards),
    stock: v.stock,
    rebuilt: v.rebuilt,
    scores: [...v.score],
    legal,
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
export function decide(view: ChinchonView, name: string): number {
  const seed = mix(view.version, view.me ?? 0, ...[...view.id].map((c) => c.charCodeAt(0)));
  const i = botFor(name).decide(observeView(view), new Rng(seed));
  return view.moves[i] ? i : 0;
}

export const playChinchon: SeatBotPlayer<ChinchonView> = async (
  view: ChinchonView,
  bot: HostedBot,
) => {
  if (!view.moves.length) return null;
  let i = 0;
  try {
    i = decide(view, bot.name);
  } catch (e) {
    log.warn("chinchon.bot_failed", { bot: bot.name, error: String(e) });
  }
  const m = view.moves[i];
  const res = await api.POST("/api/chinchon/{game_id}/play", {
    params: { path: { game_id: view.id }, header: { "X-Seat-Token": bot.token } },
    body: { kind: m.kind, source: m.source, card: m.card } as ChinchonPlayBody,
  });
  return (res.data as ChinchonView | undefined) ?? null;
};

type ChinchonPlayBody = {
  kind: "robar" | "tirar" | "cortar";
  source?: "mazo" | "pozo" | null;
  card?: { number: number; suit: "espada" | "basto" | "oro" | "copa" | "comodin" } | null;
};
