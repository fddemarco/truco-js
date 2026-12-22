/** What mahjong keeps on this device: the game being played, the records and the options. */
import { soloSave } from "$lib/solo/save";
import { parseGame, parseRecords, type Game, type Records } from "./game";
import { isLayoutId, type LayoutId } from "./layouts";

export interface Options {
  layout: LayoutId;
  /** Assisted mode: the tiles that can't be taken are dimmed. */
  assisted: boolean;
}

function parseOptions(raw: unknown): Options | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Partial<Options>;
  return isLayoutId(o.layout) ? { layout: o.layout, assisted: o.assisted !== false } : null;
}

export const gameSave = soloSave<Game>("mahjong", parseGame);
export const recordsSave = soloSave<Records>("mahjong", parseRecords, "records");
export const optionsSave = soloSave<Options>("mahjong", parseOptions, "options");

/** The first game's layout: one that fits the screen, upright on a phone. */
export function defaultLayout(): LayoutId {
  const upright = typeof matchMedia === "function" && matchMedia("(orientation: portrait)").matches;
  return upright ? "sol" : "tortuga";
}

export const loadOptions = (): Options =>
  optionsSave.load() ?? { layout: defaultLayout(), assisted: true };
