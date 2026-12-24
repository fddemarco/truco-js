/** The back of the Spanish cards: the player's, from the shop, or the deck's own. */
import { CARD_BACK } from "$lib/cards";
import { usedBack } from "$lib/shop/purse.svelte";

export const cardBack = (): string => usedBack()?.src ?? CARD_BACK;
/** The look's own back (lib/look/arcade.css) takes this class's place; one that was bought stays. */
export const backClass = (): string => (usedBack() ? "" : "card-back");
