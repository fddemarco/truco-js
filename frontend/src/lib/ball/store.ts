/** What the cup game keeps on this device: the game being played, the records, the options. */
import { flags } from "$lib/flags";
import { soloSave } from "$lib/solo/save";
import { DEFAULTS, parseGame, parseOptions, parseRecords } from "./game";
import type { Game, Options, Records } from "./game";

export const gameSave = soloSave<Game>("ball", parseGame);
export const recordsSave = soloSave<Records>("ball", parseRecords, "records");
export const optionsSave = soloSave<Options>("ball", parseOptions, "options");

export function loadOptions(): Options {
  const last = optionsSave.load() ?? DEFAULTS;
  return { ...last, party: last.party && flags.party };
}
