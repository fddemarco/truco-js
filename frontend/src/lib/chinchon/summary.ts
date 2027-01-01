/** What the end of a chinchón or a conga says ($lib/table/summary). */
import { t } from "$lib/i18n.svelte";
import { faceOf, most, tileMedal, type End, type Tile } from "$lib/table/summary";
import { GLYPHS } from "./medals";
import type { ChinchonView } from "./types";

type Stats = ChinchonView["player_stats"][number];

export function summaryOf(view: ChinchonView): End {
  const { winner, me } = view;
  const neutral = me == null || winner == null;
  const tile = (
    id: "cortes" | "menosDiez" | "chinchon",
    glyph: string,
    of: (s: Stats) => number,
  ) => {
    const best = most(view.player_stats, of);
    if (!best) return [];
    const face = faceOf(view.seats[best.seat]);
    const n = of(best);
    const game = view.game === "conga" && id === "chinchon" ? "conga" : "chinchon";
    const title = t(`${game}.end.${id as "chinchon"}`);
    const text = t(`${game}.end.${id as "chinchon"}Text`, { name: face.name, n });
    return [{ id, medal: tileMedal(glyph), title, text, value: n, face } satisfies Tile];
  };
  return {
    outcome: neutral ? "neutral" : winner === me ? "win" : "lose",
    title: neutral
      ? t("chinchon.won", { name: winner == null ? "" : view.seats[winner].name })
      : t(winner === me ? "table.won" : "table.lost"),
    sides: view.seats
      .map((s) => ({ name: s.name, score: s.score, won: s.seat === winner, mine: s.seat === me }))
      .sort((a, b) => Number(b.won) - Number(a.won) || a.score - b.score),
    tiles: [
      ...tile("cortes", GLYPHS.cortador, (s) => s.cuts),
      ...tile("menosDiez", GLYPHS.menos_diez, (s) => s.menos_diez),
      ...tile("chinchon", GLYPHS.chinchon, (s) => s.chinchones),
    ],
  };
}
