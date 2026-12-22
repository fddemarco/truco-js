/** The solitario in words: cards, times and what a hint says. */
import { cardName, type Suit } from "$lib/cards";
import { t } from "$lib/i18n.svelte";
import { face, taken, type Card, type DeckSize, type State } from "./game";
import type { Hint } from "./session.svelte";

/** "5 de copas": card names are game terms, in Spanish in every language. */
export function cardText(card: Card, deck: DeckSize): string {
  const { number, suit } = face(card, deck);
  return cardName(number, suit);
}

export const suitText = (suit: Suit) => cardName(1, suit).replace("1 de ", "");

/** "4:07", or "1:02:09" past the hour. */
export function timeText(ms: number): string {
  const s = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  const [hours, minutes, seconds] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
  return hours ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

export function hintText(hint: Hint, state: State): string {
  if (hint.kind !== "move") return t(`solitario.hint.${hint.kind}`);
  const { move } = hint;
  if (move.kind === "draw")
    return t(state.stock.length ? "solitario.hint.draw" : "solitario.hint.recycle");
  const { deck } = state.options;
  const card = cardText(taken(state, move.source)[0], deck);
  if (move.target.to === "pile") return t("solitario.hint.pile", { card });
  const on = state.columns[move.target.column].cards.at(-1);
  return on === undefined
    ? t("solitario.hint.empty", { card })
    : t("solitario.hint.column", { card, on: cardText(on, deck) });
}
