/** How a dominó table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import { FORMATS, TARGETS, type DominoFormat } from "./types";

export const DOMINO = cardGame<Schemas["DominoOptions"]>({
  id: "domino",
  name: "dominó",
  path: "/api/domino",
  size: {
    key: "format",
    values: FORMATS.map((f) => f.id),
    start: "mano_a_mano",
    name: (format) => t(`domino.size.${format as DominoFormat}`),
  },
  places: ({ format }) => FORMATS.find((f) => f.id === format)?.players ?? 2,
  teams: ({ format }) => format === "parejas",
  title: ({ format }) => t(`domino.format.${format ?? "mano_a_mano"}`),
  options: [
    {
      key: "target",
      values: TARGETS,
      start: 100,
      label: "setup.target",
      fact: (target) => t("setup.to", { target: Number(target) }),
    },
    HINTS,
  ],
  party: null,
  bots: levelGroups,
  sharesDevice: true,
});

export default DOMINO;
