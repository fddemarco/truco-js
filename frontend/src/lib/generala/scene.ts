/**
 * Generala's 3D table: a wooden tray with felt, a leather cup, five dice and the rack where the
 * ones set aside stand. It throws what the server rolled (`show.ts`): the path comes from a
 * recording, and each die is turned inside its path before it leaves the cup, so the server's
 * number is what lands on top (docs/adr/0017).
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { calm, clamp, ease, mixed } from "$lib/stage/ease";
import { chime, knock } from "$lib/stage/knock";
import { FLOOR } from "$lib/stage/room";
import type { Shot } from "$lib/stage/stage";
import {
  contact,
  painted,
  shadowed,
  slab,
  standard,
  turned,
  vec,
  type Contact,
  type Look,
} from "$lib/stage/surfaces";
import { Table3D, type TableOptions } from "$lib/stage/table";
import { LIFT_S, SHAKE_S, TIP_S, type DiceShow, type Throw } from "./show";
import { flight, swapFaces, topOf, type Flight } from "./throws";

const DICE = 5;
const CUP_HEIGHT = 2.7;
/** The rack in front of the player, where the dice set aside stand. */
const RACK = { z: 4.75, y: 0.62, gap: 1.5 };
const UP = vec(0, 1, 0);
const UPSIDE_DOWN = new THREE.Quaternion().setFromAxisAngle(vec(1, 0, 0), Math.PI);
/** The middle of the felt a die can lie on, and how far apart two must be. */
const FELT = { x: 3.4, z: 2.4, apart: 1.4 };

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
function dieMaterial(): THREE.MeshStandardMaterial {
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

function dieGeometry(): THREE.BufferGeometry {
  const geometry = new RoundedBoxGeometry(1, 1, 1, 4, 0.15);
  const { uv } = geometry.attributes;
  const perSide = uv.count / 6;
  for (let i = 0; i < uv.count; i++) {
    const side = Math.floor(i / perSide);
    uv.setXY(i, ((side % 3) + uv.getX(i)) / 3, (1 - Math.floor(side / 3) + uv.getY(i)) / 2);
  }
  return geometry;
}

/** `turn` with its yaw taken out, so a die set aside stands straight with the same number up. */
function straight(turn: THREE.Quaternion): THREE.Quaternion {
  const flat = vec(1, 0, 0).applyQuaternion(turn);
  if (Math.abs(flat.y) > 0.7) flat.set(0, 1, 0).applyQuaternion(turn);
  const yaw = Math.atan2(-flat.z, flat.x);
  return [0, 1, 2, 3]
    .map((k) =>
      new THREE.Quaternion().setFromAxisAngle(UP, -yaw + (k * Math.PI) / 2).multiply(turn),
    )
    .reduce((best, q) => (Math.abs(q.dot(turn)) > Math.abs(best.dot(turn)) ? q : best));
}

/** A die: the group follows its path; the cube inside is turned to show the right number. */
class Die extends THREE.Group {
  readonly cube: THREE.Mesh;
  readonly shade: Contact;
  /** Its place on the rack, or null on the felt. */
  slot: number | null = null;
  /** Where it landed. */
  home = { position: vec(0, 0.5, 0), turn: new THREE.Quaternion() };
  /** The slide it is on; a newer one takes over. */
  slide = 0;

  constructor(cube: THREE.Mesh, shade: Contact) {
    super();
    this.cube = shadowed(cube);
    this.shade = shade;
    this.visible = false;
    this.add(this.cube);
  }
}

/** A throw on screen, from the dice going in the cup to the last one lying still. */
interface Toss {
  rolling: number[];
  from: THREE.Vector3[];
  time: number;
  /** When the cup tips over; not known while the server hasn't answered. */
  release: number;
  flight: Flight | null;
  heard: boolean;
  done: () => void;
}

function cupMesh(look: Look): THREE.Group {
  const group = new THREE.Group();
  const [mouth, base, h] = [1.3, 1.08, CUP_HEIGHT];
  group.add(
    shadowed(
      new THREE.Mesh(
        turned([
          [mouth, 0],
          [mouth + 0.07, 0.03],
          [mouth + 0.07, 0.2],
          [mouth, 0.24],
          [base + 0.06, h - 0.36],
          [base + 0.1, h - 0.32],
          [base + 0.1, h - 0.12],
          [base, h],
          [0, h],
        ]),
        look.leather,
      ),
    ),
    new THREE.Mesh(
      turned([
        [mouth, 0],
        [mouth - 0.1, 0.04],
        [base - 0.06, h - 0.12],
        [0, h - 0.12],
      ]),
      look.lining,
    ),
  );
  const thread = standard({ color: "#c9a26a", roughness: 0.9 });
  for (const [r, y] of [
    [mouth + 0.02, 0.3],
    [base + 0.075, h - 0.42],
  ]) {
    const stitch = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 6, 48), thread);
    stitch.rotation.x = Math.PI / 2;
    stitch.position.y = y;
    group.add(stitch);
  }
  return group;
}

