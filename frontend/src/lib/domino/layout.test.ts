// @vitest-environment node
import { describe, expect, it } from "vitest";
import { layoutLine, reachFor, unitFor, type Placed } from "./layout";
import type { Tile } from "./types";

/** A random line, as a game leaves one: every tile once, its numbers matching. */
function randomLine(seed: number): { line: Tile[]; first: number } {
  let s = seed;
  const rnd = (n: number) => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return Math.floor((s / 0x7fffffff) * n) % n;
  };
  const left: Tile[] = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) left.push({ a, b });
  const line = left.splice(rnd(left.length), 1);
  let first = 0;
  for (;;) {
    const l = line[0].a;
    const r = line[line.length - 1].b;
    const fits = left.filter((t) => [t.a, t.b].some((n) => n === l || n === r));
    if (!fits.length) return { line, first };
    const t = fits[rnd(fits.length)];
    left.splice(left.indexOf(t), 1);
    if ((t.a === r || t.b === r) && rnd(3)) line.push(t.a === r ? t : { a: t.b, b: t.a });
    else if (t.a === l || t.b === l) {
      line.unshift(t.b === l ? t : { a: t.b, b: t.a });
      first++;
    } else line.push(t.a === r ? t : { a: t.b, b: t.a });
  }
}

/** Where each half of a tile is, and its number. */
const halves = (p: Placed) => {
  const [dx, dy] = p.flat ? [0.5, 0] : [0, 0.5];
  return [
    { x: p.x - dx, y: p.y - dy, n: p.first },
    { x: p.x + dx, y: p.y + dy, n: p.second },
  ];
};

function overlap(p: Placed, q: Placed): boolean {
  const w = (t: Placed) => (t.flat ? 1 : 0.5);
  const h = (t: Placed) => (t.flat ? 0.5 : 1);
  const e = 1e-9;
  return Math.abs(p.x - q.x) < w(p) + w(q) - e && Math.abs(p.y - q.y) < h(p) + h(q) - e;
}

/** Two tiles in a row touch along an edge, by a half with the same number. */
function joined(p: Placed, q: Placed): boolean {
  return halves(p).some((a) =>
    halves(q).some((b) => a.n === b.n && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 1.5 + 1e-9),
  );
}

describe("the line on the felt", () => {
  it("never overlaps, and every tile touches the one before by the same number", () => {
    // Collected and asserted once: an assertion per pair of tiles takes seconds.
    const problems: string[] = [];
    for (let seed = 1; seed <= 300; seed++) {
      const { line, first } = randomLine(seed);
      for (const reach of [4, 7, 12]) {
        const { tiles } = layoutLine(line, first, reach);
        const check = (ok: boolean, what: string, i: number) => {
          if (!ok) problems.push(`seed ${seed} reach ${reach} tile ${i}: ${what}`);
        };
        check(tiles.length === line.length, "missing tiles", tiles.length);
        tiles.forEach((p, i) => {
          const { a, b } = line[i];
          const same = (p.first === a && p.second === b) || (p.first === b && p.second === a);
          check(same, "another tile", i);
          check(i === 0 || joined(tiles[i - 1], p), "not joined", i);
          check(!tiles.slice(i + 1).some((q) => overlap(p, q)), "overlaps", i);
          check(Math.abs(p.x) <= reach + 1, "too far out", i);
        });
      }
    }
    expect(problems).toEqual([]);
  });

  it("never moves a tile that is down", () => {
    const { line, first } = randomLine(7);
    const all = layoutLine(line, first, 5).tiles;
    for (let from = 0; from <= first; from++) {
      const part = layoutLine(line.slice(from), first - from, 5).tiles;
      expect(part).toEqual(all.slice(from));
    }
  });

  it("says where a tile would go at each end, whichever way it is held", () => {
    const line = [
      { a: 6, b: 6 },
      { a: 6, b: 3 },
    ];
    const layout = layoutLine(line, 0, 6);
    expect(layout.at("derecha", { a: 1, b: 3 })).toEqual(
      layoutLine([...line, { a: 3, b: 1 }], 0, 6).tiles[2],
    );
    expect(layout.at("izquierda", { a: 6, b: 2 })).toEqual(
      layoutLine([{ a: 2, b: 6 }, ...line], 1, 6).tiles[0],
    );
  });

  it("puts the salida in the middle, across when it is a double", () => {
    const empty = layoutLine([], 0, 6);
    expect(empty.tiles).toEqual([]);
    expect(empty.at("derecha", { a: 6, b: 6 })).toMatchObject({ x: 0, y: 0, flat: false });
    expect(layoutLine([{ a: 6, b: 5 }], 0, 6).tiles[0]).toMatchObject({ x: 0, y: 0, flat: true });
  });

  it("goes further on a wide felt than on a tall one, and always fits", () => {
    expect(reachFor(1200, 400)).toBeGreaterThan(reachFor(340, 380));
    for (const [w, h] of [
      [340, 300],
      [900, 380],
      [1700, 600],
    ]) {
      const reach = reachFor(w, h);
      for (let seed = 1; seed <= 40; seed++) {
        const { line, first } = randomLine(seed);
        const layout = layoutLine(line, first, reach);
        const unit = unitFor(layout, w, h, 48);
        const { box } = layout;
        expect((box.right - box.left) * unit).toBeLessThanOrEqual(w + 1e-6);
        expect((box.bottom - box.top) * unit).toBeLessThanOrEqual(h + 1e-6);
        expect(unit).toBeGreaterThan(w < 400 ? 13 : 20);
      }
    }
  });
});
