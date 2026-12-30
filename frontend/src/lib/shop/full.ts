/** What Ignitro completo brings, for whoever offers it. */
import { brings, ITEMS, type Kind } from "./items";
import { FULL } from "./products";

const things = ITEMS.filter((item) => brings(FULL, item));
const count = (kind: Kind) => things.filter((item) => item.kind === kind).length;

/** What nothing else brings. */
export const ONLY = things.filter((item) => item.price === null);
export const PETS = count("pet");
export const BACKS = count("back");