export interface DiceOptions extends TableOptions {
  /** A tap on a die, and on the cup. */
  pick: (die: number) => void;
  throwIt: () => void;
  /** The factor on a throw's times. */
  pace: () => number;
}

class DiceTable extends Table3D implements DiceShow {
  private readonly dice: Die[];
  private readonly cup: THREE.Group;
  private readonly cupShade: Contact;
  private readonly options: DiceOptions;
  private rest = vec(0, 0, 0);
  private toss: Toss | null = null;
  private rattling = false;
  private values: readonly number[] = [];

  constructor(canvas: HTMLCanvasElement, options: DiceOptions) {
    super(canvas, options);
    this.options = options;
    const { look, scene } = this.stage;
    const trim = look.trim;
    const tray = { w: 9.5, d: 7.5, r: 1, h: 0.85, y: FLOOR, bevel: 0.12, material: trim };
    scene.add(
      slab({ ...tray, hole: { w: 8.5, d: 6.5, r: 0.55 } }),
      slab({ w: 8.9, d: 6.9, r: 0.7, h: 0.1, y: -0.1, bevel: 0.01, material: look.felt }),
    );
    const rack = slab({ w: 8.3, d: 1.75, r: 0.5, h: 0.24, y: FLOOR, bevel: 0.08, material: trim });
    rack.position.z = RACK.z;
    scene.add(rack);
    for (let slot = 0; slot < DICE; slot++) {
      const mark = slab({
        w: 1.2,
        d: 1.2,
        r: 0.16,
        h: 0.022,
        y: RACK.y - 0.504,
        bevel: 0.005,
        material: look.felt,
      });
      mark.position.copy(this.place(slot)).setY(0);
      scene.add(mark);
    }

    const [geometry, material] = [dieGeometry(), dieMaterial()];
    this.dice = Array.from(
      { length: DICE },
      () => new Die(new THREE.Mesh(geometry, material), contact(look, 1.75)),
    );
    for (const die of this.dice) scene.add(die, die.shade);
    this.cup = cupMesh(look);
    this.cupShade = contact(look, 4, FLOOR + 0.015);
    scene.add(this.cup, this.cupShade);

    this.stage.onLayout = (tall) => this.layout(tall);
    this.stage.cut(this.home);
    void this.stage.go(this.play, 1.6);
  }

  // --- shots ----------------------------------------------------------------------------

  private readonly home = (): Shot =>
    this.stage.tall
      ? { side: 5.6, top: 8.5, back: -7, front: 5.5, tilt: 0.3, height: 2.6, spread: 0.7 }
      : { side: 11, top: 6.5, back: -7, front: 5.5, tilt: 0.3, height: 1.6, spread: 0.95 };

  /** The cup and the tray, at an angle. */
  private readonly play = (): Shot => ({
    x: this.stage.tall ? 0 : 0.7,
    side: this.stage.tall ? 4.9 : 7.2,
    top: 0.6,
    back: this.stage.tall ? -5.6 : -3.9,
    front: 5.6,
    tilt: 0.92,
  });

  /** The dice once they lie still, from higher up: the numbers are what matters. */
  private readonly read = (): Shot => ({
    x: this.stage.tall ? 0 : 0.7,
    side: this.stage.tall ? 4.9 : 6.9,
    top: 0.6,
    back: -3.9,
    front: 5.6,
    tilt: 1.18,
  });

