/**
 * What the things on a 3D table are made of, and the shapes most of them share. Everything is
 * painted and built in code: no image or model is downloaded.
 */
import * as THREE from "three";
import { Surface, type SurfaceOptions } from "./light";

export { Surface };

export const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type Paint = (c: CanvasRenderingContext2D, width: number, height: number) => void;
interface PaintedOptions {
  /** False for a map that only darkens the colour of what it is on. */
  colour?: boolean;
  repeat?: [number, number];
}

/** A canvas texture painted by `paint`. */
export function painted(
  width: number,
  height: number,
  paint: Paint,
  { colour = true, repeat }: PaintedOptions = {},
): THREE.CanvasTexture {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  paint(canvas.getContext("2d")!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  if (repeat) texture.repeat.set(...repeat);
  texture.anisotropy = 4;
  return texture;
}

/** Fine grain, for felt, leather and shells. */
export const speckled = (
  size: number,
  count: number,
  strength: number,
  repeat: [number, number],
): THREE.CanvasTexture =>
  painted(
    size,
    size,
    (c, n) => {
      c.fillStyle = "#e0e0e0";
      c.fillRect(0, 0, n, n);
      for (let i = 0; i < count; i++) {
        c.fillStyle = `rgb(${Math.random() < 0.5 ? "0 0 0" : "255 255 255"} / ${strength})`;
        c.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 2, 1 + Math.random());
      }
    },
    { colour: false, repeat },
  );

/** Boards of wood; `dark` and `light` are the grain's colours, as "r g b". */
function woodGrain(
  base: string,
  dark: string,
  light: string,
  planks: number,
  repeat: [number, number],
): THREE.CanvasTexture {
  return painted(
    1024,
    512,
    (c, w, h) => {
      const plank = h / planks;
      for (let p = 0; p < planks; p++) {
        c.fillStyle = base;
        c.fillRect(0, p * plank, w, plank);
        c.fillStyle = `rgb(${Math.random() < 0.5 ? dark : light} / ${Math.random() * 0.18})`;
        c.fillRect(0, p * plank, w, plank);
        c.save();
        c.beginPath();
        c.rect(0, p * plank, w, plank);
        c.clip();
        for (let i = 0; i < 260 / planks; i++) {
          const y = (p + Math.random()) * plank;
          const bend = Math.random() * 12 - 6;
          c.strokeStyle = `rgb(${Math.random() < 0.65 ? dark : light} / ${0.08 + Math.random() * 0.22})`;
          c.lineWidth = 0.5 + Math.random() * 2.2;
          c.beginPath();
          c.moveTo(0, y);
          c.bezierCurveTo(w / 3, y + bend, (2 * w) / 3, y - bend, w, y);
          c.stroke();
        }
        c.restore();
        if (planks > 1) {
          c.fillStyle = "rgb(8 4 2 / 0.75)";
          c.fillRect(0, p * plank, w, 2.5);
        }
      }
    },
    { repeat },
  );
}

/** A soft round spot of `colour` ("r g b"), strongest in the middle. */
const spot = (size: number, colour: string, stops: readonly [number, number][]) =>
  painted(size, size, (c, n) => {
    const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (const [at, alpha] of stops) g.addColorStop(at, `rgb(${colour} / ${alpha})`);
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  });

export const standard = (options: SurfaceOptions) => new Surface(options);

/** The materials one table uses. Each table makes its own and drops them when it closes. */
export function makeLook() {
  const both = { side: THREE.DoubleSide };
  return {
    // The table's grain runs along it: an extruded shape's texture is in world units.
    table: standard({
      map: woodGrain("#3f2415", "18 8 3", "112 70 40", 4, [0.045, 0.09]),
      roughness: 0.78,
      shine: 0.5,
    }),
    trim: standard({
      map: woodGrain("#6d3118", "36 12 4", "170 96 52", 1, [0.12, 0.25]),
      roughness: 0.35,
    }),
    felt: standard({
      color: "#0d4b26",
      roughness: 1,
      map: speckled(256, 14000, 0.16, [0.6, 0.6]),
      shine: 0.25,
    }),
    leather: standard({
      color: "#4a2413",
      roughness: 0.55,
      map: speckled(256, 5000, 0.3, [6, 3]),
      ...both,
    }),
    lining: standard({ color: "#7d1f1a", roughness: 0.95, ...both }),
    brass: standard({ color: "#c79a4b", roughness: 0.3, metalness: 1 }),
    steel: standard({ color: "#c9ccd2", roughness: 0.25, metalness: 1 }),
    enamel: standard({ vertexColors: true, roughness: 0.22, ...both }),
    clear: standard({
      color: "#cfe9f5",
      roughness: 0.06,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      shine: 1.6,
      ...both,
    }),
    shade: painted(128, 128, (c, n) => {
      // Dark under the thing, and a paler tail on the side away from the lamp.
      const cast = (at: number, r: number, stops: readonly [number, number][]) => {
        const g = c.createRadialGradient(at * n, at * n, 0, at * n, at * n, r * n);
        for (const [k, alpha] of stops) g.addColorStop(k, `rgb(0 0 0 / ${alpha})`);
        c.fillStyle = g;
        c.fillRect(0, 0, n, n);
      };
      cast(0.5, 0.42, [
        [0, 0.8],
        [0.7, 0.6],
        [1, 0],
      ]);
      cast(0.6, 0.4, [
        [0, 0.6],
        [0.65, 0.5],
        [1, 0],
      ]);
    }),
    steam: spot(64, "255 255 255", [
      [0, 0.8],
      [1, 0],
    ]),
  };
}
export type Look = ReturnType<typeof makeLook>;

