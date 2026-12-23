/**
 * The cup game's 3D table. The ball is a child of the thing that carries its cup, so once it
 * is in, it can only move because its cup does (B1.2); the paths come from `motion.ts`.
 */
import * as THREE from "three";
import { calm, clamp, ease, mixed } from "$lib/stage/ease";
import { chime, knock } from "$lib/stage/knock";
import { FLOOR } from "$lib/stage/room";
import type { Shot } from "$lib/stage/stage";
import {
  contact,
  disposeOf,
  shadowed,
  slab,
  standard,
  turned,
  vec,
  type Contact,
} from "$lib/stage/surfaces";
import { Table3D, type TableOptions } from "$lib/stage/table";
import type { Round, Step } from "./game";
import { MAX_FRAME_S, placeX, stepSeconds, swapAt } from "./motion";
import { boot, chopp, puddle, splash, TOE } from "./models";
import { EXTRA_BALLS, PALETTE, type Moment } from "./party";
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
  /** Its enamel, of its own: Modo Fiesta paints it. */
  readonly coat: THREE.MeshStandardMaterial;
  lifted = false;

  constructor(shape: THREE.BufferGeometry, coat: THREE.MeshStandardMaterial, shade: Contact) {
    super();
    this.coat = coat;
    this.cup = shadowed(new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(shape, coat));
    this.shade = shade;
    this.add(this.cup, shade);
  }

  dispose(): void {
    this.coat.dispose();
    this.shade.geometry.dispose();
    this.shade.material.dispose();
  }
}

/** A ball and its shade. The marble turns; the group moves. */
class Ball extends THREE.Group {
  readonly marble: THREE.Mesh;

  constructor(colour: string, shade: Contact) {
    super();
    this.marble = shadowed(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 32, 20),
        standard({ color: colour, roughness: 0.35 }),
      ),
    );
    this.marble.position.y = 0.4;
    this.add(this.marble, shade);
  }
}

const WHITE = new THREE.Color("#ffffff");
/** What is left of the light that isn't the lamp's in a blackout: the cups can still be followed (B7.3). */
const DIM = 0.4;
/** The beer lands in front of the cups, which stand still at their places then. */
const SPILL_Z = 2.3;

class CupTable extends Table3D implements CupShow {
  private readonly group = new THREE.Group();
  private readonly shape = mug();
  private readonly ball: Ball;
  /** The other balls of a round of Modo Fiesta. */
  private extras: Ball[] = [];
  private wet: THREE.Mesh<THREE.PlaneGeometry, THREE.Material> | null = null;
  /** The lamp's power before a blackout, while there is one. */
  private lit: number | null = null;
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
    this.ball = new Ball("#ff8a1f", contact(this.stage.look, 1.2, 0.014));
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

  /** Past the front edge of the picture: a tall window shows more of the table. */
  private get outside(): number {
    return this.stage.tall ? this.half * 3.4 : Math.max(11, this.half * 1.4);
  }

  private layout(tall: boolean): void {
    const { half } = this;
    this.room.layout(
      tall
        ? { siphon: [-2.7, -6], glass: [-0.4, -5.4], peanuts: [2.2, -5.6] }
        : {
            siphon: [-half - 1.7, 0.4],
            glass: [-half - 1.6, 3],
            peanuts: [half + 1.9, -1.8],
            mate: [half + 1.6, 1.8],
          },
      tall,
    );
  }

  // --- the table ------------------------------------------------------------------------

