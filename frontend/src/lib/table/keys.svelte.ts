/**
 * The keys of a table: what each does is the game's, and the rest is the same at all of them. They
 * are written on their buttons (Key.svelte) on a computer, and Tab hides them or brings them back.
 */
import { appScreen } from "$lib/screen.svelte";
import { profile, updateProfile } from "$lib/profile.svelte";

/** Whether the keys are written on their buttons. */
export const keysShown = (): boolean => profile.keyHints && appScreen.keys;

/** By the letter or the name of the key, in small letters: "r", " ", "enter", "arrowleft". */
export type TableKeys = Record<string, (() => void) | undefined>;

/** Typing, or something open over the table: its keys are not the table's. */
const elsewhere = (on: HTMLElement | null) =>
  !!on?.closest("dialog, [role=dialog], [role=menu], input, textarea, select");

/** A `keydown` for the window. Space and Enter on a button are that button's. */
export const tableKeys =
  (keys: () => TableKeys) =>
  (e: KeyboardEvent): void => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const on = e.target instanceof HTMLElement ? e.target : null;
    if (elsewhere(on)) return;
    const key = e.key.toLowerCase();
    if (key === "tab" && appScreen.keys && !on?.closest("button, a")) {
      e.preventDefault();
      if (!e.repeat) updateProfile({ keyHints: !profile.keyHints });
      return;
    }
    if ((key === " " || key === "enter") && on?.closest("button, a")) return;
    const act = keys()[key];
    if (!act) return;
    e.preventDefault();
    if (!e.repeat) act();
  };