  private layout(tall: boolean): void {
    this.rest = tall ? vec(2.4, CUP_HEIGHT + FLOOR, -5.6) : vec(6.6, CUP_HEIGHT + FLOOR, -1.2);
    if (!this.toss) this.park();
    this.room.layout(
      tall
        ? { siphon: [-3, -6.4], glass: [-1.1, -5.9] }
        : { siphon: [-8.3, -2.2], glass: [-6.4, -0.6], peanuts: [-7.8, 2.8], mate: [7.6, -6] },
      tall,
    );
  }

  // --- DiceShow -------------------------------------------------------------------------

  set(dice: readonly number[], kept: readonly number[]): void {
    if (this.toss) {
      // The dice are still rolling to these very numbers: let them. A throw that never came
      // (the server refused it) is called off.
      if (this.toss.flight && dice.every((n, i) => n === this.values[i])) return;
      this.stop();
    }
    if (!dice.length) return;
    if (dice.some((n, i) => n !== this.values[i] || !this.dice[i].visible)) this.lay(dice);
    this.keep(kept);
  }

  shake(kept: readonly number[]): void {
    this.stop();
    this.keep(kept);
    this.start(kept);
  }

  roll({ dice, kept, seed }: Throw): Promise<void> {
    if (this.toss?.flight) this.stop();
    if (!this.toss) {
      this.keep(kept);
      this.start(kept);
    }
    const toss = this.toss!;
    const { rolling } = toss;
    this.values = dice;
    toss.flight = flight(rolling.length, seed);
    toss.release = Math.max(toss.time, LIFT_S + SHAKE_S);
    rolling.forEach((index, i) => {
      const { turn } = toss.flight!.at(i, Infinity);
      this.dice[index].cube.quaternion.set(...swapFaces(dice[index], topOf(turn)));
    });
    if (calm()) this.stop();
    return new Promise((done) => {
      if (this.toss === toss) toss.done = done;
      else done();
    });
  }

  cheer(): void {
    chime([900, 1200, 1500, 1900, 2400], 0.12);
    void this.room.wobble(this.room.lamp, 0.05);
    if (calm()) return;
    const from = this.dice.map((die) => die.position.y);
    void this.stage.animate(1.1, (t) => {
      if (this.toss) return;
      this.dice.forEach((die, i) => {
        die.position.y = from[i] + Math.sin(clamp(t * 2.2 - i * 0.25, 0, 1) * Math.PI) * 1.4;
      });
      this.ground();
    });
  }

  protected tapGame(event: MouseEvent): boolean {
    const die = this.stage.pick(
      event,
      this.dice.filter((d) => d.visible),
    );
    if (die) {
      if (!this.toss) this.options.pick(this.dice.indexOf(die));
      return true;
    }
    if (!this.stage.pick(event, [this.cup])) return false;
    this.options.throwIt();
    if (!this.toss) void this.rattle();
    return true;
  }

  // --- a throw --------------------------------------------------------------------------

  /** The dice not kept go in the cup, which goes up and shakes until `release`. */
  private start(kept: readonly number[]): void {
    const rolling = this.dice.map((_, i) => i).filter((i) => !kept.includes(i));
    const toss: Toss = {
      rolling,
      from: rolling.map((i) => this.dice[i].position.clone()),
      time: 0,
      release: Infinity,
      flight: null,
      heard: false,
      done: () => {},
    };
    for (const i of rolling) {
      this.dice[i].slot = null;
      this.dice[i].slide++;
    }
    this.toss = toss;
    if (calm()) return;
    rolling.forEach((_, i) => knock({ delay: 0.25 + i * 0.05, pitch: 1500, volume: 0.25 }));
    void this.stage.go(this.play, 0.6);
    void this.stage.loop((dt) => {
      if (this.toss !== toss) return true;
      toss.time += dt / this.options.pace();
      this.pose(toss);
      if (!toss.flight || toss.time < toss.release + TIP_S + toss.flight.seconds) return false;
      this.stop();
      return true;
    });
  }

  /** Ends the throw where it was going: the dice lie as they land. */
  private stop(): void {
    const { toss } = this;
    if (!toss) return;
    this.toss = null;
    for (const [i, index] of toss.rolling.entries()) {
      const die = this.dice[index];
      if (toss.flight) this.follow(die, toss.flight, i, Infinity);
      else die.position.copy(toss.from[i]);
      die.scale.setScalar(1);
      die.visible = Boolean(toss.flight) || this.values.length > 0;
      die.home = { position: die.position.clone(), turn: die.quaternion.clone() };
    }
    this.park();
    if (toss.flight) void this.stage.go(this.read, 0.7);
    toss.done();
    this.stage.draw();
  }

