/** What the end of a generala says ($lib/table/summary). */
import { t } from "$lib/i18n.svelte";
import { faceOf, most, tileMedal, type End, type Tile } from "$lib/table/summary";
import { GLYPHS } from "./medals";
import { SERVED } from "./rules";
import { boxName } from "./text";
import type { Box, GeneralaSeatView, GeneralaView } from "./types";

const SERVIBLE: readonly Box[] = ["escalera", "full", "poker"];

const written = (s: GeneralaSeatView) => Object.entries(s.sheet) as [Box, number][];
const best = (s: GeneralaSeatView) => most(written(s), ([, n]) => n);
const generalas = (s: GeneralaSeatView) =>
  written(s).filter(([box, n]) => (box === "generala" || box === "doble") && n).length;
/** The games are worth round numbers, so a 5 more is one that came on the first roll (G4). */
const served = (s: GeneralaSeatView) =>
  written(s).filter(([box, n]) => SERVIBLE.includes(box) && n % 10 === SERVED).length;
const crossed = (s: GeneralaSeatView) => written(s).filter(([, n]) => !n).length;

export function summaryOf(view: GeneralaView): End {
  const { seats, me } = view;
  const winners = view.winners ?? [];
  const names = winners.map((seat) => seats[seat].name);
  const won = me != null && winners.includes(me);
  const tile = (
    id: "casilla" | "generalas" | "servidas" | "tachadas",
    glyph: string,
    of: (s: GeneralaSeatView) => number,
    box: (s: GeneralaSeatView) => string = () => "",
  ) => {
    const seat = most(seats, of);
    if (!seat) return [];
    const text = t(`generala.end.${id}Text`, { name: seat.name, n: of(seat), box: box(seat) });
    return [
      {
        id,
        medal: tileMedal(glyph),
        title: t(`generala.end.${id}`),
        text,
        value: of(seat),
        face: faceOf(seat),
      } satisfies Tile,
    ];
  };
  const byServida: Tile[] =
    view.servida == null
      ? []
      : [
          {
            id: "servida",
            medal: tileMedal(GLYPHS.servida),
            title: t("generala.end.servida"),
            text: t("generala.byServida"),
            face: faceOf(seats[view.servida]),
          },
        ];
  return {
    outcome: me == null || winners.length > 1 ? "neutral" : won ? "win" : "lose",
    title:
      winners.length > 1
        ? t("generala.tied", { names: names.join(", ") })
        : me == null
          ? t("generala.won", { name: names[0] ?? "" })
          : t(won ? "table.won" : "table.lost"),
    sides: seats
      .map((s) => ({
        name: s.name,
        score: s.total,
        won: winners.includes(s.seat),
        mine: s.seat === me,
      }))
      .sort((a, b) => Number(b.won) - Number(a.won) || b.score - a.score),
    tiles: [
      ...byServida,
      ...tile(
        "casilla",
        GLYPHS.puntaje,
        (s) => best(s)?.[1] ?? 0,
        (s) => boxName(best(s)![0]),
      ),
      ...tile("generalas", GLYPHS.generalas, generalas),
      ...tile("servidas", GLYPHS.servida, served),
      ...tile("tachadas", GLYPHS.tachada, crossed),
    ],
  };
}
