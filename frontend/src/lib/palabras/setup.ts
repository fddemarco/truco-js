/** How a table of the word game is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelChoice } from "$lib/table/roster";
import { LENGUAS, MAX_PLAYERS, MIN_PLAYERS, NAME } from "./types";

const lengua = (value: unknown) => t(`palabras.lengua.${value}` as MessageKey);

export const PALABRAS = cardGame<Schemas["PalabrasRoomOptions"]>({
  id: "palabras",
  name: NAME,
  path: "/api/palabras",
  size: {
    key: "players",
    values: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i),
    start: 2,
  },
  places: ({ players }) => players ?? 2,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 2 }),
  options: [
    {
      key: "lengua",
      values: LENGUAS,
      // The app's language to begin with; the words can be in the other one.
      get start() {
        return i18n.locale;
      },
      label: "palabras.lengua",
      hint: () => t("palabras.lenguaHint"),
      name: lengua,
      fact: lengua,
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

export default PALABRAS;
