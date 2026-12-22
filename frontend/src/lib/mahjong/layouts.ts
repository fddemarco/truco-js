/**
 * The shapes the tiles are stacked in (M3). A layout is drawn here as it looks from above, a
 * layer at a time from the bottom one: each line is a row of tiles, and a tile is `##`, two
 * columns wide, so a row can start half a tile in. A layer (or a part of one) can start half a
 * row down with `y`, in half tiles.
 */
import type { MessageKey } from "$lib/i18n.svelte";

/** Where a tile sits, in half tiles: it covers [x, x+2) by [y, y+2), at height z. */
export interface Place {
  x: number;
  y: number;
  z: number;
}

export type LayoutId = "tortuga" | "cancha" | "mate" | "sol" | "obelisco";

export type Difficulty = "mahjong.easy" | "mahjong.medium" | "mahjong.hard";

export interface Layout {
  id: LayoutId;
  name: MessageKey;
  /** How hard it is, from how often a game played at random clears it (mahjong.test.ts). */
  level: Difficulty;
  places: readonly Place[];
  /** Its size in half tiles, and how many layers it has. */
  width: number;
  height: number;
  layers: number;
}

interface Part {
  z: number;
  y?: number;
  rows: string[];
}

function build(id: LayoutId, level: Difficulty, parts: Part[]): Layout {
  const places: Place[] = [];
  for (const { z, y = 0, rows } of parts)
    rows.forEach((row, r) => {
      for (const run of row.matchAll(/#+/g)) {
        if (run[0].length % 2) throw new Error(`${id}: half a tile in layer ${z}, row ${r}`);
        for (let i = 0; i < run[0].length; i += 2)
          places.push({ x: run.index + i, y: y + r * 2, z });
      }
    });
  const left = Math.min(...places.map((p) => p.x));
  const top = Math.min(...places.map((p) => p.y));
  for (const p of places) {
    p.x -= left;
    p.y -= top;
  }
  return {
    id,
    name: `mahjong.layout.${id}`,
    level,
    places,
    width: Math.max(...places.map((p) => p.x)) + 2,
    height: Math.max(...places.map((p) => p.y)) + 2,
    layers: Math.max(...places.map((p) => p.z)) + 1,
  };
}

const times = (n: number, row: string) => Array<string>(n).fill(row);

/** The classic turtle, 144 tiles. */
const tortuga = build("tortuga", "mahjong.medium", [
  {
    z: 0,
    rows: [
      "  ########################    ",
      "      ################        ",
      "    ####################      ",
      "  ########################    ",
      "  ########################    ",
      "    ####################      ",
      "      ################        ",
      "  ########################    ",
    ],
  },
  { z: 0, y: 7, rows: ["##                        ####"] },
  { z: 1, y: 2, rows: times(6, "        ############          ") },
  { z: 2, y: 4, rows: times(4, "          ########            ") },
  { z: 3, y: 6, rows: times(2, "            ####              ") },
  { z: 4, y: 7, rows: ["             ##               "] },
]);

/** A football ground: the stands around the pitch, the goals outside, two tiles kicking off. */
const cancha = build("cancha", "mahjong.hard", [
  { z: 0, rows: times(7, "  ########################  ") },
  { z: 0, y: 5, rows: times(2, "##                        ##") },
  {
    z: 1,
    rows: [
      "  ########################  ",
      ...times(2, "  ##                    ##  "),
      "  ##        ####        ##  ",
      ...times(2, "  ##                    ##  "),
      "  ########################  ",
    ],
  },
  { z: 2, rows: ["    ####################    "] },
  { z: 2, y: 12, rows: ["    ####################    "] },
]);

/** A mate gourd with its bombilla, 144 tiles, upright. */
const mate = build("mate", "mahjong.hard", [
  {
    z: 0,
    rows: [
      "            ##  ",
      "           ##   ",
      "   ##########   ",
      "  ############  ",
      " ############## ",
      "################",
      "################",
      "################",
      " ############## ",
      "  ############  ",
      "    ########    ",
    ],
  },
  {
    z: 1,
    y: 6,
    rows: [
      "    ########    ",
      "   ##########   ",
      "  ############  ",
      "  ############  ",
      "  ############  ",
      "   ##########   ",
      "    ########    ",
    ],
  },
  {
    z: 2,
    y: 8,
    rows: [
      "    ########    ",
      "   ##########   ",
      "   ##########   ",
      "   ##########   ",
      "    ########    ",
    ],
  },
  {
    z: 3,
    y: 8,
    rows: [
      "      ####      ",
      "    ########    ",
      "    ########    ",
      "    ########    ",
      "      ####      ",
    ],
  },
  { z: 4, y: 10, rows: times(3, "      ####      ") },
  { z: 5, y: 11, rows: times(2, "       ##       ") },
]);

/** The Sol de Mayo, 100 tiles. */
const sol = build("sol", "mahjong.medium", [
  {
    z: 0,
    rows: [
      "   ##    ##    ##   ",
      "     ##########     ",
      "   ##############   ",
      "## ############## ##",
      "   ##############   ",
      "     ##########     ",
      "   ##    ##    ##   ",
    ],
  },
  {
    z: 1,
    y: 2,
    rows: [
      "      ########      ",
      "    ############    ",
      "    ############    ",
      "    ############    ",
      "      ########      ",
    ],
  },
  { z: 2, y: 4, rows: times(3, "     ##########     ") },
  { z: 3, y: 4, rows: times(3, "      ########      ") },
  { z: 4, y: 5, rows: times(2, "       ######       ") },
  { z: 5, y: 6, rows: ["        ####        "] },
]);

/** The Obelisco of Buenos Aires, a short game of 72 tiles. */
const obelisco = build("obelisco", "mahjong.easy", [
  {
    z: 0,
    rows: [
      "       ##       ",
      "      ####      ",
      ...times(5, "     ######     "),
      "    ########    ",
      "  ############  ",
      "################",
    ],
  },
  {
    z: 1,
    y: 2,
    rows: [
      "       ##       ",
      ...times(5, "      ####      "),
      "     ######     ",
      "    ########    ",
      "  ############  ",
    ],
  },
  {
    z: 2,
    y: 6,
    rows: [
      ...times(4, "       ##       "),
      "      ####      ",
      "      ####      ",
      "    ########    ",
    ],
  },
]);

export const LAYOUTS: readonly Layout[] = [tortuga, cancha, mate, sol, obelisco];

export const isLayoutId = (id: unknown): id is LayoutId => LAYOUTS.some((l) => l.id === id);

export const layoutOf = (id: LayoutId): Layout => LAYOUTS.find((l) => l.id === id)!;
