/**
 * UI language. Game terms (mano, envido, truco, pica-pica...) stay in Spanish in every locale.
 * Messages live in ./messages/ (es.ts is the source of the keys, en.ts follows it).
 */
import { en } from "./messages/en";
import { es, type MessageKey } from "./messages/es";

export type Locale = "es" | "en";
export const LOCALES: Locale[] = ["es", "en"];

const STORAGE_KEY = "locale";

export type { MessageKey };

const messages: Record<Locale, Record<MessageKey, string>> = { es, en };

function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}

function storedLocale(): Locale {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (isLocale(value)) return value;
  } catch {
    // Storage unavailable: fall back to the default.
  }
  return "es";
}

export const i18n = $state({ locale: storedLocale() });

export function setLocale(locale: Locale): void {
  i18n.locale = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Not persisted; the choice still applies to this session.
  }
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
