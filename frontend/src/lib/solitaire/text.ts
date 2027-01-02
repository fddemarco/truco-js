/** The solitaire in words: cards, times and what a hint says. */
import { cardName } from "$lib/cardText";
import { type Suit } from "$lib/cards";
import { t } from "$lib/i18n.svelte";
import { face, taken, type Card, type State } from "./game";
import type { Hint } from "./session.svelte";

export function cardText(card: Card): string {
  const { number, suit } = face(card);
  return cardName(number, suit);
}

export function hintText(hint: Hint, state: State): string {
  if (hint.kind !== "move") return t(`solitaire.hint.${hint.kind}`);
  const { move } = hint;
  if (move.kind === "draw")
    return t(state.stock.length ? "solitaire.hint.draw" : "solitaire.hint.recycle");
  const card = cardText(taken(state, move.source)[0]);
  if (move.target.to === "pile") return t("solitaire.hint.pile", { card });
  const on = state.columns[move.target.column].cards.at(-1);
  return on === undefined
    ? t("solitaire.hint.empty", { card })
    : t("solitaire.hint.column", { card, on: cardText(on) });
}
