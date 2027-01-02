/**
 * UI language. The calls of truco, pica-pica and a few games' names are the same in every locale
 * (docs/vocabulary.md); everything else is in the player's language.
 * The shared messages live in ./messages/ (es.ts is the source of the keys, en.ts follows it), and
 * a game's own in its folder (./<id>/messages.ts).
 */
import { en } from "./messages/en";
import { es, type SharedKey } from "./messages/es";

export type Locale = "es" | "en";
export const LOCALES: Locale[] = ["es", "en"];
/** Each language's name in itself, as a language picker shows it. */
export const LOCALE_NAMES: Record<Locale, string> = { es: "Español", en: "English" };

const STORAGE_KEY = "locale";

export type MessageKey = SharedKey | keyof GameMessages;
type Messages = Record<Locale, Record<MessageKey, string>>;

const games = Object.values(
  import.meta.glob<Messages>("./*/messages.ts", { eager: true, import: "default" }),
);
const messages = {
  es: Object.assign({}, es, ...games.map((g) => g.es)),
  en: Object.assign({}, en, ...games.map((g) => g.en)),
} as Messages;

function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}

/**
 * The first of the browser's preferred languages (`navigator.languages`, which follows the
 * system's language unless the player changed it in the browser) that the app speaks, by its
 * primary subtag (`es-AR` is `es`). Spanish when none is: the app's own language.
 */
export function preferredLocale(languages: readonly string[]): Locale {
  for (const tag of languages) {
    const primary = tag.toLowerCase().split("-")[0];
    if (isLocale(primary)) return primary;
  }
  return "es";
}

function browserLanguages(): readonly string[] {
  if (typeof navigator === "undefined") return [];
  return navigator.languages?.length ? navigator.languages : [navigator.language ?? ""];
}

/** The player's own choice if they made one, else the browser's language. */
function initialLocale(): Locale {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (isLocale(value)) return value;
  } catch {
    // Storage unavailable: go by the browser.
  }
  return preferredLocale(browserLanguages());
}

export const i18n = $state({ locale: initialLocale() });

/** The player's choice: kept, so the browser's language no longer decides. */
export function setLocale(locale: Locale): void {
  i18n.locale = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Not persisted; the choice still applies to this session.
  }
}

/** Words in every language, kept with what they name: `inLocale` picks the player's. */
export type Label = Record<Locale, string>;
export const inLocale = <T>(label: Record<Locale, T>): T => label[i18n.locale];

/** A table of words by id that reads as the player's language: `NAMES.shark` follows `i18n.locale`. */
export function localized<K extends string>(words: Record<K, Label>): Readonly<Record<K, string>> {
  const out = {} as Record<K, string>;
  for (const key of Object.keys(words) as K[]) {
    Object.defineProperty(out, key, { enumerable: true, get: () => inLocale(words[key]) });
  }
  return out;
}

/** How many play a game: "2 a 6 jugadores", "4 jugadores", "1 jugador". */
export function playersText([min, max]: readonly [min: number, max: number]): string {
  if (min !== max) return t("hub.players", { min, max });
  return min === 1 ? t("hub.onePlayer") : t("hub.exactPlayers", { n: min });
}

/** For keys that come from the server (e.g. a stat's kind): only known ones get words. */
export function isMessageKey(key: string): key is MessageKey {
  return key in messages.es;
}

/** `t("game.turnOf", { name })` replaces `{name}` in the message. */
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  return messages[i18n.locale][key].replace(/\{(\w+)\}/g, (m, name) =>
    name in params ? String(params[name]) : m,
  );
}
