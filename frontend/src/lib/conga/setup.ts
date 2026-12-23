/** How a conga table is set up ($lib/setup). It is played at chinchón's table. */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";

export const DECKS = [40, 48, 50] as const;
export const LIMITS = [70, 100, 150] as const;
type Deck = (typeof DECKS)[number];

export const CONGA = cardGame<Schemas["CongaRoomOptions"]>({
  id: "conga",
  name: "conga",
  path: "/api/conga",
  size: { key: "players", values: [2, 3, 4], start: 2 },
  places: ({ players }) => players ?? 2,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 2 }),
  options: [
    {
      key: "deck",
      values: DECKS,
      start: 40,
      label: "chinchon.deck",
      hint: (deck) => t(`conga.deckHint.${deck as Deck}`),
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
      key: "reenganche",
      values: [true, false],
      start: true,
      label: "chinchon.reenganche",
      hint: () => t("conga.reengancheHint"),
      fact: (on) => (on ? null : t("conga.noReenganche")),
    },
    HINTS,
  ],
  party: null,
  bots: levelGroups,
  sharesDevice: true,
});

export default CONGA;
