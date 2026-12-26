/**
 * The avatar of a scene: one drawing made only of paths (tools/art/victories/figure.py), which is
 * posed by bending it. Every one of its points goes through the same smooth function, so whatever
 * touches in the drawing still touches in any pose: there are no parts, and no joints.
 */
import { soft, type Place, type Point } from "./rig";

/** The pose that it takes as it comes. Degrees and the scene's units. */
export interface Body {
  /** How much the head leans to a side, and the whole figure. */
  lean?: number;
  tilt?: number;
  /** How far the head goes down between the shoulders, or up. */
  nod?: number;
  /** How far the face turns to a side: its middle moves, and the head's outline doesn't. */
  look?: Point;
  /** How much the shoulders rise. */
  chest?: number;
  /** How much taller it stands. */
  lift?: number;
}

/** Where the head is: its middle, its size, the chin, and where the neck ends. */
export interface Head {
  x: number;
  y: number;
  r: number;
  chin: number;
  low: number;
}

const BOTTOM = 900;
/** The drawing is in tenths of the scene's unit: whole numbers are far quicker to write. */
const TENTHS = 10;

/** Where a point of the drawing goes in the pose. */
export function bend(body: Body, head: Head): (x: number, y: number) => Point {
  const { lean = 0, nod = 0, look, chest = 0 } = body;
  const pivot = (head.chin + head.low) / 2;
  const turn = (lean * Math.PI) / 180;
  return (x, y) => {
    // The head goes whole, the body stays, and the neck is what is between them.
    const down = soft(Math.min(1, Math.max(0, (y - head.chin) / (head.low - head.chin))));
    const own = 1 - down;
    if (look) {
      const far = ((x - head.x) ** 2 + (y - head.y) ** 2) / head.r ** 2;
      const near = far < 1 ? (1 - far) ** 2 : 0;
      x += look.x * near;
      y += look.y * near;
    }
    const cos = Math.cos(turn * own);
    const sin = Math.sin(turn * own);
    const [dx, dy] = [x - head.x, y - pivot];
    // The breath that lifts the shoulders fades out towards the waist.
    const breath = chest * down * Math.min(1, Math.max(0, (BOTTOM - y) / 160));
    return {
      x: head.x + dx * cos - dy * sin,
      y: pivot + dx * sin + dy * cos + nod * own - breath,
    };
  };
}

/** The figure standing at the bottom of the window, `down` below its place. */
export function stand({ down, size, turn }: { down: number; size: number; turn: number }): Place {
  return { y: down, about: [0, BOTTOM], scale: size, turn };
}

/** A path: what is written before each of its numbers, the numbers, and how far each goes. */
interface Line {
  el: Element;
  before: string[];
  from: Float64Array;
  way: Float64Array;
}

/** A drawing that can be bent. */
export interface Figure {
  head: Head;
  lines: Line[];
  taken: number;
}

/**
 * Reads the drawing, whose paths have only absolute moves, lines and curves, and works out where
 * its points go in the pose. On the way each one goes straight there: it is a few degrees, and a
 * phone has some ten thousand points to write in every frame.
 */
export function figureOf(layer: Element, body: Body): Figure | null {
  const [x, y, r, chin, low] = (layer.getAttribute("data-head") ?? "").split(" ").map(Number);
  if (!low) return null;
  const head = { x, y, r, chin, low };
  const at = bend(body, head);
  const lines = [...layer.querySelectorAll("path")].map((el) => {
    const before: string[] = [];
    const numbers: number[] = [];
    for (const [, letter, number] of (el.getAttribute("d") ?? "").matchAll(/([A-Z ]*)(-?\d+)?/g)) {
      if (letter || number) before.push(letter);
      if (number) numbers.push(+number);
    }
    const from = Float64Array.from(numbers);
    const way = new Float64Array(from.length);
    for (let i = 0; i < from.length; i += 2) {
      const to = at(from[i] / TENTHS, from[i + 1] / TENTHS);
      way[i] = to.x * TENTHS - from[i];
      way[i + 1] = to.y * TENTHS - from[i + 1];
    }
    return { el, before, from, way };
  });
  return { head, lines, taken: 0 };
}

/** Bends the drawing so far, from 0 to 1, if it isn't that way already. */
export function pose(figure: Figure, taken: number): void {
  if (figure.taken === taken) return;
  figure.taken = taken;
  for (const { el, before, from, way } of figure.lines) {
    let d = "";
    for (let i = 0; i < from.length; i++) d += before[i] + Math.round(from[i] + way[i] * taken);
    el.setAttribute("d", d + (before[from.length] ?? ""));
  }
}
