/**
 * The cup game's 3D table. The ball is a child of the thing that carries its cup, so once it
 * is in, it can only move because its cup does (B1.2); the paths come from `motion.ts`.
 */
import * as THREE from "three";
import { calm, ease } from "$lib/stage/ease";
import { chime, knock } from "$lib/stage/knock";
import { FLOOR } from "$lib/stage/room";
import type { Shot } from "$lib/stage/stage";
import { contact, shadowed, slab, standard, turned, vec, type Contact } from "$lib/stage/surfaces";
import { Table3D, type TableOptions } from "$lib/stage/table";
import type { Round, Step } from "./game";
import { MAX_FRAME_S, placeX, stepSeconds, swapAt } from "./motion";
import type { CupShow } from "./show";

type Colour = readonly [number, number, number];

/** An enamel mug upside down: white, with a blue rim and foot. */
function mug(): THREE.LatheGeometry {
  const white: Colour = [0.86, 0.83, 0.75];
  const blue: Colour = [0.03, 0.08, 0.3];
  const profile: [x: number, y: number, colour: Colour][] = [
    [0, 1.81, white],
    [0.53, 1.81, white],
    [0.76, 0.02, white],
    [0.83, 0, blue],
    [0.9, 0.03, blue],
    [0.91, 0.14, blue],
    [0.855, 0.2, blue],
    [0.855, 0.2, white],
    [0.65, 1.74, white],
    [0.65, 1.74, blue],
    [0.63, 1.84, blue],
    [0.56, 1.9, blue],
    [0.56, 1.9, white],
    [0, 1.9, white],
  ];
  const geometry = turned(profile.map(([x, y]) => [x, y]));
  const colours = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colours.length / 3; i++) colours.set(profile[i % profile.length][2], i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  return geometry;
}

/** What moves on the felt: a cup, its shade and, in one of them, the ball. */
class Holder extends THREE.Group {
  readonly cup: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  readonly shade: Contact;
  lifted = false;

  constructor(cup: THREE.Mesh<THREE.BufferGeometry, THREE.Material>, shade: Contact) {
    super();
    this.cup = cup;
    this.shade = shade;
    this.add(cup, shade);
  }
}

class CupTable extends Table3D implements CupShow {
  private readonly group = new THREE.Group();
  private readonly shape = mug();
  private readonly ball = new THREE.Group();
  private readonly marble: THREE.Mesh;
  private readonly choose: (place: number) => void;
  /** The holders from left to right. */
  private places: Holder[] = [];
  private mat: THREE.Mesh[] = [];
  private half = 4;
  private glass = false;
  private opened = false;

