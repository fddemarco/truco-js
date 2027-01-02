/** What the end of an escoba says ($lib/table/summary). */
import { t } from "$lib/i18n.svelte";
import { faceOf, most, tileMedal, type End, type Tile } from "$lib/table/summary";
import { GLYPHS } from "./medals";
import { teamName } from "./text";
import type { EscobaView } from "./types";

type Stats = EscobaView["player_stats"][number];

export function summaryOf(view: EscobaView): End {
  const { winner, me } = view;
  const mine = me == null ? null : view.seats[me].team;
  const tile = (id: "escobas" | "sevens" | "cards", glyph: string, of: (s: Stats) => number) => {
    const best = most(view.player_stats, of);
    if (!best) return [];
    const face = faceOf(view.seats[best.seat]);
    const [title, n] = [t(`escoba.end.${id}`), of(best)];
    const text = t(`escoba.end.${id}Text`, { name: face.name, n });
    return [{ id, medal: tileMedal(glyph), title, text, value: n, face } satisfies Tile];
  };
  return {
    outcome: mine === null || winner == null ? "neutral" : winner === mine ? "win" : "lose",
    title:
      mine === null || winner == null
        ? t("escoba.won", { name: winner == null ? "" : teamName(view, winner) })
        : t(winner === mine ? "table.won" : "table.lost"),
    sides: view.score
      .map((score, team) => ({
        name: teamName(view, team),
        score,
        won: team === winner,
        mine: team === mine,
      }))
      .sort((a, b) => Number(b.won) - Number(a.won) || b.score - a.score),
    tiles: [
      ...tile("escobas", GLYPHS.street_sweeper, (s) => s.escobas),
      ...tile("sevens", GLYPHS.seven_of_coins, (s) => s.sevens),
      ...tile("cards", GLYPHS.cards, (s) => s.cards),
    ],
  };
}
