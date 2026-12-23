/**
 * The dice of the 3D tables: what a die is made of, and the sound a recorded throw makes. A die
 * is 1 wide. Its path and the number it lands on are in `throws.ts`.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { knock } from "../knock";
import { painted, standard, vec } from "../surfaces";
import type { Flight } from "./throws";

const PIPS: Readonly<Record<number, readonly number[]>> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};
/** The number on each side of the die, in BoxGeometry's order: +x, -x, +y, -y, +z, -z. */
const SIDES = [1, 6, 2, 5, 3, 4];

/** One texture for the six faces, three across and two down. */
export function dieMaterial(): THREE.MeshStandardMaterial {
  const pips = (size: number, draw: (x: number, y: number, r: number) => void) => {
    const cell = size / 3;
    SIDES.forEach((number, i) => {
      for (const spot of PIPS[number]) {
        const x = ((i % 3) + 0.25 + (spot % 3) * 0.25) * cell;
        const y = (Math.floor(i / 3) + 0.25 + Math.floor(spot / 3) * 0.25) * 1.5 * cell;
        draw(x, y, cell * (number === 1 ? 0.125 : 0.095));
      }
    });
  };
  // A cell is 1 by 1.5 on the square canvas, so a round pip is painted as an ellipse.
  const dot = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    c.beginPath();
    c.ellipse(x, y, r, r * 1.5, 0, 0, 7);
    c.fill();
  };
  const map = painted(1024, 1024, (c, n) => {
    c.fillStyle = "#efe3c8";
    c.fillRect(0, 0, n, n);
    c.fillStyle = "#1c1410";
    pips(n, (x, y, r) => dot(c, x, y, r));
  });
  const bumpMap = painted(
    1024,
    1024,
    (c, n) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, n, n);
      for (let ring = 1; ring > 0; ring -= 0.1) {
        const grey = Math.round(255 * ring ** 2);
        c.fillStyle = `rgb(${grey} ${grey} ${grey})`;
        pips(n, (x, y, r) => dot(c, x, y, r * (0.35 + 0.75 * ring)));
      }
    },
    { colour: false },
  );
  return standard({ map, bumpMap, bumpScale: 4, roughness: 0.32 });
}

export function dieGeometry(): THREE.BufferGeometry {
  const geometry = new RoundedBoxGeometry(1, 1, 1, 4, 0.15);
  const { uv } = geometry.attributes;
  const perSide = uv.count / 6;
  for (let i = 0; i < uv.count; i++) {
    const side = Math.floor(i / perSide);
    uv.setXY(i, ((side % 3) + uv.getX(i)) / 3, (1 - Math.floor(side / 3) + uv.getY(i)) / 2);
  }
  return geometry;
}

/** A knock whenever a die changes speed suddenly: a bounce or a crash. */
export function clatter(thrown: Flight, count: number, pace: number): void {
  const step = 1 / 30;
  for (let i = 0; i < count; i++) {
    for (let time = step; time < thrown.seconds - step; time += step) {
      const [a, b, c] = [-1, 0, 1].map((k) => vec(...thrown.at(i, time + k * step).position));
      const jolt = c.sub(b).sub(b.clone().sub(a)).length() / step;
      if (jolt > 3)
        knock({
          delay: time * pace,
          volume: Math.min(0.5, jolt * 0.035),
          pitch: 900 + jolt * 120 + Math.random() * 500,
        });
    }
  }
}
