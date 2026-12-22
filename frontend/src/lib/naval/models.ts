/**
 * The ships of the 3D table: tin toys made in code. Each is one mesh, its colours painted on
 * the vertices, so a whole fleet costs a few draw calls. A cell is 1; a ship lies along x with
 * its first cell at the origin, its bow to +x and the water line at 0.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { turned } from "$lib/stage/surfaces";
import { LENGTH } from "./board";
import type { ShipKind } from "./types";

const PAINT = {
  hull: "#5d82a3",
  keel: "#8d2f25",
  deck: "#7f8d99",
  steel: "#a4bcd0",
  dark: "#24364a",
  white: "#e4ecf2",
  red: "#c23a2b",
};
type Paint = keyof typeof PAINT;
type Part = THREE.BufferGeometry;

function painted(
  shape: THREE.BufferGeometry,
  paint: Paint,
  [x, y, z]: readonly [number, number, number] = [0, 0, 0],
): Part {
  const part = shape.index ? shape.toNonIndexed() : shape;
  part.deleteAttribute("uv");
  part.translate(x, y, z);
  const { r, g, b } = new THREE.Color(PAINT[paint]);
  const { count } = part.attributes.position;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3);
  part.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  return part;
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const drum = (r: number, h: number, top = r) => new THREE.CylinderGeometry(top, r, h, 16);

/** A hull seen from above: square at the stern, coming to a point at the bow. */
function outline(length: number, wide: number, bow: number): THREE.Shape {
  const [stern, tip, half] = [-0.4, length - 0.58, wide / 2];
  const shape = new THREE.Shape();
  shape.moveTo(stern + 0.12, -half);
  shape.lineTo(tip - bow, -half);
  shape.quadraticCurveTo(tip - bow * 0.3, -half * 0.8, tip, 0);
  shape.quadraticCurveTo(tip - bow * 0.3, half * 0.8, tip - bow, half);
  shape.lineTo(stern + 0.12, half);
  shape.quadraticCurveTo(stern - 0.06, 0, stern + 0.12, -half);
  return shape;
}

function plate(shape: THREE.Shape, y: number, h: number, bevel = 0.02): THREE.BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  return geometry;
}

const hull = (length: number, wide: number, bow: number, high: number): Part[] => [
  painted(plate(outline(length, wide * 0.94, bow), -0.12, 0.16), "keel"),
  painted(plate(outline(length, wide, bow), 0.06, high), "hull"),
  painted(plate(outline(length - 0.1, wide * 0.84, bow), 0.06 + high, 0.02, 0.005), "deck"),
];

/** A turret and its two guns, pointing at the bow (1) or the stern (-1). */
function turret(x: number, y: number, way: 1 | -1, size = 1): Part[] {
  const guns = [-0.07, 0.07].map((z) => {
    const gun = drum(0.028 * size, 0.46 * size);
    gun.rotateZ(Math.PI / 2);
    return painted(gun, "dark", [x + way * 0.32 * size, y + 0.12 * size, z * size]);
  });
  return [painted(drum(0.19 * size, 0.2 * size, 0.16 * size), "steel", [x, y + 0.09, 0]), ...guns];
}

const funnel = (x: number, y: number, r = 0.11): Part[] => [
  painted(drum(r, 0.34), "red", [x, y + 0.16, 0]),
  painted(drum(r * 1.05, 0.08), "dark", [x, y + 0.34, 0]),
];

/** The bridge: two storeys and a mast. */
const bridge = (x: number, y: number, w: number): Part[] => [
  painted(box(w, 0.22, 0.42), "white", [x, y + 0.11, 0]),
  painted(box(w * 0.6, 0.18, 0.34), "steel", [x + w * 0.1, y + 0.3, 0]),
  painted(drum(0.02, 0.5), "dark", [x, y + 0.6, 0]),
];

const MODELS: Record<ShipKind, () => Part[]> = {
  portaaviones: () => [
    ...hull(5, 0.6, 1.1, 0.24),
    painted(plate(outline(5, 0.86, 0.5), 0.34, 0.06), "dark"),
    ...[0, 1, 2, 3, 4].map((i) =>
      painted(box(0.42, 0.01, 0.05), "white", [i * 0.85 + 0.15, 0.43, -0.06]),
    ),
    painted(box(0.95, 0.26, 0.2), "steel", [2.5, 0.54, 0.31]),
    painted(box(0.4, 0.2, 0.16), "white", [2.6, 0.76, 0.31]),
    painted(drum(0.02, 0.4), "dark", [2.45, 0.95, 0.31]),
    ...[0.5, 1.25, 3.5].flatMap((x) => [
      painted(box(0.34, 0.05, 0.07), "red", [x, 0.47, -0.24]),
      painted(box(0.09, 0.04, 0.34), "red", [x + 0.04, 0.48, -0.24]),
    ]),
  ],
  acorazado: () => [
    ...hull(4, 0.74, 1.2, 0.28),
    ...turret(0.25, 0.36, -1, 1.15),
    ...bridge(1.6, 0.36, 0.8),
    ...funnel(1.02, 0.36, 0.13),
    ...turret(2.35, 0.36, 1, 1.15),
  ],
  crucero: () => [
    ...hull(3, 0.62, 1.05, 0.25),
    ...bridge(1.15, 0.33, 0.62),
    ...funnel(0.62, 0.33),
    ...funnel(0.3, 0.33),
    ...turret(1.8, 0.33, 1),
  ],
  submarino: () => {
    const body = turned([
      [0, -1.4],
      [0.1, -1.36],
      [0.24, -0.9],
      [0.28, 0],
      [0.27, 0.9],
      [0.16, 1.3],
      [0, 1.4],
    ]);
    body.rotateZ(-Math.PI / 2);
    return [
      painted(body, "dark", [1, 0.08, 0]),
      painted(box(0.62, 0.3, 0.2), "hull", [1.15, 0.42, 0]),
      painted(drum(0.025, 0.42), "steel", [1.25, 0.72, 0]),
      painted(box(0.18, 0.04, 0.62), "red", [-0.25, 0.08, 0]),
      painted(box(0.24, 0.3, 0.04), "red", [-0.28, 0.2, 0]),
    ];
  },
  destructor: () => [
    ...hull(2, 0.52, 0.9, 0.2),
    ...bridge(0.62, 0.28, 0.44),
    ...funnel(0.2, 0.28, 0.09),
    ...turret(1.06, 0.28, 1, 0.75),
  ],
  lancha: () => [
    ...hull(1, 0.42, 0.45, 0.14),
    painted(box(0.3, 0.18, 0.26), "white", [-0.05, 0.3, 0]),
    painted(drum(0.015, 0.3), "dark", [-0.1, 0.5, 0]),
  ],
};

/** They are squat: seen a little from the side, a tall ship would seem to lie on another cell. */
const FLAT = 0.62;

/** The ships' shapes, each made once for the table that asks. */
export function shipShapes(): (kind: ShipKind) => THREE.BufferGeometry {
  const made = new Map<ShipKind, THREE.BufferGeometry>();
  return (kind) => {
    const shape = made.get(kind) ?? mergeGeometries(MODELS[kind]()).scale(1, FLAT, 1);
    made.set(kind, shape);
    return shape;
  };
}

/** From a ship's first cell to its middle. */
export const middleOf = (kind: ShipKind) => (LENGTH[kind] - 1) / 2;
