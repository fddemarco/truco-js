/** How a dominó table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import { FORMATS, TARGETS, type DominoFormat } from "./types";

export const DOMINO = cardGame<Schemas["DominoOptions"]>({
  id: "domino",
  path: "/api/domino",
  size: {
    key: "format",
    values: FORMATS.map((f) => f.id),
    start: "heads_up",
    name: (format) => t(`domino.size.${format as DominoFormat}`),
  },
  places: ({ format }) => FORMATS.find((f) => f.id === format)?.players ?? 2,
  teams: ({ format }) => format === "pairs",
  title: ({ format }) => t(`domino.format.${format ?? "heads_up"}`),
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
  bots: levelGroups,
  sharesDevice: true,
});

export default DOMINO;
