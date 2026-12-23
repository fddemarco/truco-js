/** How a backgammon table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import { TARGETS } from "./types";

export const BACKGAMMON = cardGame<Schemas["BackgammonOptions"]>({
  id: "backgammon",
  name: "backgammon",
  path: "/api/backgammon",
  // Always two: what stays in sight is how long the partido is.
  size: {
    key: "target",
    values: TARGETS,
    start: 3,
    label: "setup.target",
    name: (target) => String(target),
    hint: (target) =>
      t(target === 1 ? "backgammon.targetHint.one" : "backgammon.targetHint", {
        n: Number(target),
      }),
  },
  places: () => 2,
  title: ({ target }) => t("setup.to", { target: target ?? 3 }),
  options: [
    {
      key: "cubo",
      values: [false, true],
      start: false,
      label: "backgammon.cubo",
      hint: () => t("backgammon.cuboHint"),
      fact: (on) => (on ? t("backgammon.cuboFact") : null),
    },
    HINTS,
  ],
  party: null,
  bots: levelGroups,
  sharesDevice: true,
});

export default BACKGAMMON;
