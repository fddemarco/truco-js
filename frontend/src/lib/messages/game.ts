/** A game's own texts, in `lib/<id>/messages.ts`; ../i18n.svelte.ts puts them with the shared ones. */
import type { Locale } from "$lib/i18n.svelte";

type Texts<K extends string> = Record<K, string>;

/** Spanish gives the keys, and English has to have the same. */
export const gameMessages = <K extends string>(messages: {
  es: Texts<K>;
  en: Texts<NoInfer<K>>;
}): Record<Locale, Texts<K>> => messages;

/** What a game adds to `GameMessages`, for `t` to know its keys. */
export type Keys<M extends { es: object }> = Texts<keyof M["es"] & string>;

declare global {
  /** The texts of every game: each one's messages.ts adds its own. */
  interface GameMessages {}
}
