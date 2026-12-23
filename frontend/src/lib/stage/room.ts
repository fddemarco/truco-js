/**
 * The bar around a 3D table: the wood, the lamp, the counter out of focus behind, and a few
 * things on the table. Each one answers a tap (docs/table-design.md, 3D tables) and none of
 * them can touch the game: they stand beside it or behind it, and only move when tapped.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { MessageKey } from "$lib/i18n.svelte";
import { calm, clamp, ease, mixed, smooth } from "./ease";
import { crunch, gulp, knock } from "./knock";
import type { Stage } from "./stage";
import {
  contact,
  painted,
  shadowed,
  slab,
  speckled,
  standard,
  turned,
  vec,
  type Contact,
  type Look,
} from "./surfaces";

/** The table's top. The felt of a game lies a little higher, at 0. */
export const FLOOR = -0.12;
const LAMP_Y = 21.6;
/** How high the glass is filled: at the start, what a squirt of the siphon adds, and full. */
const POURED = 0.55;
const SQUIRT = 0.35;
const FULL = 1.25;
const VERMOUTH = new THREE.Color("#b3331a");
const SODA = new THREE.Color("#d8eef5");
/** The middle of the wood: its back edge shows against the bar, its front never does. */
const TOP_Z = 4.6;

/** Painted tiny and stretched, so it looks out of focus for free. */
function bar(): THREE.Mesh {
  const map = painted(224, 72, (c, w, h) => {
    const wall = c.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, "#1c0f08");
    wall.addColorStop(0.62, "#4a2814");
    wall.addColorStop(1, "#1a0d06");
    c.fillStyle = wall;
    c.fillRect(0, 0, w, h);
    const bottles = ["#5d7a35", "#a8641d", "#7a2a18", "#3f5d59", "#c08a3a", "#2f4a26"];
    for (const y of [18, 32, 46]) {
      for (let x = 34; x < w - 34; x += 3 + Math.random() * 3) {
        const tall = 5 + Math.random() * 5;
        c.globalAlpha = 0.35 + Math.random() * 0.4;
        c.fillStyle = bottles[Math.floor(Math.random() * bottles.length)];
        c.fillRect(x, y - tall, 2, tall);
        c.fillRect(x + 0.6, y - tall - 2, 0.8, 2);
      }
      c.globalAlpha = 1;
      c.fillStyle = "#573417";
      c.fillRect(30, y, w - 60, 1.4);
    }
    for (let i = 0; i < 26; i++) {
      const [x, y] = [Math.random() * w, 4 + Math.random() * 46];
      const r = 1.5 + Math.random() * 3.5;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const colour = Math.random() < 0.8 ? "255 178 92" : "150 180 255";
      g.addColorStop(0, `rgb(${colour} / 0.55)`);
      g.addColorStop(0.75, `rgb(${colour} / 0.35)`);
      g.addColorStop(1, `rgb(${colour} / 0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 45),
    new THREE.MeshBasicMaterial({ map }),
  );
  wall.position.set(0, 6, -46);
  return wall;
}

/** Things that change after they are made: their moving parts. */
interface Parts {
  bulb: THREE.MeshBasicMaterial;
  spout: THREE.Vector3;
  drink: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  /** The dark patch under the glass: it stays on the table. */
  glassShade: Contact;
  nuts: THREE.Mesh[];
}

function lamp(parts: Partial<Parts>): THREE.Group {
  const group = new THREE.Group();
  const shade = new THREE.Mesh(
    turned([
      [0.35, 1.5],
      [0.5, 1.45],
      [1.2, 0.85],
      [2.1, 0.1],
      [2.15, 0],
    ]),
    standard({ color: "#123d2a", roughness: 0.35, side: THREE.DoubleSide }),
  );
  parts.bulb = new THREE.MeshBasicMaterial({ color: "#ffe2ac" });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), parts.bulb);
  bulb.position.y = 0.45;
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 14, 6),
    standard({ color: "#0b0705" }),
  );
  cord.position.y = 8.4;
  group.add(shade, bulb, cord);
  // It swings from the ceiling, so it turns around a point far above the shade.
  for (const part of group.children) part.position.y -= 14;
  group.position.set(0, LAMP_Y, -7);
  return group;
}

function mate(look: Look): THREE.Group {
  const group = new THREE.Group();
  const gourd = new THREE.Mesh(
    turned([
      [0, 0],
      [0.55, 0.02],
      [0.92, 0.4],
      [1, 0.9],
      [0.86, 1.4],
      [0.7, 1.7],
      [0.74, 1.8],
      [0.62, 1.8],
      [0.6, 1.6],
      [0, 1.58],
    ]),
    standard({ color: "#3d1f10", roughness: 0.4, bumpMap: speckled(128, 1500, 0.25, [4, 2]) }),
  );
  const ring = new THREE.Mesh(
    turned([
      [0.7, 1.62],
      [0.8, 1.64],
      [0.8, 1.84],
      [0.66, 1.86],
      [0.62, 1.8],
    ]),
    look.steel,
  );
  const yerba = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 24),
    standard({
      color: "#5c6b22",
      roughness: 1,
      bumpMap: speckled(128, 4000, 0.5, [2, 2]),
      bumpScale: 4,
    }),
  );
  yerba.rotation.x = -Math.PI / 2;
  yerba.position.y = 1.7;
  const bend = new THREE.CatmullRomCurve3([
    vec(-0.1, 1.2, 0.1),
    vec(0.25, 2.2, -0.1),
    vec(0.55, 2.9, -0.2),
    vec(1.1, 3.15, -0.25),
  ]);
  const straw = new THREE.Mesh(new THREE.TubeGeometry(bend, 24, 0.065, 8), look.steel);
  group.add(shadowed(gourd), shadowed(ring), yerba, shadowed(straw), contact(look, 3.2, 0.01));
  return group;
}

function siphon(look: Look, parts: Partial<Parts>): THREE.Group {
  const group = new THREE.Group();
  const bottle = new THREE.Mesh(
    turned([
      [0, 0.02],
      [0.9, 0.02],
      [0.98, 0.2],
      [0.98, 2.5],
      [0.8, 3.1],
      [0.42, 3.5],
      [0.38, 3.75],
    ]),
    standard({
      color: "#4e93a8",
      roughness: 0.08,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      envMapIntensity: 1.8,
    }),
  );
  bottle.castShadow = true;
  const head = new THREE.Mesh(
    turned([
      [0, 4.75],
      [0.2, 4.72],
      [0.3, 4.4],
      [0.46, 4.3],
      [0.46, 3.65],
      [0.4, 3.6],
    ]),
    look.steel,
  );
  const bend = new THREE.CatmullRomCurve3([
    vec(0.3, 4.2, 0),
    vec(0.9, 4.25, 0),
    vec(1.15, 3.95, 0),
  ]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(bend, 12, 0.1, 8), look.steel);
  const lever = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.1, 0.24, 2, 0.04), look.steel);
  lever.position.set(-0.45, 4.6, 0);
  lever.rotation.z = 0.35;
  group.add(bottle, shadowed(head), shadowed(spout), shadowed(lever), contact(look, 3.4, 0.01));
  parts.spout = vec(1.18, 3.85, 0);
  return group;
}

function glass(look: Look, parts: Partial<Parts>): THREE.Group {
  const group = new THREE.Group();
  const cup = new THREE.Mesh(
    turned([
      [0, 0.12],
      [0.52, 0.12],
      [0.7, 1.7],
      [0.76, 1.7],
      [0.58, 0],
      [0, 0],
    ]),
    look.clear,
  );
  const drink = new THREE.Mesh(
    turned([
      [0, 0],
      [0.5, 0],
      [0.62, 1],
      [0, 1],
    ]),
    standard({ color: VERMOUTH, roughness: 0.1, transparent: true, opacity: 0.8 }),
  );
  drink.position.y = 0.14;
  drink.scale.y = POURED;
  const shade = contact(look, 2.2, 0.01);
  group.add(drink, cup, shade);
  parts.drink = drink;
  parts.glassShade = shade;
  return group;
}

function peanuts(look: Look, parts: Partial<Parts>): THREE.Group {
  const group = new THREE.Group();
  const plate = new THREE.Mesh(
    turned([
      [0, 0.08],
      [0.95, 0.08],
      [1.45, 0.36],
      [1.5, 0.34],
      [1, 0],
      [0, 0],
    ]),
    standard({ color: "#e9e0cd", roughness: 0.3, side: THREE.DoubleSide }),
  );
  const shell = standard({
    color: "#b9803f",
    roughness: 0.85,
    bumpMap: speckled(64, 500, 0.5, [2, 2]),
    bumpScale: 3,
  });
  const shape = turned(
    [
      [0, -0.36],
      [0.14, -0.31],
      [0.18, -0.17],
      [0.12, 0],
      [0.17, 0.16],
      [0.13, 0.29],
      [0, 0.34],
    ],
    14,
  );
  const nuts = Array.from({ length: 9 }, (_, i) => {
    const nut = shadowed(new THREE.Mesh(shape, shell));
    const around = i * 2.4;
    const out = i ? 0.28 + 0.075 * i : 0;
    nut.position.set(Math.cos(around) * out, i > 6 ? 0.42 : 0.24, Math.sin(around) * out);
    nut.rotation.set(Math.PI / 2, 0, around * 1.7);
    return nut;
  });
  group.add(shadowed(plate), ...nuts, contact(look, 4, 0.01));
  parts.nuts = nuts;
  return group;
}

export type PropName = "mate" | "siphon" | "glass" | "peanuts";
/** Where the things stand, as [x, z]; one a table has no room for is left out. */
export type Places = Partial<Record<PropName, readonly [x: number, z: number]>>;

export class Room {
  readonly lamp: THREE.Group;
  readonly props: Record<PropName, THREE.Group>;
  private readonly stage: Stage;
  /** Says something short over the game's own line. */
  private readonly mutter: (text: MessageKey) => void;
  private readonly parts: Parts;
  private readonly top: THREE.Mesh;
  private readonly busy = new Set<THREE.Group>();
  /** Where each thing stands, wherever it may be now. */
  private readonly homes = new Map<THREE.Group, THREE.Vector3>();
  private eaten = 0;
  /** How much of the drink is vermouth: soda makes it paler. */
  private strength = 1;
  /** The window's shape the things were last laid out for. */
  private shape: boolean | null = null;

  constructor(stage: Stage, mutter: (text: MessageKey) => void) {
    this.stage = stage;
    this.mutter = mutter;
    const { look } = stage;
    this.top = slab({
      w: 56,
      d: 31,
      r: 1.6,
      h: 1.2,
      y: FLOOR - 1.2,
      bevel: 0.2,
      material: look.table,
    });
    this.top.position.z = TOP_Z;
    const parts: Partial<Parts> = {};
    this.lamp = lamp(parts);
    this.props = {
      mate: mate(look),
      siphon: siphon(look, parts),
      glass: glass(look, parts),
      peanuts: peanuts(look, parts),
    };
    this.parts = parts as Parts;
    for (const prop of Object.values(this.props)) prop.position.y = FLOOR;
    stage.scene.add(bar(), this.top, this.lamp, ...Object.values(this.props));
    stage.onAim = (x, tilt) => {
      this.lamp.position.x = x;
      // Pulled up out of the picture as the camera rises over the table.
      this.lamp.position.y = LAMP_Y + 16 * smooth(tilt, 0.35, 0.65);
    };
  }

  /** Stands the things where a game wants them. They slide over when only the game changed. */
  layout(places: Places, tall: boolean): void {
    const slides = this.shape === tall && !calm();
    this.shape = tall;
    // From high over a tall window more of the table shows, so there it goes farther back.
    this.top.scale.z = tall ? 1.5 : 1;
    this.top.position.z = tall ? TOP_Z - 6 : TOP_Z;
    for (const [name, prop] of Object.entries(this.props) as [PropName, THREE.Group][]) {
      const to = places[name];
      prop.visible = Boolean(to);
      if (!to) continue;
      const home = vec(to[0], FLOOR, to[1]);
      if (this.homes.get(prop)?.equals(home)) continue;
      this.homes.set(prop, home);
      if (prop === this.props.glass && this.busy.has(prop)) continue; // it is put back there
      const from = prop.position.clone();
      void this.stage.animate(slides ? 0.5 : 0, (t) => {
        prop.position.x = mixed(from.x, to[0], ease(t));
        prop.position.z = mixed(from.z, to[1], ease(t));
      });
    }
    // The spout points at the glass, wherever the two stand.
    const { siphon, glass } = places;
    if (siphon && glass)
      this.props.siphon.rotation.y = Math.atan2(siphon[1] - glass[1], glass[0] - siphon[0]);
  }

  /** A tap on a thing of the room. False if there was none under it. */
  tap(event: MouseEvent): boolean {
    const things = [this.lamp, ...Object.values(this.props).filter((p) => p.visible)];
    const prop = this.stage.pick(event, things);
    if (prop) void this.poke(prop);
    return Boolean(prop);
  }

  async poke(prop: THREE.Group): Promise<void> {
    const { mate, peanuts, siphon, glass } = this.props;
    // The siphon and the glass are one thing to play with.
    const both = prop === siphon || prop === glass ? [siphon, glass] : [prop];
    if (both.some((p) => this.busy.has(p))) return;
    for (const p of both) this.busy.add(p);
    if (prop === this.lamp) await this.pullLamp();
    else if (prop === mate) await this.sip();
    else if (prop === peanuts) await this.snack();
    else if (prop === glass && this.parts.drink.scale.y > 0.01) await this.drink();
    else await this.pour();
    for (const p of both) this.busy.delete(p);
  }

  wobble = (prop: THREE.Object3D, size = 0.07): Promise<void> =>
    this.stage.animate(0.5, (t) => (prop.rotation.z = Math.sin(t * 22) * size * (1 - t) ** 2));

  /** How strong the lamp is, from 0 to 1. */
  shine(power: number): void {
    this.stage.lampPower = power;
    this.parts.bulb.color.set("#ffe2ac").multiplyScalar(0.25 + 0.75 * power);
  }

  private async pullLamp(): Promise<void> {
    knock({ pitch: 1400, volume: 0.4 });
    const from = this.stage.lampPower;
    const to = from > 0.5 ? 0.12 : 1;
    this.mutter(to < 1 ? "stage.lampOff" : "stage.lampOn");
    const still = calm();
    await this.stage.animate(still ? 0.2 : 2.2, (t) => {
      this.shine(mixed(from, to, Math.min(1, t * 8)));
      this.lamp.rotation.z = still ? 0 : Math.sin(t * 15) * 0.05 * (1 - t) ** 2;
    });
  }

  private async sip(): Promise<void> {
    this.mutter("stage.mate");
    knock({ pitch: 500, volume: 0.35, length: 0.3 });
    const { mate } = this.props;
    void this.wobble(mate);
    const puffs = Array.from(
      { length: 4 },
      () =>
        new THREE.Sprite(
          new THREE.SpriteMaterial({ map: this.stage.look.steam, opacity: 0, depthWrite: false }),
        ),
    );
    mate.add(...puffs);
    await this.stage.animate(1.8, (t) =>
      puffs.forEach((p, i) => {
        const k = clamp(t * 1.6 - i * 0.2, 0, 1);
        p.position.set(Math.sin(k * 5 + i) * 0.25, 1.9 + k * 2.4, 0);
        p.scale.setScalar(0.7 + k * 1.5);
        p.material.opacity = Math.sin(k * Math.PI) * 0.35;
      }),
    );
    mate.remove(...puffs);
    for (const p of puffs) p.material.dispose();
  }

  /** The siphon squirts into the glass: a jet from the spout to the drink, which rises. */
  private async pour(): Promise<void> {
    const { drink, spout } = this.parts;
    const { siphon, glass } = this.props;
    const start = drink.visible ? drink.scale.y : 0;
    if (start >= FULL) {
      this.mutter("stage.full");
      return this.wobble(glass, 0.05);
    }
    this.mutter("stage.soda");
    const level = Math.min(FULL, start + SQUIRT);
    siphon.updateMatrixWorld();
    const from = siphon.localToWorld(spout.clone());
    const to = glass.position.clone().setY(glass.position.y + 0.14 + start);
    // Out along the spout and then down, as water falls.
    const bend = vec(mixed(from.x, to.x, 0.75), from.y + 0.1, mixed(from.z, to.z, 0.75));
    const [parts, sides] = [28, 8];
    const jet = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, bend, to), parts, 0.055, sides),
      standard({ color: "#e8f7ff", roughness: 0.1, transparent: true, opacity: 0.75 }),
    );
    const ring = sides * 6; // the indexes of one stretch of the tube
    this.stage.scene.add(jet);
    knock({ pitch: 5200, volume: 0.25, length: 0.95, even: true });
    const [was, will] = [this.strength, (this.strength * start) / level];
    drink.visible = true;
    await this.stage.animate(1.15, (t) => {
      // The jet's head gets to the glass, then its tail follows.
      const head = Math.round(parts * clamp(t / 0.14, 0, 1));
      const tail = Math.round(parts * clamp((t - 0.84) / 0.16, 0, 1));
      jet.geometry.setDrawRange(tail * ring, (head - tail) * ring);
      const k = clamp((t - 0.14) / 0.8, 0, 1);
      this.fill(mixed(start, level, k), mixed(was, will, k));
    });
    this.stage.scene.remove(jet);
    jet.geometry.dispose();
    jet.material.dispose();
  }

  /** What the glass holds; `strength` is how much of it is vermouth. */
  private fill(level: number, strength: number): void {
    const { drink } = this.parts;
    this.strength = strength;
    drink.visible = level > 0.01;
    drink.scale.y = Math.max(level, 0.001);
    drink.material.color.lerpColors(SODA, VERMOUTH, strength ** 0.4);
    drink.material.opacity = 0.45 + 0.35 * strength ** 0.4;
  }

  /** The glass comes to the player's mouth, is drunk to the bottom and goes back. */
  private async drink(): Promise<void> {
    this.mutter("stage.drink");
    const { glass } = this.props;
    const { drink, glassShade } = this.parts;
    const start = drink.scale.y;
    const gulps = Math.max(2, Math.round(start * 3));
    const still = calm();
    const away = this.stage.tall ? 20 : 12;
    const from = glass.position.clone();
    const shade = (glassShade.material.opacity = 1);
    const move = (seconds: number, step: (k: number) => void) =>
      this.stage.animate(still ? 0 : seconds, (t) => step(ease(t)));
    await move(0.5, (k) => {
      glass.position.lerpVectors(from, this.stage.before(away, 0.9), k);
      glassShade.material.opacity = shade * (1 - Math.min(1, k * 4));
    });
    for (let i = 0; i < gulps; i++) gulp(0.2 + i * 0.27);
    await this.stage.animate(0.3 + gulps * 0.27, (t) => {
      if (!still) {
        glass.position.copy(this.stage.before(away, 0.9 - 0.5 * ease(clamp(t * 2, 0, 1))));
        glass.rotation.x = 1.15 * ease(clamp(t * 1.4, 0, 1));
      }
      this.fill(start * (1 - clamp((t - 0.12) / 0.8, 0, 1)), this.strength);
    });
    const mouth = glass.position.clone();
    await move(0.55, (k) => {
      glass.position.lerpVectors(mouth, this.homes.get(glass) ?? from, k);
      glass.rotation.x = 1.15 * (1 - k);
      glassShade.material.opacity = shade * clamp(k * 4 - 3, 0, 1);
    });
    glass.rotation.x = 0;
    this.strength = 0; // only soda from now on
    knock({ pitch: 1900, volume: 0.35, length: 0.08 });
  }

  /** A nut comes to the player's mouth, in the middle, and is gone in three bites. */
  private async snack(): Promise<void> {
    const { nuts } = this.parts;
    const { peanuts } = this.props;
    if (this.eaten === nuts.length) {
      for (const n of nuts) n.visible = true;
      this.eaten = 0;
      this.mutter("stage.moreNuts");
      return this.wobble(peanuts, 0.05);
    }
    const nut = nuts[nuts.length - ++this.eaten];
    const [home, turn] = [nut.position.clone(), nut.rotation.clone()];
    const still = calm();
    knock({ pitch: 1800, volume: 0.35, length: 0.07 });
    if (this.eaten === nuts.length) this.mutter("stage.noNuts");
    const away = this.stage.tall ? 10 : 6.5;
    const mouth = () => peanuts.worldToLocal(this.stage.before(away));
    await this.stage.animate(still ? 0 : 0.5, (t) => {
      nut.position.lerpVectors(home, mouth(), ease(t));
      // It ends lying across the picture, after a turn.
      const k = ease(t);
      nut.rotation.set(mixed(turn.x, 2 * Math.PI, k), 0, mixed(turn.z, Math.PI / 2, k));
    });
    crunch();
    const crumbs = still ? [] : this.crumbs(nut);
    await this.stage.animate(0.62, (t) => {
      // Each bite takes a third of it.
      const left = 1 - [0, 0.39, 0.73].filter((at) => t >= at).length / 3;
      nut.visible = !still && left > 0;
      nut.scale.set(1, Math.max(left, 0.01), 1);
      nut.position.copy(mouth());
      for (const { mesh, way } of crumbs) {
        mesh.position.copy(nut.position).addScaledVector(way, t);
        mesh.position.y -= 2.4 * t * t;
        mesh.scale.setScalar(1 - t);
      }
    });
    for (const { mesh } of crumbs) peanuts.remove(mesh);
    crumbs[0]?.mesh.geometry.dispose();
    nut.visible = false;
    nut.position.copy(home);
    nut.rotation.copy(turn);
    nut.scale.setScalar(1);
  }

  /** What falls from a bitten nut. */
  private crumbs(nut: THREE.Mesh) {
    const shape = new THREE.IcosahedronGeometry(0.035);
    return Array.from({ length: 12 }, (_, i) => {
      const mesh = new THREE.Mesh(shape, nut.material);
      this.props.peanuts.add(mesh);
      const around = i * 2.4;
      return {
        mesh,
        way: vec(Math.cos(around) * 0.8, 0.4 + (i % 3) * 0.3, Math.sin(around) * 0.8),
      };
    });
  }
}