  private follow(die: Die, thrown: Flight, i: number, time: number): void {
    const { position, turn } = thrown.at(i, time);
    die.position.set(...position);
    die.quaternion.set(...turn);
  }

  /** Puts the cup and the dice where they are `toss.time` seconds in. */
  private pose(toss: Toss): void {
    const { time, release } = toss;
    const side = toss.flight?.mirror ?? 1;
    const mouth = vec(side * 2, 3.1, 1.4);
    const high = mouth.clone().add(vec(0, 1.3, 0));
    const tipped = new THREE.Quaternion().setFromUnitVectors(
      UP,
      vec(side * 0.77, 0.16, 0.62).normalize(),
    );
    const flown = time - release - TIP_S;

    // Into the cup, one after another.
    const brim = this.rest.clone().add(vec(0, 0.3, 0));
    toss.rolling.forEach((index, i) => {
      const die = this.dice[index];
      if (flown >= 0) {
        die.visible = true;
        die.scale.setScalar(1);
        return this.follow(die, toss.flight!, i, flown);
      }
      const k = clamp((time - i * 0.04) / 0.3, 0, 1);
      die.position.lerpVectors(toss.from[i], brim, ease(k));
      die.position.y += Math.sin(k * Math.PI) * 1.6;
      die.scale.setScalar(1 - 0.2 * k);
      die.visible = k < 1 && this.values.length > 0;
    });

    // Up, a shake, over, and back to its place while the dice roll.
    const { cup } = this;
    const up = ease(clamp((time - 0.4) / (LIFT_S - 0.4), 0, 1));
    const tip = ease(clamp((time - release) / TIP_S, 0, 1));
    const away = ease(clamp((flown - 0.25) / 0.6, 0, 1));
    if (away > 0) {
      cup.position.lerpVectors(mouth, this.rest, away);
      cup.position.y += Math.sin(away * Math.PI) * 2;
      cup.quaternion.slerpQuaternions(tipped, UPSIDE_DOWN, away);
    } else {
      const over = vec(mixed(2, side * 2, tip), high.y, high.z).lerp(mouth, tip);
      cup.position.lerpVectors(this.rest, over, up);
      cup.position.y += Math.sin(up * Math.PI) * 0.8;
      const shaking = up * (1 - tip);
      cup.position.x += Math.sin(time * 40) * 0.24 * shaking;
      cup.position.y += Math.cos(time * 52) * 0.18 * shaking;
      cup.quaternion.slerpQuaternions(UPSIDE_DOWN, tipped, tip);
    }
    if (up === 1 && time < release && Math.random() < 0.3)
      knock({ pitch: 1100 + Math.random() * 900, volume: 0.12 + Math.random() * 0.14 });
    if (flown >= 0 && !toss.heard) {
      toss.heard = true;
      this.clatter(toss.flight!, toss.rolling.length);
    }
    this.ground();
  }