  constructor(
    canvas: HTMLCanvasElement,
    options: TableOptions & { choose: (place: number) => void },
  ) {
    super(canvas, options);
    this.choose = options.choose;
    this.marble = shadowed(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 32, 20),
        standard({ color: "#ff8a1f", roughness: 0.35 }),
      ),
    );
    this.marble.position.y = 0.4;
    this.ball.add(this.marble, contact(this.stage.look, 1.2, 0.014));
    this.stage.scene.add(this.group);
    this.stage.onLayout = (tall) => this.layout(tall);
  }

  // --- shots ----------------------------------------------------------------------------

  /** The table and the bar behind it, before the first look at the game. */
  private readonly home = (): Shot =>
    this.stage.tall
      ? { side: 5.6, top: 8.5, back: -7, front: 5.5, tilt: 0.3, height: 2.6, spread: 0.7 }
      : { side: 11, top: 6.5, back: -7, front: 5.5, tilt: 0.3, height: 1.6, spread: 0.95 };

  /** Steep enough that a cup passing in front never hides the one behind. */
  private readonly wide = (): Shot => ({
    side: this.half + (this.stage.tall ? 0.1 : 2.6),
    top: 1.4,
    back: this.stage.tall ? -7.6 : -3.6,
    front: 3.7,
    tilt: 0.95,
    spread: this.half > 6 ? 0.75 : 0.55,
  });

  /** Low and close on one cup, for the moments that matter. */
  private readonly near = (x: number) => (): Shot => ({
    x: x * (this.stage.tall ? 0.25 : 0.5),
    side: this.stage.tall ? this.half * 0.92 : Math.min(this.half, 4 + Math.abs(x) * 0.5),
    top: 3.6,
    back: -2,
    front: 2.4,
    tilt: 0.62,
    spread: this.half > 6 ? 0.75 : 0.55,
  });

  private layout(tall: boolean): void {
    const { half } = this;
    this.room.layout(
      tall
        ? { siphon: [-2.7, -6], glass: [-0.6, -5.6], peanuts: [2.2, -5.6] }
        : {
            siphon: [-half - 2.6, -4.2],
            glass: [-half - 0.6, -4.6],
            peanuts: [half + 1.9, -2.2],
            mate: [half + 1.2, -5.8],
          },
      tall,
    );
  }

  // --- the table ------------------------------------------------------------------------

  set(cups: number, ball: number | null): void {
    const { look } = this.stage;
    this.half = placeX(cups - 1, cups) + 1.6;
    const { half } = this;
    for (const part of this.mat) part.geometry.dispose();
    for (const h of this.places) {
      h.shade.geometry.dispose();
      h.shade.material.dispose();
    }
    this.group.clear();
    this.mat = [
      slab({ w: 2 * half, d: 7, r: 1.2, h: 0.12, y: FLOOR, bevel: 0.03, material: look.felt }),
      slab({
        w: 2 * half - 0.5,
        d: 6.5,
        r: 1,
        h: 0.03,
        y: -0.012,
        hole: { w: 2 * half - 0.6, d: 6.4, r: 0.95 },
        bevel: 0.01,
        material: look.brass,
      }),
    ];
    this.glass = false;
    this.places = Array.from({ length: cups }, (_, place) => {
      const holder = new Holder(
        shadowed(new THREE.Mesh(this.shape, look.enamel)),
        contact(look, 2.7),
      );
      holder.position.x = placeX(place, cups);
      return holder;
    });
    this.group.add(...this.mat, ...this.places);
    if (ball === null) {
      this.ball.position.set(0, 0, 2.2);
      this.group.add(this.ball);
    } else {
      this.ball.position.set(0, 0, 0);
      this.places[ball].add(this.ball);
    }
    this.layout(this.stage.tall);
    if (this.opened) void this.stage.go(this.wide, 0.6);
    else {
      this.opened = true;
      this.stage.cut(this.home);
      void this.stage.go(this.wide, 1.6);
    }
  }

  protected tapGame(event: MouseEvent): boolean {
    const holder = this.stage.pick(event, this.places);
    if (holder) this.choose(this.places.indexOf(holder));
    return Boolean(holder);
  }

  async present(place: number): Promise<void> {
    const holder = this.places[place];
    await this.stage.go(this.near(holder.position.x), 0.6);
    await this.lift([holder], true);
    if (this.ball.parent !== holder) await this.rollUnder(holder);
    await this.stage.wait(0.5);
    await this.lift(this.places, false);
  }

  async run({ steps }: Round): Promise<void> {
    await this.lift(this.places, false);
    this.stage.steady = true; // the camera is in place before the first swap and stays (B2.5)
    await this.stage.go(this.wide, 0.7);
    await this.stage.wait(0.25);
    for (const step of steps) await this.step(step);
    this.stage.steady = false;
  }

  async reveal(choice: number, ball: number): Promise<void> {
    // The camera leans in first; the answer comes with the cup.
    await this.stage.go(this.near(this.places[choice].position.x), 0.7);
    await this.lift([this.places[choice]], true);
    if (choice === ball) {
      chime([1200, 1600, 2100]);
      await this.stage.animate(calm() ? 0 : 0.5, (t) => {
        this.marble.position.y = 0.4 + Math.abs(Math.sin(t * Math.PI * 2)) * 0.9 * (1 - t);
      });
    } else {
      await this.stage.go(this.wide, 0.5);
      await this.lift([this.places[ball]], true);
    }
    void this.stage.go(this.wide, 0.9);
  }

  async turnTo(glass: boolean): Promise<void> {
    if (this.glass === glass) return;
    this.glass = glass;
    const { clear, enamel } = this.stage.look;
    const skin = enamel.clone();
    skin.transparent = true;
    const shells = this.places.map(({ cup }) => {
      const shell = new THREE.Mesh(this.shape, skin);
      cup.material = clear;
      cup.castShadow = false;
      cup.add(shell);
      return shell;
    });
    knock({ pitch: 4200, volume: 0.3, length: 0.25 });
    await this.stage.animate(calm() ? 0 : 0.45, (t) => {
      const solid = glass ? 1 - t : t;
      skin.opacity = solid;
      for (const h of this.places) if (!h.lifted) h.shade.material.opacity = 0.4 + 0.6 * solid;
    });
    this.places.forEach(({ cup }, i) => {
      cup.remove(shells[i]);
      cup.material = glass ? clear : enamel;
      cup.castShadow = !glass;
    });
    skin.dispose();
  }

  // --- movements ------------------------------------------------------------------------

  /** Lifts these cups, or puts them down; one already there stays. */
  private async lift(holders: readonly Holder[], up: boolean): Promise<void> {
    const moving = holders.filter((h) => h.lifted !== up);
    if (!moving.length) return;
    knock({ delay: up ? 0 : 0.36, pitch: 2600, volume: 0.35, length: 0.12 });
    await this.stage.animate(calm() ? 0 : 0.42, (t) => {
      const k = ease(up ? t : 1 - t);
      for (const h of moving) {
        h.cup.position.set(0, 1.9 * k, -0.5 * k);
        h.cup.rotation.x = -0.45 * k;
        h.shade.material.opacity = (1 - k) * (this.glass ? 0.4 : 1);
      }
    });
    for (const h of moving) h.lifted = up;
  }

  /** The ball rolls under a lifted cup. From then on it only moves because its cup does. */
  private async rollUnder(holder: Holder): Promise<void> {
    const from = this.ball.position.clone();
    const way = holder.position.clone().sub(from);
    const axis = vec(way.z, 0, -way.x).normalize();
    knock({ pitch: 600, volume: 0.2, length: 0.4 });
    await this.stage.animate(calm() ? 0 : 0.6, (t) => {
      this.ball.position.copy(from).addScaledVector(way, ease(t));
      this.marble.quaternion.setFromAxisAngle(axis, (way.length() * ease(t)) / 0.4);
    });
    holder.add(this.ball);
    this.ball.position.set(0, 0, 0);
  }

  private async step(step: Step): Promise<void> {
    const cups = this.places.length;
    const seconds = stepSeconds(step);
    const pairs = step.swaps.map((swap) => ({
      swap,
      holders: [this.places[swap.a], this.places[swap.b]] as const,
    }));
    knock({ pitch: 700, volume: 0.22, length: seconds * 0.8 });
    knock({ delay: seconds, pitch: 2400, volume: 0.12 });
    await this.stage.animate(
      seconds,
      (t) => {
        for (const { swap, holders } of pairs)
          swapAt(swap, t, cups).forEach(({ x, z }, i) => holders[i].position.set(x, 0, z));
      },
      MAX_FRAME_S,
    );
    for (const { swap, holders } of pairs)
      [this.places[swap.b], this.places[swap.a]] = [holders[0], holders[1]];
  }
}

export const openCups = (
  canvas: HTMLCanvasElement,
  options: TableOptions & { choose: (place: number) => void },
): CupTable => new CupTable(canvas, options);
export type { CupTable };
