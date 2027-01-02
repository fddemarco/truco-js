/** What the end of a cup game says ($lib/table/summary). */
import { t } from "$lib/i18n.svelte";
import { tileMedal, type End } from "$lib/table/summary";
import type { Game } from "./game";
import { GLYPHS } from "./medals";

export function summaryOf(game: Game, best: number, isBest: boolean): End {
  const { found, bestRun, options } = game;
  const speed = t(`ball.speed.${options.speed}`).toLowerCase();
  const tiles: End["tiles"] = [
    {
      id: "streak",
      medal: tileMedal(GLYPHS.streak),
      title: t("ball.end.streak"),
      text: t("ball.end.streakText", { n: bestRun }),
      value: bestRun,
    },
    {
      id: "cups",
      medal: tileMedal(GLYPHS.matches),
      title: t("ball.end.cups"),
      text: t("ball.end.cupsText", { n: options.cups, speed }),
      value: options.cups,
    },
  ];
  if (!isBest)
    tiles.push({
      id: "record",
      medal: tileMedal(GLYPHS.finds),
      title: t("ball.end.record"),
      text: t("ball.end.recordText", { best, n: best - found }),
      value: best,
    });
  return {
    outcome: isBest ? "win" : "neutral",
    title: t(isBest ? "ball.end.best" : "ball.over"),
    sides: [{ name: t("ball.end.found"), score: found, won: isBest, mine: true }],
    tiles,
  };
}
