/** How a burako table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import { FORMATS, TARGETS, type BurakoFormat } from "./types";

export const BURAKO = cardGame<Schemas["BurakoOptions"]>({
  id: "burako",
  name: "burako",
  path: "/api/burako",
  size: {
    key: "format",
    values: FORMATS.map((f) => f.id),
    start: "parejas",
    name: (format) => t(`burako.size.${format as BurakoFormat}`),
  },
  places: ({ format }) => FORMATS.find((f) => f.id === format)?.players ?? 4,
  teams: ({ format }) => format === "parejas",
  title: ({ format }) => t(`burako.format.${format ?? "parejas"}`),
  options: [
    {
      key: "target",
      values: TARGETS,
      start: 3000,
      label: "setup.target",
      hint: () => t("burako.targetHint"),
      fact: (target) => t("setup.to", { target: Number(target) }),
    },
    HINTS,
  ],
  party: null,
  bots: levelGroups,
  sharesDevice: true,
});

export default BURAKO;
