/** How a chinchón table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame } from "$lib/setup/cards";
import { choiceGroups } from "./bots/roster";
import { DECKS, LIMITS } from "./types";

type Deck = (typeof DECKS)[number];

export const CHINCHON = cardGame<Schemas["ChinchonRoomOptions"]>({
  id: "chinchon",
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
      key: "minus_ten",
      values: [true, false],
      start: true,
      label: "chinchon.minusTen",
      hint: () => t("chinchon.minusTenHint"),
      fact: (on) => (on ? null : t("chinchon.noMinusTen")),
    },
    {
      key: "rejoin",
      values: [false, true],
      start: false,
      label: "chinchon.rejoin",
      hint: () => t("chinchon.rejoinHint"),
      fact: (on) => (on ? t("chinchon.rejoins") : null),
    },
  ],
  bots: choiceGroups,
  sharesDevice: true,
});

export default CHINCHON;
