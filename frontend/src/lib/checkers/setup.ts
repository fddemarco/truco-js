/** How a checkers table is set up ($lib/setup). */
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import type { Capture, CheckersOptions } from "./types";

export default cardGame<CheckersOptions>({
  id: "checkers",
  path: "/api/checkers",
  // Always two: what stays in sight is what happens to who doesn't take.
  size: {
    key: "capture",
    values: ["mandatory", "huff"],
    start: "mandatory",
    label: "checkers.capture",
    name: (capture) => t(`checkers.capture.${capture as Capture}`),
    hint: (capture) => t(`checkers.captureHint.${capture as Capture}`),
  },
  places: () => 2,
  title: ({ capture }) => t(`checkers.capture.${capture ?? "mandatory"}`),
  options: [HINTS],
  bots: levelGroups,
  sharesDevice: true,
});
