/**
 * What the things on a 3D table are made of, and the shapes most of them share. Everything is
 * painted and built in code: no image or model is downloaded.
 */
import * as THREE from "three";

export const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type Paint = (c: CanvasRenderingContext2D, width: number, height: number) => void;
interface PaintedOptions {
  /** False for a map of heights rather than colours. */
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
  texture.anisotropy = 8;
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
      c.fillStyle = "#808080";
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

export const standard = (options: THREE.MeshStandardMaterialParameters) =>
  new THREE.MeshStandardMaterial(options);

/** The materials one table uses. Each table makes its own and drops them when it closes. */
export function makeLook() {
  const both = { side: THREE.DoubleSide };
  return {
    // The table's grain runs along it: an extruded shape's texture is in world units.
    table: standard({
      map: woodGrain("#3f2415", "18 8 3", "112 70 40", 4, [0.045, 0.09]),
      roughness: 0.78,
      envMapIntensity: 0.5,
    }),
    trim: standard({
      map: woodGrain("#6d3118", "36 12 4", "170 96 52", 1, [0.12, 0.25]),
      roughness: 0.35,
    }),
    felt: standard({
      color: "#0b4527",
      roughness: 1,
      bumpMap: speckled(256, 14000, 0.16, [0.6, 0.6]),
      bumpScale: 1.6,
      envMapIntensity: 0.25,
    }),
    leather: standard({
      color: "#4a2413",
      roughness: 0.55,
      bumpMap: speckled(256, 5000, 0.3, [6, 3]),
      bumpScale: 1.5,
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
      envMapIntensity: 1.6,
      ...both,
    }),
    shade: spot(128, "0 0 0", [
      [0, 0.85],
      [0.45, 0.5],
      [1, 0],
    ]),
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
      if (m instanceof THREE.MeshStandardMaterial) m.map?.dispose();
      m.dispose();
    }
  });
}

export function shadowed<M extends THREE.Mesh>(mesh: M): M {
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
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
  /** Makes it a frame. */
  hole?: { w: number; d: number; r: number };
  bevel?: number;
  material: THREE.Material;
}

/** A slab or a frame with rounded corners, lying flat. */
export function slab({ w, d, r, h, y, hole, bevel = 0.07, material }: Slab): THREE.Mesh {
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
  return shadowed(new THREE.Mesh(geometry, material));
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
  return mesh;
}
