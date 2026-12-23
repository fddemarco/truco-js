/** How a ludo table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelChoice } from "$lib/table/roster";
import { MAX_PLAYERS, MIN_PLAYERS } from "./types";

export const LUDO = cardGame<Schemas["LudoRoomOptions"]>({
  id: "ludo",
  name: "Ludo",
  path: "/api/ludo",
  size: {
    key: "players",
    values: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i),
    start: 2,
  },
  places: ({ players }) => players ?? 2,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 2 }),
  options: [
    {
      key: "fichas",
      values: [4, 2],
      start: 4,
      label: "ludo.fichas",
      hint: () => t("ludo.fichasHint"),
      name: (n) => t("ludo.fichasCount", { n: Number(n) }),
      fact: (n) => (n === 4 ? null : t("ludo.fichasCount", { n: Number(n) })),
    },
    {
      key: "barreras",
      values: [false, true],
      start: true,
      label: "ludo.barreras",
      hint: () => t("ludo.barrerasHint"),
      fact: (on) => (on ? null : t("ludo.noBarreras")),
    },
    {
      key: "premio",
      values: [false, true],
      start: true,
      label: "ludo.premio",
      hint: () => t("ludo.premioHint"),
      fact: (on) => (on ? null : t("ludo.noPremio")),
    },
    HINTS,
  ],
  party: null,
  bots: (label) =>
    (
      [
        ["high", "dificil"],
        ["medium", "normal"],
        ["low", "facil"],
      ] as const
    ).map(([tier, level]) => ({
      tier,
      bots: [{ value: levelChoice(level), name: label(level), browser: false }],
    })),
  sharesDevice: true,
});

export default LUDO;