  set(cups: number, ball: number | null, room: number): void {
    const { look } = this.stage;
    this.half = placeX(room - 1, room) + 1.6;
    const { half } = this;
    for (const part of this.mat) part.geometry.dispose();
    for (const h of this.places) h.dispose();
    this.dropExtras();
    this.dry();
    if (this.lit !== null) this.room.shine(this.lit);
    this.lit = null;
    this.stage.ambient = 1;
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
      const holder = this.newCup();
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

  private newCup(): Holder {
    const { look } = this.stage;
    const holder = new Holder(this.shape, look.enamel.clone(), contact(look, 2.7));
    if (this.glass) {
      holder.cup.material = look.clear;
      holder.cup.castShadow = false;
      holder.shade.material.opacity = 0.4;
    }
    return holder;
  }

  private dropExtras(): void {
    for (const ball of this.extras) {
      ball.removeFromParent();
      disposeOf(ball);
    }
    this.extras = [];
  }

  private dry(): void {
    if (!this.wet) return;
    this.wet.removeFromParent();
    disposeOf(this.wet);
    this.wet = null;
  }

  protected tapGame(event: MouseEvent): boolean {
    const holder = this.stage.pick(event, this.places);
    if (holder) this.choose(this.places.indexOf(holder));
    return Boolean(holder);
  }

  async present(places: readonly number[]): Promise<void> {
    const holders = places.map((p) => this.places[p]);
    await this.stage.go(places.length > 1 ? this.wide : this.near(holders[0].position.x), 0.6);
    await this.lift(holders, true);
    this.extras = places.slice(1).map((_, i) => {
      const ball = new Ball(EXTRA_BALLS[i], contact(this.stage.look, 1.2, 0.014));
      ball.position.set(holders[i + 1].position.x * 0.5, 0, this.outside);
      this.group.add(ball);
      return ball;
    });
    await Promise.all(
      [this.ball, ...this.extras].map((ball, i) =>
        ball.parent === holders[i] ? null : this.rollUnder(ball, holders[i], i ? 0.9 : 0.6),
      ),
    );
    await this.stage.wait(0.5);
    await this.lift(this.places, false);
  }

  async run({ steps }: Round, onMoment?: (moment: Moment) => void): Promise<void> {
    await this.lift(this.places, false);
    this.stage.steady = true; // the camera is in place before the first swap and stays (B2.5)
    await this.stage.go(this.wide, 0.7);
    await this.stage.wait(0.25);
    for (const step of steps) {
      if (step.moment) {
        onMoment?.(step.moment);
        await this.happen(step.moment);
      }
      if (step.swaps.length) await this.step(step);
    }
    this.stage.steady = false;
  }

  mark(places: readonly number[]): void {
    const from = this.places.map(({ cup }) => cup.position.y);
    knock({ pitch: 2600, volume: 0.25, length: 0.08 });
    void this.stage.animate(calm() ? 0 : 0.16, (t) =>
      this.places.forEach((h, i) => {
        if (!h.lifted) h.cup.position.y = mixed(from[i], places.includes(i) ? 0.6 : 0, ease(t));
      }),
    );
  }

  async reveal(choices: readonly number[], balls: readonly number[]): Promise<void> {
    // The camera leans in first; the answer comes with the cup.
    const one = choices.length === 1;
    await this.stage.go(one ? this.near(this.places[choices[0]].position.x) : this.wide, 0.7);
    await this.lift(
      choices.map((p) => this.places[p]),
      true,
    );
    const all = [this.ball, ...this.extras];
    const found = all.filter((_, i) => choices.includes(balls[i]));
    if (found.length) {
      chime([1200, 1600, 2100]);
      await this.stage.animate(calm() ? 0 : 0.5, (t) => {
        for (const { marble } of found)
          marble.position.y = 0.4 + Math.abs(Math.sin(t * Math.PI * 2)) * 0.9 * (1 - t);
      });
    }
    if (found.length < all.length) {
      await this.stage.go(this.wide, 0.5);
      await this.lift(
        balls.map((p) => this.places[p]),
        true,
      );
    }
    void this.stage.go(this.wide, 0.9);
  }

  async tidy(steps: readonly Step[]): Promise<void> {
    const { extras, wet } = this;
    const painted = this.places.filter((h) => !h.coat.color.equals(WHITE));
    if (extras.length) {
      const holders = this.places.filter((h) => extras.some((ball) => ball.parent === h));
      await this.lift(holders, true);
      await Promise.all(extras.map((ball) => this.rollAway(ball)));
      this.dropExtras();
    }
    if (extras.length || steps.length) await this.lift(this.places, false);
    if (wet || painted.length) {
      const from = painted.map((h) => h.coat.color.clone());
      await this.stage.animate(calm() ? 0 : 0.5, (t) => {
        painted.forEach((h, i) => h.coat.color.lerpColors(from[i], WHITE, t));
        if (wet) wet.material.opacity = 1 - t;
      });
      this.dry();
    }
    for (const { moment } of steps) if (moment) await this.happen(moment);
  }

  async turnTo(glass: boolean): Promise<void> {
    if (this.glass === glass) return;
    this.glass = glass;
    const { clear } = this.stage.look;
    const shells = this.places.map(({ cup, coat }) => {
      const skin = coat.clone();
      skin.transparent = true;
      const shell = new THREE.Mesh(this.shape, skin);
      cup.material = clear;
      cup.castShadow = false;
      cup.add(shell);
      return shell;
    });
    knock({ pitch: 4200, volume: 0.3, length: 0.25 });
    await this.stage.animate(calm() ? 0 : 0.45, (t) => {
      const solid = glass ? 1 - t : t;
      for (const { material } of shells) material.opacity = solid;
      for (const h of this.places) if (!h.lifted) h.shade.material.opacity = 0.4 + 0.6 * solid;
    });
    this.places.forEach(({ cup, coat }, i) => {
      cup.remove(shells[i]);
      shells[i].material.dispose();
      cup.material = glass ? clear : coat;
      cup.castShadow = !glass;
    });
  }

  // --- movements ------------------------------------------------------------------------

  /** Lifts these cups, or puts them down; one already there stays. */
  private async lift(holders: readonly Holder[], up: boolean): Promise<void> {
    const moving = holders.filter((h) => h.lifted !== up);
    if (!moving.length) return;
    knock({ delay: up ? 0 : 0.36, pitch: 2600, volume: 0.35, length: 0.12 });
    // From wherever each one is: a chosen cup is already a little up.
    const from = moving.map(({ cup }) => ({
      y: cup.position.y,
      z: cup.position.z,
      tilt: cup.rotation.x,
    }));
    await this.stage.animate(calm() ? 0 : 0.42, (t) => {
      const k = ease(t);
      moving.forEach(({ cup, shade }, i) => {
        cup.position.set(0, mixed(from[i].y, up ? 1.9 : 0, k), mixed(from[i].z, up ? -0.5 : 0, k));
        cup.rotation.x = mixed(from[i].tilt, up ? -0.45 : 0, k);
        shade.material.opacity = (up ? 1 - k : k) * (this.glass ? 0.4 : 1);
      });
    });
    for (const h of moving) h.lifted = up;
  }

  /** Rolls a ball to a place on the felt. */
  private async roll(ball: Ball, to: THREE.Vector3, seconds: number): Promise<void> {
    const from = ball.position.clone();
    const way = to.clone().sub(from);
    const axis = vec(way.z, 0, -way.x).normalize();
    knock({ pitch: 600, volume: 0.2, length: seconds * 0.7 });
    await this.stage.animate(calm() ? 0 : seconds, (t) => {
      ball.position.copy(from).addScaledVector(way, ease(t));
      ball.marble.quaternion.setFromAxisAngle(axis, (way.length() * ease(t)) / 0.4);
    });
  }

  /** The ball rolls under a lifted cup. From then on it only moves because its cup does. */
  private async rollUnder(ball: Ball, holder: Holder, seconds: number): Promise<void> {
    await this.roll(ball, holder.position, seconds);
    holder.add(ball);
    ball.position.set(0, 0, 0);
  }

  private async rollAway(ball: Ball): Promise<void> {
    this.group.attach(ball);
    await this.roll(ball, ball.position.clone().setZ(this.outside), 0.6);
  }

  // --- Modo Fiesta (B7) -----------------------------------------------------------------

  /** Shows a surprise, with every cup standing at its place. */
  private async happen(moment: Moment): Promise<void> {
    if (moment.kind === "leave") await this.leave(moment.place, moment.kicked);
    else if (moment.kind === "join") await this.join(moment.place);
    else if (moment.kind === "paint") await this.paint(moment.colours);
    else if (moment.kind === "beer") await this.spill();
    else await this.dim(moment.on);
  }

  /** The cups slide to the middle of the row they now make. */
  private async close(): Promise<void> {
    const from = this.places.map((h) => h.position.x);
    knock({ pitch: 700, volume: 0.2, length: 0.35 });
    await this.stage.animate(
      0.5,
      (t) =>
        this.places.forEach((h, i) => {
          h.position.x = mixed(from[i], placeX(i, this.places.length), ease(t));
        }),
      MAX_FRAME_S,
    );
  }

  private async leave(place: number, kicked: boolean): Promise<void> {
    const [holder] = this.places.splice(place, 1);
    const { cup, shade } = holder;
    const still = calm();
    const shoe = kicked && !still ? boot() : null;
    if (shoe) {
      const [out, hit] = [this.outside + 3, TOE + 0.75];
      shoe.position.set(holder.position.x, 0.2, out);
      this.stage.scene.add(shoe);
      await this.stage.animate(0.34, (t) => (shoe.position.z = mixed(out, hit, t * t)));
      knock({ pitch: 260, volume: 0.9, length: 0.14 });
      for (let i = 0; i < 4; i++)
        knock({
          delay: 0.02 + i * 0.13,
          pitch: 3000 - i * 350,
          volume: 0.45 - i * 0.09,
          length: 0.2,
        });
      void this.stage
        .animate(0.5, (t) => {
          // A little follow-through, then back where it came from.
          shoe.position.z =
            hit - Math.sin(Math.min(t * 5, 1) * Math.PI) * 0.8 + (out - hit) * ease(t);
          shoe.position.y = 0.2 + Math.sin(Math.min(t * 2, 1) * Math.PI) * 0.7;
        })
        .then(() => {
          shoe.removeFromParent();
          disposeOf(shoe);
        });
    } else knock({ pitch: 2600, volume: 0.3, length: 0.12 });
    const side = holder.position.x > 0 ? 1 : -1;
    await this.stage.animate(still ? 0 : shoe ? 0.7 : 0.4, (t) => {
      shade.material.opacity = Math.max(0, 1 - t * 4) * (this.glass ? 0.4 : 1);
      if (shoe) {
        cup.position.set(side * 5 * t, 9 * t - 3 * t * t, -20 * t);
        cup.rotation.set(-9 * t, 0, -side * 5 * t);
      } else cup.position.y = 22 * t * t;
    });
    holder.removeFromParent();
    holder.dispose();
    await this.close();
  }

  private async join(place: number): Promise<void> {
    const holder = this.newCup();
    const full = holder.shade.material.opacity;
    const { cup, shade } = holder;
    this.places.splice(place, 0, holder);
    holder.position.x = placeX(place, this.places.length);
    cup.position.y = 22;
    shade.material.opacity = 0;
    this.group.add(holder);
    await this.close();
    knock({ delay: 0.3, pitch: 1900, volume: 0.6, length: 0.16 });
    knock({ delay: 0.42, pitch: 2500, volume: 0.3, length: 0.1 });
    await this.stage.animate(calm() ? 0 : 0.5, (t) => {
      const fall = Math.min(t / 0.6, 1);
      const bounce = clamp((t - 0.6) / 0.4, 0, 1);
      cup.position.y = 22 * (1 - fall * fall) + Math.sin(bounce * Math.PI) * 0.35;
      shade.material.opacity = full * fall ** 3;
    });
    cup.position.y = 0;
  }

  /** Each cup hops and lands in another colour, one after the other. */
  private async paint(colours: readonly number[]): Promise<void> {
    const cups = this.places.map((h, i) => ({
      h,
      from: h.coat.color.clone(),
      to: new THREE.Color(PALETTE[colours[i]]),
    }));
    chime(
      cups.map((_, i) => 1100 + i * 260),
      0.06,
    );
    const hop = calm() ? 0 : 0.5;
    await this.stage.animate(0.65, (t) =>
      cups.forEach(({ h, from, to }, i) => {
        const k = clamp(t * 1.6 - (0.6 * i) / cups.length, 0, 1);
        h.coat.color.lerpColors(from, to, ease(k));
        h.cup.position.y = Math.sin(k * Math.PI) * hop;
      }),
    );
  }

  /** A chopp falls in front of the cups, bursts into foam and rolls off the table. */
  private async spill(): Promise<void> {
    this.dry();
    const wet = puddle(2 * this.half - 0.7, 6.3);
    this.wet = wet;
    const still = calm();
    const mug = chopp(this.stage.look);
    const drops = splash(["#f0a52a", "#fff3d6", "#ffffff"]);
    drops.mesh.position.set(0, 0.3, SPILL_Z);
    const spread = (t: number) => {
      const k = 1 - (1 - t) ** 3;
      // It opens from where the beer fell.
      wet.scale.set(0.1 + 0.9 * k, 0.1 + 0.9 * k, 1);
      wet.position.z = SPILL_Z * (1 - k);
    };
    spread(0);
    if (still) {
      this.group.add(wet);
      spread(1);
      this.stage.draw();
      return;
    }
    const low = 0.88;
    this.stage.scene.add(mug);
    await this.stage.animate(0.42, (t) => {
      mug.position.set(0, mixed(17, low, t * t), SPILL_Z);
      mug.rotation.set(t * 5, 0, 0.9 * (1 - t));
    });
    knock({ pitch: 300, volume: 0.9, length: 0.2 });
    for (let i = 0; i < 5; i++)
      knock({ delay: i * 0.05, pitch: 3200 + i * 500, volume: 0.4 - i * 0.06, length: 0.12 });
    knock({ delay: 0.05, pitch: 4800, volume: 0.22, length: 1.1, even: true });
    this.group.add(wet);
    this.stage.scene.add(drops.mesh);
    await this.stage.animate(1.15, (t) => {
      spread(Math.min(1, t * 1.5));
      drops.at(Math.min(1, t * 1.2));
      // The cups jump with the blow.
      const jump = Math.max(0, Math.sin(t * 16)) * 0.22 * Math.max(0, 1 - t * 2.5);
      this.places.forEach((h, i) => (h.cup.position.y = i % 2 ? jump : jump * 0.6));
      const roll = clamp((t - 0.12) / 0.88, 0, 1) ** 1.6;
      mug.position.set(0, low + Math.abs(Math.sin(t * 9)) * 0.7 * Math.max(0, 1 - t * 2), 0);
      mug.position.z = SPILL_Z + roll * (this.outside - SPILL_Z + 2);
      mug.rotation.set(5 + (mug.position.z - SPILL_Z) / low, 0, 0);
    });
    for (const h of this.places) h.cup.position.y = 0;
    this.stage.scene.remove(mug, drops.mesh);
    disposeOf(drops.mesh);
    disposeOf(mug, [this.stage.look.clear]);
  }

  /** The lamp goes out and leaves the light of the bar, or it comes back. */
  private async dim(on: boolean): Promise<void> {
    if (on) this.lit ??= this.stage.lampPower;
    const lit = this.lit ?? this.stage.lampPower;
    if (!on) this.lit = null;
    /** From dark (0) to as it was (1). */
    const light = (k: number) => {
      this.stage.ambient = mixed(DIM, 1, k);
      this.room.shine(lit * k);
    };
    knock({ pitch: 1400, volume: 0.5 });
    // It flickers before it goes.
    if (on && !calm())
      await this.stage.animate(0.45, (t) => light(Math.sin(t * 26) > 0 ? 1 : 0.15));
    await this.stage.animate(on ? 0.2 : 0.35, (t) => light(on ? 1 - t : t));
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
