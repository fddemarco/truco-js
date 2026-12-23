/**
 * How to play, for someone new to a game: the controls first, then examples with pictures. A
 * game writes its own (`lib/<game>/guide.ts`); GuideView draws it over the game's reglamento, in
 * the table's menu and on its rules page. An example's cards, sums and winners come from the
 * game's own rule helpers wherever a rule decides them, as in the lessons, so an example can't
 * contradict the game.
 */
import type { Card, Figure, Text } from "$lib/learn/course";

export { cards, l, type Card, type Figure, type Text } from "$lib/learn/course";

/** A key of a computer's keyboard and what it does. Phones don't show them. */
export interface Key {
  key: string | Text;
  does: Text;
}

/** A row of cards on the felt. */
export interface Row {
  caption?: Text;
  cards: Card[];
  /** The cards the example is about, by index: they get a ring and the others fade. */
  lit?: number[];
  /** A few characters under each card: what it is worth, its place... */
  notes?: (string | number)[];
}

/** A line of a small table: what something is worth. */
export interface Line {
  label: Text;
  value: string | number | Text;
}

export interface Example {
  title: Text;
  /** A sentence or two; inline markdown. */
  body: Text;
  rows?: Row[];
  /** What the game draws itself: tiles, dice, a board... */
  figure?: Figure;
  lines?: Line[];
  /** What it comes to, in a few words: the sum, the points, who wins. */
  result?: Text;
}

export interface Guide {
  /** What a tap, a drag or a button does, in the order of play. */
  controls: Text[];
  keys?: Key[];
  examples: Example[];
}

export const SPACE: Text = { es: "Espacio", en: "Space" };
export const ARROWS = "← ↑ ↓ →";

/** The one item, or an error: for an example that must have a single right play. */
export function only<T>(items: readonly T[]): T {
  if (items.length !== 1) throw new Error(`${items.length} items, expected one`);
  return items[0];
}

/** Where these cards are in a row, to light them. */
export const litIn = (row: readonly Card[], some: readonly Card[]): number[] =>
  some.map((c) => {
    const i = row.findIndex((x) => x.number === c.number && x.suit === c.suit);
    if (i < 0) throw new Error("that card isn't in the row");
    return i;
  });

/** The problems found in a guide (none: it's fine). Every game's is checked in guides.test.ts. */
export function guideProblems(guide: Guide): string[] {
  const out: string[] = [];
  const check = (where: string, text: Text | undefined) => {
    if (text && (!text.es.trim() || !text.en.trim())) out.push(`${where}: missing text`);
  };
  if (!guide.controls.length) out.push("no controls");
  if (!guide.examples.length) out.push("no examples");
  guide.controls.forEach((c, i) => check(`control ${i + 1}`, c));
  for (const { does } of guide.keys ?? []) check("key", does);
  guide.examples.forEach((x, i) => {
    const where = `example ${i + 1}`;
    for (const text of [x.title, x.body, x.result]) check(where, text);
    if (!x.rows && !x.figure && !x.lines) out.push(`${where}: no picture`);
    for (const line of x.lines ?? []) check(where, line.label);
    for (const row of x.rows ?? []) {
      check(where, row.caption);
      if (row.notes && row.notes.length !== row.cards.length) out.push(`${where}: notes`);
      if (row.lit?.some((n) => !row.cards[n])) out.push(`${where}: lit card`);
    }
  });
  return out;
}
