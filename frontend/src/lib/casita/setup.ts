/** How a casita robada table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import { MAX_PLAYERS, MIN_PLAYERS, TARGETS } from "./types";

const hands = (n: unknown) =>
  Number(n) === 1 ? t("casita.target.one") : t("casita.target.many", { n: Number(n) });

export const CASITA = cardGame<Schemas["CasitaRoomOptions"]>({
  id: "casita",
  name: "casita robada",
  path: "/api/casita",
  size: {
    key: "players",
    values: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i),
    start: 2,
  },
  places: ({ players }) => players ?? 2,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 2 }),
  options: [
    {
      key: "target",
      values: TARGETS,
      start: 1,
      label: "casita.target",
      hint: () => t("casita.targetHint"),
      fact: hands,
    },
    HINTS,
  ],
  party: null,
  bots: levelGroups,
  sharesDevice: true,
});

export default CASITA;