  /** A knock whenever a die changes speed suddenly: a bounce or a crash. */
  private clatter(thrown: Flight, count: number): void {
    const step = 1 / 30;
    const pace = this.options.pace();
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

  // --- the dice at rest -----------------------------------------------------------------

  /** The dice with these numbers, lying as some throw left them. */
  private lay(dice: readonly number[]): void {
    const lying = flight(DICE, 2 * dice.reduce((sum, n) => sum * 7 + n, 0));
    dice.forEach((number, i) => {
      const die = this.dice[i];
      this.follow(die, lying, i, Infinity);
      die.cube.quaternion.set(...swapFaces(number, topOf(lying.at(i, Infinity).turn)));
      die.home = { position: die.position.clone(), turn: die.quaternion.clone() };
      [die.visible, die.slot] = [true, null];
      die.slide++;
    });
    this.values = dice;
    this.ground();
    void this.stage.go(this.read, 0.7);
  }

  private place = (slot: number) => vec((slot - (DICE - 1) / 2) * RACK.gap, RACK.y, RACK.z);

  /** Stands these dice on the rack; the others go back to the felt. */
  private keep(kept: readonly number[]): void {
    const moving = this.dice.filter(
      (die, i) => die.visible && kept.includes(i) !== (die.slot !== null),
    );
    // Those that leave go first, so the others find the rack's places from the left.
    const leaving = moving.filter((d) => d.slot !== null);
    for (const die of leaving) {
      die.slot = null;
      die.home.position = this.free(die);
      void this.slide(die, die.home.position, die.home.turn);
    }
    for (const die of moving.filter((d) => !leaving.includes(d))) {
      const taken = this.dice.map((d) => d.slot);
      die.slot = [0, 1, 2, 3, 4].find((slot) => !taken.includes(slot))!;
      void this.slide(die, this.place(die.slot), straight(die.quaternion));
    }
    this.stage.draw();
  }

  /** Where a die goes back to: where it landed, or the nearest spot no other die is on. */
  private free(die: Die): THREE.Vector3 {
    const others = this.dice.filter((d) => d !== die && d.slot === null && d.visible);
    const clear = (at: THREE.Vector3) =>
      Math.min(
        ...others.map((d) => Math.hypot(at.x - d.home.position.x, at.z - d.home.position.z)),
      );
    const { position } = die.home;
    if (clear(position) >= FELT.apart) return position;
    const spots: THREE.Vector3[] = [];
    for (let x = -FELT.x; x <= FELT.x; x += 0.4)
      for (let z = -FELT.z; z <= FELT.z; z += 0.4) spots.push(vec(x, 0.5, z));
    const room = spots.filter((at) => clear(at) >= FELT.apart);
    return room.reduce((best, at) =>
      at.distanceTo(position) < best.distanceTo(position) ? at : best,
    );
  }

  private slide(die: Die, to: THREE.Vector3, turn: THREE.Quaternion): Promise<void> {
    const mine = ++die.slide;
    const [from, was] = [die.position.clone(), die.quaternion.clone()];
    knock({ delay: 0.2, pitch: 1000, volume: 0.3 });
    return this.stage.animate(calm() ? 0 : 0.26, (t) => {
      if (die.slide !== mine) return;
      die.position.lerpVectors(from, to, ease(t));
      die.position.y += Math.sin(t * Math.PI) * 0.8;
      die.quaternion.slerpQuaternions(was, turn, ease(t));
      this.ground();
    });
  }

  private park(): void {
    this.cup.position.copy(this.rest);
    this.cup.quaternion.copy(UPSIDE_DOWN);
    this.ground();
  }

  private async rattle(): Promise<void> {
    if (this.rattling) return;
    this.rattling = true;
    for (let i = 0; i < 5; i++) knock({ delay: i * 0.07, pitch: 1500, volume: 0.2 });
    await this.stage.animate(0.45, (t) => {
      if (this.toss) return;
      const left = 1 - t;
      this.cup.position.copy(this.rest);
      this.cup.position.x += Math.sin(t * 34) * 0.14 * left;
      this.cup.position.y += Math.abs(Math.sin(t * 9)) * 0.35 * left;
      this.ground();
    });
    this.rattling = false;
  }

  /** Keeps every contact shadow under its thing, fading as it leaves the table. */
  private ground(): void {
    for (const { position: at, shade, visible } of this.dice) {
      const onRack = at.z > 3.8;
      const high = at.y - (onRack ? RACK.y : 0.5);
      const onFelt = Math.abs(at.x) < 4.2 && Math.abs(at.z) < 3.2;
      shade.visible = visible && high < 2 && (onFelt || onRack);
      shade.position.set(at.x, (onRack ? RACK.y - 0.5 : 0) + 0.02, at.z);
      shade.material.opacity = 1 - clamp(high / 2, 0, 1);
    }
    const lifted = this.cup.position.y - this.rest.y;
    this.cupShade.visible = lifted < 2;
    this.cupShade.position.x = this.cup.position.x;
    this.cupShade.position.z = this.cup.position.z;
    this.cupShade.material.opacity = 1 - clamp(lifted / 2, 0, 1);
  }
}

export const openDice = (canvas: HTMLCanvasElement, options: DiceOptions): DiceTable =>
  new DiceTable(canvas, options);
export type { DiceTable };
