/**
 * The chat stickers' packs (docs/adr/2026-12-27-stickers-are-files-of-the-app.md). What each has is
 * in static/stickers/packs.json, made with the pictures by `pnpm gen-stickers`: Android reads the
 * same file.
 */
import telegram from "./telegram.json";

export interface Pack {
  /** It never changes: WhatsApp knows by it who has the pack. */
  id: string;
  name: string;
  animated: boolean;
  version: string;
  /** The few that the page shows. */
  shown: string[];
  stickers: { file: string; emojis: string[]; text: string }[];
}

export async function loadPacks(get: typeof fetch): Promise<Pack[]> {
  const res = await get("/stickers/packs.json");
  if (!res.ok) throw new Error(`the stickers: ${res.status}`);
  return res.json();
}

export const pictureOf = (pack: Pack, file: string) => `/stickers/${pack.id}/${file}`;

/**
 * Its public link in Telegram, whose rules ask for one instead of each player importing the pack.
 * Null until it is uploaded (tools/stickers/telegram.py writes its name in telegram.json).
 */
export function telegramLink(pack: Pack): string | null {
  const name = (telegram as Record<string, string>)[pack.id];
  return name ? `https://t.me/addstickers/${name}` : null;
}
