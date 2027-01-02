/**
 * The pictures and the sounds of the app, to see and hear them in /dev: whatever is in `static/`
 * when it is built (`mediaFiles` in vite.config.ts), so nothing has to be added to a list.
 */
import { artUrl } from "$lib/art";

declare const __MEDIA__: string[];

export type Kind = "images" | "sounds";
/** The files of a kind, by folder: `{ "avatars/rock": ["avatars/rock/neutral.webp", ...] }`. */
export type Folders = Record<string, string[]>;

export function foldersOf(kind: Kind, files: readonly string[] = __MEDIA__): Folders {
  const folders: Folders = {};
  for (const file of files) {
    if (file.endsWith(".ogg") !== (kind === "sounds")) continue;
    const folder = file.includes("/") ? file.slice(0, file.lastIndexOf("/")) : "/";
    (folders[folder] ??= []).push(file);
  }
  return folders;
}

export const nameOf = (file: string): string => file.slice(file.lastIndexOf("/") + 1);

/** The cards and the avatars are kept a year by browsers: their addresses say which art it is. */
export const urlOf = (file: string): string =>
  /^(avatars|cards)\//.test(file) ? artUrl(`/${file}`) : `/${file}`;
