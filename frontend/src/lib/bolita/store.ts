/** What the cup game keeps on this device: the game being played, the records, the options. */
import { soloSave } from "$lib/solo/save";
import { DEFAULTS, parseGame, parseOptions, parseRecords } from "./game";
import type { Game, Options, Records } from "./game";

export const gameSave = soloSave<Game>("bolita", parseGame);
export const recordsSave = soloSave<Records>("bolita", parseRecords, "records");
export const optionsSave = soloSave<Options>("bolita", parseOptions, "options");

export const loadOptions = (): Options => optionsSave.load() ?? { ...DEFAULTS };
