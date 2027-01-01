/**
 * Ludo's 3D table: the board, everyone's tokens and a small tray for the die, beside the board
 * in a wide window and in front of it in a tall one. It shows what the server decided
 * (`show.ts`): the die's path comes from a recording, turned beforehand so the server's number
 * is what lands on top (docs/adr/0017).
 */
import * as THREE from "three";
import { clatter, dieGeometry, dieMaterial } from "$lib/stage/dice/die";
import { flight, swapFaces, topOf, type Flight } from "$lib/stage/dice/throws";
import { calm, clamp, ease } from "$lib/stage/ease";
import { chime, knock } from "$lib/stage/knock";
import { FLOOR } from "$lib/stage/room";
import type { Shot } from "$lib/stage/stage";
import {
  contact,
  painted,
  slab,
  standard,
  turned as spun,
  vec,
  type Contact,
} from "$lib/stage/surfaces";
import { Table3D, type TableOptions } from "$lib/stage/table";
import {
  COLOURS,
  HALF,
  offerAt,
  placed,
  print,
  spotOf,
  turned,
  wayOf,
  type Offer,
  type Placed,
  type Spot,
} from "./board";
import { CASA, type Side } from "./rules";
import {
  between,
  DROP_S,
  EATEN_S,
  FLIGHT_S,
  HOP_S,
  LIFT_S,
  type Hop,
  type LudoAsks,
  type LudoShow,
} from "./show";

/** The top of the board. */
const TOP = 0.2;
/** The tray is generala's felt, smaller: the recorded throws fit in it. */
const TRAY = 0.62;
/** Where the die waits for its number, in the tray's own measures: where a throw begins. */
const HAND = vec(2.385, 3.19, 1.71);
const HOP_HEIGHT = 0.55;
/** The rings: what can move, what the hint would move, and where a rival gets eaten. */
const [CAN, HINT, EATS] = ["#fde047", "#ffffff", "#f43f5e"];

/** The printed board, from the same drawing as the flat one. */
function printed(home: number): THREE.CanvasTexture {
  return painted(2048, 2048, (c, n) => {
    c.scale(n / (2 * HALF), n / (2 * HALF));
    c.translate(HALF, HALF);
    for (const s of print(home)) {
      c.fillStyle = s.fill;
      c.beginPath();
      if (s.kind === "circle") c.arc(s.at[0], s.at[1], s.r, 0, 7);
      else for (const [x, z] of s.points) c.lineTo(x, z);
      c.fill();
    }
  });
}

/** A token's profile: a foot, a waist and a head. */
const PAWN = [
  [0, 0],
  [0.33, 0],
  [0.35, 0.05],
  [0.33, 0.12],
  [0.22, 0.2],
  [0.13, 0.42],
  [0.12, 0.5],
  [0.17, 0.53],
  [0.13, 0.57],
  [0.19, 0.64],
  [0.21, 0.74],
  [0.17, 0.85],
  [0.08, 0.92],
  [0, 0.94],
];

/** A ring lying on the board, edged in black so it shows on any of its colours. */
function ring(inner: number, outer: number): Ring {
  const flat = (from: number, to: number, color: string) =>
    new THREE.Mesh(
      new THREE.RingGeometry(from, to, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }),
    );
  const mesh: Ring = flat(inner, outer, CAN);
  const edge = flat(inner - 0.05, outer + 0.05, "#1c0f05");
  edge.position.z = -0.004;
  mesh.add(edge);
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  return mesh;
}
type Ring = THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;

interface Token {
  seat: number;
  token: number;
  mesh: THREE.Mesh;
  shade: Contact;
}

/** A throw on screen, from the die going up to it lying still. */
interface Toss {
  time: number;
  /** When it is let go; not known while the server hasn't answered. */
  release: number;
  flight: Flight | null;
  from: { position: THREE.Vector3; turn: THREE.Quaternion };
  heard: boolean;
  done: () => void;
}

export type BoardOptions = TableOptions & LudoAsks;

class LudoBoard extends Table3D implements LudoShow {
  private readonly options: BoardOptions;
  private readonly tray = new THREE.Group();
  private readonly die = new THREE.Group();
  private readonly cube: THREE.Mesh;
  private readonly dieShade: Contact;
  private readonly pawn = spun(PAWN, 32);
  private readonly inks = COLOURS.map((color) => standard({ color, roughness: 0.3 }));
  private readonly unders: Ring[];
  private readonly marks: Ring[];
  private tokens: Token[] = [];
  private sides: readonly Side[] = [];
  private offers: readonly Offer[] = [];
  private toss: Toss | null = null;
  private number = 6;
  /** The move being shown; a newer picture takes over. */
  private walk = 0;

