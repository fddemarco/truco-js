/** How a chinchón table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { choiceGroups } from "./bots/roster";
import { DECKS, LIMITS } from "./types";

type Deck = (typeof DECKS)[number];

export const CHINCHON = cardGame<Schemas["ChinchonRoomOptions"]>({
  id: "chinchon",
  name: "chinchón",
  path: "/api/chinchon",
  size: { key: "players", values: [2, 3, 4], start: 2 },
  places: ({ players }) => players ?? 2,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 2 }),
  options: [
    {
      key: "deck",
      values: DECKS,
      start: 50,
      label: "chinchon.deck",
      hint: (deck) => t(`chinchon.deckHint.${deck as Deck}`),
      fact: (deck) => t(`chinchon.deck.${deck as Deck}`),
    },
    {
      key: "limit",
      values: LIMITS,
      start: 100,
      label: "chinchon.limit",
      hint: () => t("chinchon.limitHint"),
      fact: (limit) => t("setup.alsoTo", { target: Number(limit) }),
    },
    {
      key: "menos_diez",
      values: [true, false],
      start: true,
      label: "chinchon.menosDiez",
      hint: () => t("chinchon.menosDiezHint"),
      fact: (on) => (on ? null : t("chinchon.noMenosDiez")),
    },
    {
      key: "reenganche",
      values: [false, true],
      start: false,
      label: "chinchon.reenganche",
      hint: () => t("chinchon.reengancheHint"),
      fact: (on) => (on ? "reenganche" : null),
    },
    HINTS,
  ],
  party: { intro: () => t("chinchon.party.intro"), note: () => t("table.party.swapped") },
  bots: choiceGroups,
  sharesDevice: true,
});

export default CHINCHON;
