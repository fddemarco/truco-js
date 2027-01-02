/** How a steal the house table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import { MAX_PLAYERS, MIN_PLAYERS, TARGETS } from "./types";

const hands = (n: unknown) =>
  Number(n) === 1 ? t("house.target.one") : t("house.target.many", { n: Number(n) });

export const HOUSE = cardGame<Schemas["HouseRoomOptions"]>({
  id: "house",
  path: "/api/house",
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
      label: "house.target",
      hint: () => t("house.targetHint"),
      fact: hands,
    },
    HINTS,
  ],
  bots: levelGroups,
  sharesDevice: true,
});

export default HOUSE;
