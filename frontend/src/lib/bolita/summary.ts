/** What the end of a cup game says ($lib/table/summary). */
import { t } from "$lib/i18n.svelte";
import { tileMedal, type End } from "$lib/table/summary";
import type { Game } from "./game";
import { GLYPHS } from "./medals";

export function summaryOf(game: Game, best: number, isBest: boolean): End {
  const { found, bestRun, options } = game;
  const speed = t(`bolita.speed.${options.speed}`).toLowerCase();
  const tiles: End["tiles"] = [
    {
      id: "racha",
      medal: tileMedal(GLYPHS.racha),
      title: t("bolita.end.racha"),
      text: t("bolita.end.rachaText", { n: bestRun }),
      value: bestRun,
    },
    {
      id: "vasos",
      medal: tileMedal(GLYPHS.partidas),
      title: t("bolita.end.vasos"),
      text: t("bolita.end.vasosText", { n: options.cups, speed }),
      value: options.cups,
    },
  ];
  if (!isBest)
    tiles.push({
      id: "record",
      medal: tileMedal(GLYPHS.encontradas),
      title: t("bolita.end.record"),
      text: t("bolita.end.recordText", { best, n: best - found }),
      value: best,
    });
  return {
    outcome: isBest ? "win" : "neutral",
    title: t(isBest ? "bolita.end.best" : "bolita.over"),
    sides: [{ name: t("bolita.end.found"), score: found, won: isBest, mine: true }],
    tiles,
  };
}
