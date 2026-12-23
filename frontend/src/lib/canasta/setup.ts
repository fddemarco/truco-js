/** How a canasta table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import { FORMATS, TARGETS, type CanastaFormat } from "./types";

export const CANASTA = cardGame<Schemas["CanastaOptions"]>({
  id: "canasta",
  name: "canasta",
  path: "/api/canasta",
  size: {
    key: "format",
    values: FORMATS.map((f) => f.id),
    start: "parejas",
    name: (format) => t(`canasta.size.${format as CanastaFormat}`),
  },
  places: ({ format }) => FORMATS.find((f) => f.id === format)?.players ?? 4,
  teams: ({ format }) => format === "parejas",
  title: ({ format }) => t(`canasta.format.${format ?? "parejas"}`),
  options: [
    {
      key: "target",
      values: TARGETS,
      start: 5000,
      label: "setup.target",
      hint: () => t("canasta.targetHint"),
      fact: (target) => t("setup.to", { target: Number(target) }),
    },
    HINTS,
  ],
  party: null,
  bots: levelGroups,
  sharesDevice: true,
});

export default CANASTA;