  constructor(canvas: HTMLCanvasElement, options: BoardOptions) {
    super(canvas, options);
    this.options = options;
    const { look, scene } = this.stage;
    const frame = {
      w: 16.2,
      d: 16.2,
      r: 0.5,
      h: TOP + 0.12 - FLOOR,
      y: FLOOR,
      bevel: 0.1,
      stands: true,
    };
    const { felt, trim } = look;
    scene.add(slab({ ...frame, hole: { w: 15, d: 15, r: 0.05 }, material: trim }));
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * HALF, 2 * HALF),
      // The lamp is strong: the ink is darkened so the colours stay as they are printed.
      standard({
        map: printed(options.home),
        color: "#a4b4d6",
        roughness: 0.7,
        shine: 0.3,
      }),
    );
    face.rotation.x = -Math.PI / 2;
    face.position.y = TOP;
    scene.add(face);

    const wall = {
      w: 9.5,
      d: 7.5,
      r: 1,
      h: 0.85,
      y: FLOOR,
      bevel: 0.12,
      material: trim,
      stands: true,
    };
    this.cube = new THREE.Mesh(dieGeometry(), dieMaterial());
    this.die.add(this.cube);
    this.dieShade = contact(look, 1.75, 0.02);
    this.tray.add(
      slab({ ...wall, hole: { w: 8.5, d: 6.5, r: 0.55 }, inside: 0 }),
      slab({ w: 8.9, d: 6.9, r: 0.7, h: 0.1, y: -0.1, bevel: 0.01, material: felt }),
      this.die,
      this.dieShade,
    );
    this.tray.scale.setScalar(TRAY);
    this.tray.position.y = FLOOR * (1 - TRAY);
    scene.add(this.tray);

    this.unders = Array.from({ length: 4 }, () => ring(0.4, 0.54));
    this.marks = Array.from({ length: 4 }, () => ring(0.24, 0.38));
    scene.add(...this.unders, ...this.marks);

    this.lie(0);
    this.stage.onLayout = (tall) => this.layout(tall);
    this.stage.cut(this.opening);
    void this.stage.go(this.play, 1.4);
  }

  // --- shots ----------------------------------------------------------------------------

  /** The board and the tray: the only shot, so nothing moves under a token on its way. */
  private readonly play = (): Shot =>
    this.stage.tall
      ? { side: 8.1, top: 0.8, back: -8.1, front: 13.2, tilt: 1.22, spread: 0.72 }
      : { x: 3, side: 11.3, top: 0.8, back: -8.1, front: 8.1, tilt: 1.16, spread: 0.8 };

  private readonly opening = (): Shot => ({ ...this.play(), tilt: 0.7 });

  private layout(tall: boolean): void {
    const [x, z] = tall ? [0, 10.75] : [11.3, 3.2];
    this.tray.position.x = x;
    this.tray.position.z = z;
    this.room.layout(
      tall
        ? { siphon: [-6, 11.2], glass: [-4.4, 10] }
        : { siphon: [12.6, -5.2], glass: [10.4, -4.2], mate: [-10.6, 3], peanuts: [-11, -3] },
      tall,
    );
  }

  // --- LudoShow -------------------------------------------------------------------------

  set(sides: readonly Side[], die: number | null): void {
    this.walk++;
    if (this.toss) this.land();
    this.sides = sides;
    this.stand(false);
    if (die && die !== this.number) {
      this.number = die;
      this.lie(die);
    }
    this.stage.draw();
  }

  offer(offers: readonly Offer[], hinted: number | null): void {
    this.offers = offers;
    this.unders.forEach((under, i) => {
      const [o, mark] = [offers[i], this.marks[i]];
      under.visible = mark.visible = Boolean(o);
      if (!o) return;
      const strong = hinted === o.token;
      under.position.set(o.from[0], TOP + 0.02, o.from[1]);
      under.scale.setScalar(strong ? 1.35 : 1);
      under.material.color.set(strong ? HINT : CAN);
      mark.position.set(o.to[0], TOP + 0.015, o.to[1]);
      mark.scale.setScalar(o.eats ? 1.5 : strong ? 1.2 : 1);
      mark.material.color.set(o.eats ? EATS : strong ? HINT : CAN);
    });
    this.stage.draw();
  }

  shake(): void {
    if (this.toss) this.land();
    const { position, quaternion } = this.die;
    const toss: Toss = {
      time: 0,
      release: Infinity,
      flight: null,
      from: { position: position.clone(), turn: quaternion.clone() },
      heard: false,
      done: () => {},
    };
    this.toss = toss;
    if (calm()) return;
    knock({ pitch: 1500, volume: 0.2 });
    void this.stage.loop((dt) => {
      if (this.toss !== toss) return true;
      toss.time += dt / this.options.pace();
      this.pose(toss);
      if (!toss.flight || toss.time < toss.release + DROP_S + toss.flight.seconds) return false;
      this.land();
      return true;
    });
  }

  roll({ die, seed }: { die: number; seed: number }): Promise<void> {
    if (this.toss?.flight) this.land();
    if (!this.toss) this.shake();
    const toss = this.toss!;
    this.number = die;
    toss.flight = flight(1, seed);
    toss.release = Math.max(toss.time, LIFT_S);
    this.cube.quaternion.set(...swapFaces(die, topOf(toss.flight.at(0, Infinity).turn)));
    if (calm()) this.land();
    return new Promise((done) => {
      if (this.toss === toss) toss.done = done;
      else done();
    });
  }

  async move({ seat, token, start, end, eaten }: Hop): Promise<void> {
    const mine = ++this.walk;
    const { arm } = this.sides[seat];
    const walker = this.find(seat, token);
    if (!calm()) {
      const way = wayOf(arm, start, end, token).map(this.near);
      const count = way.length - 1;
      let on = 0;
      walker.mesh.scale.setScalar(1);
      await this.stage.animate(count * HOP_S * this.options.pace(), (t) => {
        if (mine !== this.walk) return;
        const at = Math.min(t * count, count - 1e-6);
        const i = Math.floor(at);
        if (i !== on) knock({ pitch: 700, volume: 0.25 });
        on = i;
        const height = Math.sin((at - i) * Math.PI) * HOP_HEIGHT;
        this.lift(walker, between(way[i], way[i + 1], ease(at - i)), height);
      });
    }
    if (mine !== this.walk) return;
    knock({ pitch: 480, volume: 0.4 });
    this.put(seat, token, end);
    if (eaten.length) {
      knock({ pitch: 240, volume: 0.6, length: 0.12 });
      if (!calm()) await this.sendHome(eaten, mine);
      if (mine !== this.walk) return;
      for (const e of eaten) this.put(e.seat, e.token, CASA);
    }
    this.stand(true);
  }

  cheer(): void {
    chime([900, 1200, 1500, 1900, 2400], 0.12);
    void this.room.wobble(this.room.lamp, 0.05);
  }

  protected tapGame(event: MouseEvent): boolean {
    const at = this.stage.touch(event, TOP);
    if (!at) return false;
    if (Math.max(Math.abs(at.x), Math.abs(at.z)) < HALF + 0.6) {
      const offer = offerAt(this.offers, [at.x, at.z]);
      if (offer) this.options.pick(offer.token);
      return true;
    }
    if (!this.stage.pick(event, [this.tray])) return false;
    this.options.throwIt();
    return true;
  }

  // --- the tokens -----------------------------------------------------------------------

  private readonly near = (spot: Spot): Spot => turned(spot, -this.options.home);

  private find(seat: number, token: number): Token {
    return this.tokens.find((t) => t.seat === seat && t.token === token)!;
  }

  private put(seat: number, token: number, step: number): void {
    this.sides = this.sides.map((s, i) =>
      i === seat ? { ...s, tokens: s.tokens.map((x, j) => (j === token ? step : x)) } : s,
    );
  }

  private lift({ mesh, shade }: Token, [x, z]: Spot, height: number): void {
    mesh.position.set(x, TOP + height, z);
    shade.position.set(x, TOP + 0.01, z);
    shade.material.opacity = 0.8 * (1 - clamp(height / 1.5, 0, 1));
  }

  /** Everyone's tokens where the rules have them: at once, or making room for each other. */
  private stand(slowly: boolean): void {
    const places = placed(this.sides, this.options.home);
    if (places.length !== this.tokens.length) this.deal(places);
    const mine = this.walk;
    const from = this.tokens.map(({ mesh }) => ({
      at: [mesh.position.x, mesh.position.z] as Spot,
      size: mesh.scale.x,
    }));
    void this.stage.animate(slowly && !calm() ? 0.12 : 0, (t) => {
      if (mine !== this.walk) return;
      places.forEach(({ at, size }, i) => {
        const token = this.tokens[i];
        token.mesh.scale.setScalar(from[i].size + (size - from[i].size) * t);
        this.lift(token, between(from[i].at, at, t), 0);
      });
    });
  }

  private deal(places: readonly Placed[]): void {
    const { look, scene } = this.stage;
    for (const { mesh, shade } of this.tokens) scene.remove(mesh, shade);
    this.tokens = places.map(({ seat, token }) => {
      const mesh = new THREE.Mesh(this.pawn, this.inks[this.sides[seat].arm]);
      const shade = contact(look, 1.1);
      scene.add(mesh, shade);
      return { seat, token, mesh, shade };
    });
  }

  private sendHome(eaten: Hop["eaten"], mine: number): Promise<void> {
    const flying = eaten.map((e) => {
      const { arm } = this.sides[e.seat];
      const [from, to] = [spotOf(arm, e.start), spotOf(arm, CASA, e.token)].map(this.near);
      return { token: this.find(e.seat, e.token), from, to };
    });
    return this.stage.animate(EATEN_S * this.options.pace(), (t) => {
      if (mine !== this.walk) return;
      for (const { token, from, to } of flying) {
        this.lift(token, between(from, to, ease(t)), Math.sin(t * Math.PI) * 2.2);
        token.mesh.rotation.x = t < 1 ? t * Math.PI * 2 : 0;
      }
    });
  }

  // --- the die --------------------------------------------------------------------------

  /** The die with this number up, lying as some throw left it. */
  private lie(number: number): void {
    const lying = flight(1, 2 * number).at(0, Infinity);
    this.die.position.set(...lying.position);
    this.die.quaternion.set(...lying.turn);
    this.cube.quaternion.set(...swapFaces(number || this.number, topOf(lying.turn)));
    this.ground();
  }

  /** Puts the die where it is `toss.time` seconds in: up and turning, then thrown. */
  private pose(toss: Toss): void {
    const { time, release } = toss;
    const side = toss.flight?.mirror ?? 1;
    const flown = time - release - DROP_S;
    if (toss.flight && flown >= 0) {
      const { position, turn } = toss.flight.at(0, flown);
      this.die.position.set(...position);
      this.die.quaternion.set(...turn);
      if (!toss.heard) {
        toss.heard = true;
        clatter(toss.flight, 1, this.options.pace());
      }
    } else {
      const up = ease(clamp(time / LIFT_S, 0, 1));
      const over = ease(clamp((time - release) / DROP_S, 0, 1));
      const hand = vec(HAND.x * side * over, HAND.y, HAND.z);
      this.die.position.lerpVectors(toss.from.position, hand, up);
      const spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(time * 11, time * 7, 0));
      this.die.quaternion.copy(toss.from.turn).multiply(spin);
      if (toss.flight) {
        const first = new THREE.Quaternion(...toss.flight.at(0, 0).turn);
        this.die.quaternion.slerp(first, over);
      }
    }
    this.ground();
  }

  /** Ends the throw where it was going. */
  private land(): void {
    const { toss } = this;
    if (!toss) return;
    this.toss = null;
    if (toss.flight) {
      const { position, turn } = toss.flight.at(0, FLIGHT_S);
      this.die.position.set(...position);
      this.die.quaternion.set(...turn);
    } else {
      this.die.position.copy(toss.from.position);
      this.die.quaternion.copy(toss.from.turn);
    }
    this.ground();
    toss.done();
    this.stage.draw();
  }

  private ground(): void {
    const { x, y, z } = this.die.position;
    this.dieShade.position.set(x, 0.02, z);
    this.dieShade.material.opacity = 1 - clamp((y - 0.5) / 2, 0, 1);
  }

  override dispose(): void {
    if (this.toss) this.land();
    this.walk++;
    super.dispose();
    this.pawn.dispose();
    for (const ink of this.inks) ink.dispose();
  }
}

export const openBoard = (canvas: HTMLCanvasElement, options: BoardOptions): LudoBoard =>
  new LudoBoard(canvas, options);
