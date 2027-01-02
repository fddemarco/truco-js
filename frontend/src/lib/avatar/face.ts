/**
 * In the app for phones, an avatar's signal is only the part of the face that changes
 * (scripts/shrink-app.mjs), so its picture is shown over the neutral face: this is the style that
 * puts it behind. The website's signals are whole, and need nothing.
 */
import { IN_APP } from "$lib/flags";
import { avatarSrc, type Character } from "./avatar";

/** For the `<img>` that shows `src`, one of `character`'s faces. */
export function behind(character: Character, src: string, inApp = IN_APP): string | undefined {
  const base = avatarSrc(character);
  if (!inApp || src === base) return undefined;
  return `background-image: url("${base}"); background-size: 100% 100%`;
}
