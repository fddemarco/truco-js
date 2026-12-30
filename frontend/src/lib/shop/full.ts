/** What only Ignitro completo brings, for whoever offers it. */
import { brings, ITEMS } from "./items";
import { FULL } from "./products";

export const ONLY = ITEMS.filter((item) => item.price === null && brings(FULL, item));