/** Frees what `root` holds on the graphics card. */
export function disposeAll(root: THREE.Object3D, look: Look): void {
  const materials = new Set<THREE.Material>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.Material[]) materials.add(m);
  });
  for (const item of Object.values(look)) {
    if (item instanceof THREE.Texture) item.dispose();
    else materials.add(item);
  }
  for (const m of materials) {
    for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
    m.dispose();
  }
}

/** Frees one thing that came and went, but not the materials it only borrowed (`keep`). */
export function disposeOf(thing: THREE.Object3D, keep: readonly THREE.Material[] = []): void {
  thing.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    if (o instanceof THREE.InstancedMesh) o.dispose();
    for (const m of [o.material].flat() as THREE.Material[]) {
      if (keep.includes(m)) continue;
      if (m instanceof THREE.MeshBasicMaterial) m.map?.dispose();
      m.dispose();
    }
  });
}

/** A profile, as [radius, height] points, spun around: cups, bottles, plates. */
export const turned = (points: readonly (readonly number[])[], segments = 48) =>
  new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    segments,
  );

export interface Slab {
  w: number;
  d: number;
  /** The corners' radius. */
  r: number;
  h: number;
  /** The height of its foot. */
  y: number;
  /** It stands on the table: it darkens the wood around its foot. */
  stands?: boolean;
  /** The height of what is inside a frame, which its walls darken. */
  inside?: number;
  /** Makes it a frame. */
  hole?: { w: number; d: number; r: number };
  bevel?: number;
  material: THREE.Material;
}

/** A slab or a frame with rounded corners, lying flat. */
export function slab(options: Slab): THREE.Mesh {
  const { w, d, r, h, y, hole, bevel = 0.07, material, stands, inside } = options;
  const outline = <P extends THREE.Path>(p: P, hw: number, hd: number, radius: number): P => {
    const quarter = Math.PI / 2;
    p.moveTo(-hw + radius, -hd);
    p.lineTo(hw - radius, -hd);
    p.absarc(hw - radius, -hd + radius, radius, -quarter, 0);
    p.lineTo(hw, hd - radius);
    p.absarc(hw - radius, hd - radius, radius, 0, quarter);
    p.lineTo(-hw + radius, hd);
    p.absarc(-hw + radius, hd - radius, radius, quarter, 2 * quarter);
    p.lineTo(-hw, -hd + radius);
    p.absarc(-hw + radius, -hd + radius, radius, 2 * quarter, 3 * quarter);
    return p;
  };
  const shape = outline(new THREE.Shape(), w / 2 - bevel, d / 2 - bevel, r);
  if (hole)
    shape.holes.push(outline(new THREE.Path(), hole.w / 2 + bevel, hole.d / 2 + bevel, hole.r));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, h - 2 * bevel),
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 10,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y + bevel, 0);
  const mesh = new THREE.Mesh(geometry, material);
  if (stands) mesh.add(shadeAround(w, d, r, y + 0.004));
  if (hole && inside !== undefined) mesh.add(shadeWithin(hole.w, hole.d, inside + 0.006));
  return mesh;
}

/** A flat shadow, painted `u` pixels to the unit. */
function shadeSheet(w: number, d: number, y: number, paint: Paint): THREE.Mesh {
  const u = 128 / Math.max(w, d);
  const map = painted(Math.ceil(w * u), Math.ceil(d * u), (c, cw, ch) => {
    c.scale(cw / w, ch / d);
    paint(c, w, d);
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  // A finger on a shadow touches what is under it.
  mesh.raycast = () => {};
  return mesh;
}

/** What a slab darkens around its foot, more on the sides away from the lamp. */
function shadeAround(w: number, d: number, r: number, y: number): THREE.Mesh {
  const out = 0.9;
  return shadeSheet(w + 2 * out, d + 2 * out, y, (c) => {
    // Many faint ones, each a little bigger: a blur that every browser can paint.
    for (let i = 0; i < 12; i++) {
      const [near, far] = [0.02 * i, 0.07 * i];
      c.fillStyle = "rgb(0 0 0 / 0.11)";
      c.beginPath();
      c.roundRect(out - near, out - near, w + near + far, d + near + far, r + far);
      c.fill();
    }
  });
}

/** What the walls of a frame darken inside it, more on the sides of the lamp. */
function shadeWithin(w: number, d: number, y: number): THREE.Mesh {
  return shadeSheet(w, d, y, (c) => {
    for (let i = 0; i < 10; i++) {
      const [near, far] = [0.06 * i, 0.025 * i];
      c.fillStyle = "rgb(0 0 0 / 0.09)";
      c.beginPath();
      c.rect(0, 0, w, d);
      c.roundRect(near, near, w - near - far, d - near - far, 0.5);
      c.fill("evenodd");
    }
  });
}

export type Contact = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

/** The dark patch where a thing touches the table: it makes it look set down, not pasted on. */
export function contact(look: Look, width: number, y = 0.012): Contact {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width),
    new THREE.MeshBasicMaterial({ map: look.shade, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  // A finger on a shadow touches what is under it.
  mesh.raycast = () => {};
  return mesh;
}
