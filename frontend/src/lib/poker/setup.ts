/** How a poker table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import { chips } from "./text";
import { MAX_PLAYERS, MIN_PLAYERS, PACES, STACKS } from "./types";

type Pace = (typeof PACES)[number];

export const POKER = cardGame<Schemas["PokerRoomOptions"]>({
  id: "poker",
  name: "póker",
  path: "/api/poker",
  size: {
    key: "players",
    values: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i),
    start: 4,
  },
  places: ({ players }) => players ?? 4,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 4 }),
  options: [
    {
      key: "stack",
      values: STACKS,
      start: 1000,
      label: "poker.stack",
      hint: () => t("poker.stackHint"),
      name: (n) => chips(Number(n)),
      fact: (n) => t("poker.stackFact", { n: chips(Number(n)) }),
    },
    {
      key: "pace",
      values: PACES,
      start: 8,
      label: "poker.pace",
      hint: (pace) => t("poker.paceHint", { n: Number(pace) }),
      name: (pace) => t(`poker.pace.${pace as Pace}`),
      fact: (pace) => (pace === 8 ? null : t(`poker.paceFact.${pace as Exclude<Pace, 8>}`)),
    },
    HINTS,
  ],
  party: null,
  bots: levelGroups,
  sharesDevice: true,
});

export default POKER;
