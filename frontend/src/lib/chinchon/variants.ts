/**
 * The two games played at chinchón's table: chinchón and conga (docs/adr/0018). The view's
 * `game` says which; this is what the table says or shows differently for each.
 */
import type { MessageKey } from "$lib/i18n.svelte";
import { CONGA_GUIDE } from "$lib/conga/guide";
import congaEn from "$lib/conga/rules/en.md?raw";
import congaEs from "$lib/conga/rules/es.md?raw";
import type { Guide } from "$lib/guide/guide";
import { CHINCHON_GUIDE } from "./guide";
import rulesEn from "./rules/en.md?raw";
import rulesEs from "./rules/es.md?raw";
import type { Card, ChinchonView } from "./types";

export type ChinchonGame = "chinchon" | "conga";

export interface Variant {
  /** As an invitation says it. */
  name: string;
  home: string;
  guide: Guide;
  rules: { es: string; en: string };
  /** The seven-card escalera that wins the partida: its button, and its line once cut. */
  cut: MessageKey;
  won: MessageKey;
  /** Whether a plain card is the comodín. */
  wild(card: Card, view: Pick<ChinchonView, "deck">): boolean;
}

export const VARIANTS: Record<ChinchonGame, Variant> = {
  chinchon: {
    name: "chinchón",
    home: "/chinchon",
    guide: CHINCHON_GUIDE,
    rules: { es: rulesEs, en: rulesEn },
    cut: "chinchon.cutChinchon",
    won: "chinchon.ev.chinchon",
    wild: () => false,
  },
  conga: {
    name: "conga",
    home: "/conga",
    guide: CONGA_GUIDE,
    rules: { es: congaEs, en: congaEn },
    cut: "conga.cut",
    won: "conga.won",
    // The as de oros, but in the deck with two painted comodines (K1.1).
    wild: (card, { deck }) => deck !== 50 && card.number === 1 && card.suit === "oro",
  },
};

export const variantOf = (view: Pick<ChinchonView, "game">): Variant =>
  VARIANTS[view.game === "conga" ? "conga" : "chinchon"];
