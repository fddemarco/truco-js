/** How a table of the word game is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelChoice } from "$lib/table/roster";
import { LANGUAGES, MAX_PLAYERS, MIN_PLAYERS } from "./types";

const language = (value: unknown) => t(`wordboard.language.${value}` as MessageKey);

export const WORDBOARD = cardGame<Schemas["WordboardRoomOptions"]>({
  id: "wordboard",
  path: "/api/wordboard",
  size: {
    key: "players",
    values: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i),
    start: 2,
  },
  places: ({ players }) => players ?? 2,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 2 }),
  options: [
    {
      key: "language",
      values: LANGUAGES,
      // The app's language to begin with; the words can be in the other one.
      get start() {
        return i18n.locale;
      },
      label: "wordboard.language",
      hint: () => t("wordboard.languageHint"),
      name: language,
      fact: language,
    },
    HINTS,
  ],
  bots: (label) =>
    (
      [
        ["high", "hard"],
        ["medium", "normal"],
        ["low", "easy"],
      ] as const
    ).map(([tier, level]) => ({
      tier,
      bots: [{ value: levelChoice(level), name: label(level), browser: false }],
    })),
  sharesDevice: true,
});

export default WORDBOARD;
