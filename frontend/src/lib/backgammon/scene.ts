/**
 * Backgammon's 3D table: an open board on the bar, with a small tray and a leather cup beside it
 * (above it, in a tall window, where the board stands on its end). It throws what the server
 * rolled and moves the checkers where `show.ts` says. Once they lie still the dice go to the
 * middle of the board, where they are bigger and next to what they move.
 */
import * as THREE from "three";
import { CUP_HEIGHT, cupMesh } from "$lib/stage/dice/cup";
import { clatter, dieGeometry, dieMaterial } from "$lib/stage/dice/die";
import { flight, swapFaces, topOf, type Flight } from "$lib/stage/dice/throws";
import { LIFT_S, SHAKE_S, TIP_S } from "$lib/stage/dice/toss";
import { calm, clamp, ease, mixed } from "$lib/stage/ease";
import { knock } from "$lib/stage/knock";
import { FLOOR } from "$lib/stage/room";
import type { Shot } from "$lib/stage/stage";
import {
  contact,
  painted,
  slab,
  standard,
  turned,
  vec,
  type Contact,
  type Surface,
} from "$lib/stage/surfaces";
import { Table3D, type Drag, type TableOptions } from "$lib/stage/table";
import {
  BAR_W,
  columnOf,
  FRAME,
  HALF_D,
  HALF_W,
  LEFT,
  OFF_W,
  OFF_X,
  PITCH,
  pointAt,
  RIGHT,
  spotOf,
  THICK,
  turnTall,
  type Side,
  type Spot,
} from "./layout";
import { CHECKERS, OFF, type Checkers } from "./rules";
import {
  MOVE_S,
  type BoardAsks,
  type BoardDie,
  type BoardShow,
  type BoardTable,
  type Throw,
} from "./show";

/** How high the frame and the bar stand over the points. */
const FRAME_Y = 0.42;
const BAR_Y = 0.14;
const RADIUS = 0.48;
/** A checker picked, and one held by the pointer. */
const PICKED = 0.4;
const HELD = 1.1;
/** The tray is generala's, smaller; the dice on the board are this wide. */
const TRAY = { w: 9.5, d: 7.5 };
const DIE = 0.92;
/** The middle of the board's right half, where the dice end up, and how far apart. */
const DICE_X = BAR_W / 2 + 3 * PITCH;
const DICE_GAP = 1.25;
/** A throw has two; a double is played four times, so then two more come (B3.4). */
const DICE = 4;
/** A tap this close to a point that can be chosen is meant for it. */
const NEARLY = 0.45;

const UP = vec(0, 1, 0);
const turnOf = (x: number, y: number, z: number, angle: number) =>
  new THREE.Quaternion().setFromAxisAngle(vec(x, y, z), angle);
const UPSIDE_DOWN = turnOf(1, 0, 0, Math.PI);
const NONE = new THREE.Quaternion();
/** A checker on its edge in the trough: its axis along the trough. */
const ON_EDGE = turnOf(1, 0, 0, Math.PI / 2);
const ON_EDGE_TALL = turnOf(0, 0, 1, Math.PI / 2);

/** The cube's numbers in the order of the die's sides, and the turn that puts each on top. */
const CUBE = [2, 4, 8, 16, 32, 64];
const FORWARD = turnOf(1, 0, 0, -Math.PI / 2);
const CUBE_TURNS = [
  FORWARD.clone().multiply(turnOf(0, 1, 0, -Math.PI / 2)),
  FORWARD.clone().multiply(turnOf(0, 1, 0, Math.PI / 2)),
  NONE,
  turnOf(1, 0, 0, Math.PI),
  FORWARD,
  FORWARD.clone().multiply(turnOf(0, 1, 0, Math.PI)),
];

/** The points: felt with a triangle for each. */
function pointsPaint(): Surface {
  const [w, d] = [2 * HALF_W, 2 * HALF_D];
  const map = painted(1536, Math.round((1536 * d) / w), (c, width) => {
    const u = width / w;
    c.scale(u, u);
    c.translate(HALF_W, HALF_D);
    c.fillStyle = "#0d5233";
    c.fillRect(-HALF_W, -HALF_D, w, d);
    for (let point = 1; point <= 24; point++) {
      const [x, edge] = [columnOf(point), point <= 12 ? HALF_D : -HALF_D];
      c.beginPath();
      c.moveTo(x - PITCH / 2 + 0.03, edge);
      c.lineTo(x, edge * 0.18);
      c.lineTo(x + PITCH / 2 - 0.03, edge);
      c.closePath();
      c.fillStyle = point % 2 ? "#8f2a1b" : "#d3a562";
      c.fill();
      c.strokeStyle = "rgb(255 226 170 / 0.5)";
      c.lineWidth = 0.035;
      c.stroke();
    }
    // The nap of the cloth.
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = `rgb(${Math.random() < 0.5 ? "0 0 0" : "255 255 255"} / 0.055)`;
      c.fillRect((Math.random() - 0.5) * w, (Math.random() - 0.5) * d, 0.05, 0.02);
    }
  });
  return standard({ map, roughness: 0.95, shine: 0.3 });
}

/** The points' numbers, on the frame: always upright, however the board stands. */
function numberPlates(): THREE.Mesh[] {
  const [across, down] = [6, 4];
  const map = painted(768, 512, (c, w) => {
    const u = w / across;
    c.fillStyle = "#f6dfb0";
    c.font = `700 ${0.72 * u}px ui-sans-serif, system-ui, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 0; i < 24; i++)
      c.fillText(String(i + 1), ((i % across) + 0.5) * u, (Math.floor(i / across) + 0.54) * u);
  });
  const paint = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  return Array.from({ length: 24 }, (_, i) => {
    const plate = new THREE.PlaneGeometry(0.46, 0.46).rotateX(-Math.PI / 2);
    const { uv } = plate.attributes;
    for (let k = 0; k < uv.count; k++)
      uv.setXY(
        k,
        ((i % across) + uv.getX(k)) / across,
        (down - 1 - Math.floor(i / across) + uv.getY(k)) / down,
      );
    return new THREE.Mesh(plate, paint);
  });
}

/** The doubling cube's six numbers on the die's texture: three cells across and two down. */
function cubePaint(): Surface {
  const map = painted(768, 512, (c, w, h) => {
    c.fillStyle = "#f3e7c9";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#1c1410";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "800 130px ui-sans-serif, system-ui, sans-serif";
    CUBE.forEach((n, i) =>
      c.fillText(String(n), ((i % 3) + 0.5) * (w / 3), (Math.floor(i / 3) + 0.53) * (h / 2)),
    );
  });
  return standard({ map, roughness: 0.4 });
}

/** A checker: a disc with rounded edges and a ring turned in each face. */
const checkerShape = () => {
  const [r, h] = [RADIUS, THICK / 2];
  const face = [
    [0, h - 0.015],
    [0.24, h - 0.015],
    [0.27, h - 0.045],
    [0.33, h - 0.045],
    [0.36, h],
    [r - 0.05, h],
    [r - 0.015, h - 0.02],
    [r, h - 0.06],
  ];
  return turned([...face.map(([x, y]) => [x, -y]), ...face.toReversed()], 40);
};

const flat = (colour: string, opacity: number) =>
  new THREE.MeshBasicMaterial({
    color: colour,
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
  });

interface Place {
  position: THREE.Vector3;
  turn: THREE.Quaternion;
}

/** A thing that goes from place to place; a newer move takes over from the one it is on. */
interface Moving {
  /** Where it is, or is going to: "" while the pointer or the cup has it. */
  at: string;
  moves: number;
}
type Mover = THREE.Object3D & Moving;
type Checker = THREE.Mesh & Moving;
const mover = <T extends THREE.Object3D>(thing: T): T & Moving =>
  Object.assign(thing, { at: "", moves: 0 });

type Die = THREE.Group & Moving & { cube: THREE.Mesh; shade: Contact };

/** A throw on screen, from the dice going in the cup to the last one lying still. */
interface Toss {
  /** The dice on the board, and where they were. */
  into: { die: Die; from: THREE.Vector3; size: number }[];
  time: number;
  /** When the cup tips over; not known while the server hasn't answered. */
  release: number;
  flight: Flight | null;
  heard: boolean;
  done: () => void;
}

export interface BoardOptions extends TableOptions {
  asks: BoardAsks;
  /** The factor on the times. */
  pace: () => number;
}

class BoardScene extends Table3D implements BoardShow {
  private readonly options: BoardOptions;
  private readonly board = new THREE.Group();
  private readonly numbers = numberPlates();
  private readonly checkers: [Checker[], Checker[]];
  /** Which checkers are on each point of each side, from the bottom up. */
  private readonly stacks: Checker[][][] = [[], []];
  private readonly light = standard({ color: "#e2cd9c", roughness: 0.4 });
  private readonly dark = standard({ color: "#3a1c12", roughness: 0.3 });
  private readonly starts: THREE.Group[];
  private readonly ends: THREE.Group[];
  private readonly way: THREE.Mesh;
  /** How many there are on a point with some on top of others. */
  private readonly counts: { badge: THREE.Group; number: THREE.Mesh }[];
  private readonly cube: Checker;
  /** The tray, the cup and the dice, in the recorded throws' own units. */
  private readonly tray = new THREE.Group();
  private readonly cup: THREE.Group;
  private readonly cupShade: Contact;
  private readonly cubeShade: Contact;
  private readonly dice: Die[];
  private readonly bone = dieMaterial();
  private readonly spent = dieMaterial();
  private rest = vec(0, 0, 0);
  private toss: Toss | null = null;
  private table: BoardTable | null = null;
  private tall = false;

  constructor(canvas: HTMLCanvasElement, options: BoardOptions) {
    super(canvas, options);
    this.options = options;
    const { look, scene } = this.stage;
    this.build();

    const disc = checkerShape();
    const fifteen = () =>
      Array.from({ length: CHECKERS }, () => {
        const checker = mover(new THREE.Mesh(disc, this.light));
        // Inside it, on what it lies: the board, or the checker under it.
        checker.add(contact(look, 1.45, 0.012 - THICK / 2));
        return checker;
      });
    this.checkers = [fifteen(), fifteen()];
    scene.add(...this.checkers.flat(), ...this.numbers);

    const hidden = <T extends THREE.Object3D>(thing: T): T => {
      thing.visible = false;
      scene.add(thing);
      return thing;
    };
    const ring = new THREE.TorusGeometry(RADIUS + 0.03, 0.05, 8, 40).rotateX(Math.PI / 2);
    const gold = flat("#ffd257", 1);
    // Gold on ivory needs an edge.
    const rim = new THREE.TorusGeometry(RADIUS + 0.1, 0.04, 8, 40).rotateX(Math.PI / 2);
    const ink = flat("#2a1206", 0.75);
    const ringed = (...more: THREE.Mesh[]) => {
      const group = new THREE.Group();
      group.add(...more, new THREE.Mesh(rim, ink), new THREE.Mesh(ring, gold));
      return hidden(group);
    };
    this.starts = Array.from({ length: CHECKERS }, () => ringed());
    const patch = new THREE.CircleGeometry(RADIUS, 36).rotateX(-Math.PI / 2);
    const glow = flat("#ffb21c", 0.7);
    this.ends = Array.from({ length: DICE + 2 }, () => ringed(new THREE.Mesh(patch, glow)));
    const sheet = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.way = hidden(new THREE.Mesh(sheet, flat("#ffd257", 0.4)));

    const coin = new THREE.CircleGeometry(0.31, 32).rotateX(-Math.PI / 2);
    const night = flat("#160a05", 0.9);
    this.counts = Array.from({ length: 6 }, () => {
      const badge = new THREE.Group();
      const number = new THREE.Mesh(this.numbers[0].geometry, this.numbers[0].material);
      number.position.y = 0.006;
      badge.add(new THREE.Mesh(coin, night), number);
      return { badge: hidden(badge), number };
    });

    const box = dieGeometry();
    this.cube = mover(hidden(new THREE.Mesh(box, cubePaint())));
    this.cube.scale.setScalar(0.95);

    this.spent.color.set("#6f6250");
    this.dice = Array.from({ length: DICE }, () => {
      const cube = new THREE.Mesh(box, this.bone);
      const die = Object.assign(mover(new THREE.Group()), { cube, shade: contact(look, 1.75) });
      die.add(cube);
      die.visible = false;
      return die;
    });
    this.cup = cupMesh(look);
    this.cupShade = contact(look, 4, FLOOR + 0.015);
    this.cubeShade = contact(look, 1.6, BAR_Y + 0.01);
    this.tray.add(
      slab({
        ...TRAY,
        r: 1,
        h: 0.85,
        y: FLOOR,
        bevel: 0.12,
        hole: { w: 8.5, d: 6.5, r: 0.55 },
        stands: true,
        inside: 0,
        material: look.trim,
      }),
      slab({ w: 8.9, d: 6.9, r: 0.7, h: 0.1, y: -0.1, bevel: 0.01, material: look.felt }),
      this.cup,
      this.cupShade,
      ...this.dice,
      ...this.dice.map((die) => die.shade),
    );
    scene.add(this.board, this.tray, this.cubeShade);

    this.stage.onLayout = (tall) => this.layout(tall);
    this.stage.onDraw = () => this.shadeAll();
    this.stage.cut(this.home);
    void this.stage.go(this.play, 1.4);
  }

  /** The board itself: what never moves on it. */
  private build(): void {
    const { look } = this.stage;
    const { trim } = look;
    const frame = { r: 0.25, h: FRAME_Y - FLOOR, y: FLOOR, bevel: 0.06, material: trim };
    const inside = 2 * HALF_D;
    const deep = inside + 2 * FRAME;
    const field = slab({
      ...frame,
      w: 2 * (HALF_W + FRAME),
      d: deep,
      stands: true,
      inside: 0,
      hole: { w: 2 * HALF_W, d: inside, r: 0.02 },
    });
    // It shares a wall with the field, so it is a hair lower.
    const troughs = slab({
      ...frame,
      h: frame.h - 0.02,
      w: OFF_W + 2 * FRAME,
      d: deep,
      stands: true,
      inside: 0,
      hole: { w: OFF_W, d: inside, r: 0.02 },
    });
    const between = slab({ ...frame, w: OFF_W + 0.2, d: 0.4, r: 0.02 });
    troughs.position.x = between.position.x = OFF_X;
    // Matt: the lamp shines right on it.
    const matt = standard({ map: trim.map, color: "#b9a08e", roughness: 0.9 });
    const bar = slab({
      ...frame,
      material: matt,
      w: BAR_W,
      d: inside + 0.1,
      r: 0.02,
      h: BAR_Y - FLOOR,
      bevel: 0.04,
    });
    const floor = (w: number, d: number, paint: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), paint);
      return mesh;
    };
    const points = floor(2 * HALF_W, inside, pointsPaint());
    const well = floor(OFF_W, inside, standard({ color: "#2b1209", roughness: 0.9 }));
    well.position.x = OFF_X;
    this.board.add(field, troughs, between, bar, points, well);
  }

  // --- shots ----------------------------------------------------------------------------

  /** How big the tray is, and where its middle goes. */
  private trayAt(tall: boolean): { size: number; x: number; z: number } {
    const size = tall ? 0.56 : 0.68;
    return tall
      ? { size, x: -1.1, z: LEFT - 0.25 - (TRAY.d / 2) * size }
      : { size, x: RIGHT + 0.35 + (TRAY.w / 2) * size, z: -1.6 };
  }

  private readonly home = (): Shot => ({ ...this.play(), tilt: 0.5, top: 4 });

  /** Steep, so a point at the back is as easy to touch as one in front. */
  private readonly play = (): Shot => {
    const { tall } = this.stage;
    const { size, x, z } = this.trayAt(tall);
    const spread = 0.95;
    if (tall)
      return {
        side: HALF_D + FRAME,
        top: 0.4,
        back: z - (TRAY.d / 2) * size,
        front: RIGHT,
        tilt: 1.4,
        spread,
      };
    const right = x + (TRAY.w / 2) * size;
    return {
      x: (LEFT + right) / 2,
      side: (right - LEFT) / 2,
      top: 0.4,
      back: -HALF_D - FRAME,
      front: HALF_D + FRAME,
      tilt: 1.3,
      spread,
    };
  };

  private layout(tall: boolean): void {
    const turned = this.tall !== tall;
    this.tall = tall;
    this.board.rotation.y = tall ? -Math.PI / 2 : 0;
    this.numbers.forEach((plate, i) => {
      const edge = (i < 12 ? 1 : -1) * (HALF_D + FRAME / 2);
      const [x, z] = turnTall(tall, columnOf(i + 1), edge);
      plate.position.set(x, FRAME_Y + 0.006, z);
    });
    const { size, x, z } = this.trayAt(tall);
    this.tray.scale.setScalar(size);
    this.tray.position.set(x, FLOOR * (1 - size), z);
    this.rest = tall
      ? vec(TRAY.w / 2 + 1.7, CUP_HEIGHT + FLOOR, 0.6)
      : vec(0, CUP_HEIGHT + FLOOR, TRAY.d / 2 + 1.9);
    if (!this.toss) this.park();
    this.room.layout(
      tall
        ? { siphon: [-3.6, z - 5], glass: [-1.4, z - 4.6], peanuts: [3.4, z - 4.6] }
        : { siphon: [LEFT - 2, -3.6], glass: [LEFT - 1.8, -0.6], mate: [x + 4.6, -7.6] },
      tall,
    );
    // The board stands another way: everything on it is there at once.
    if (turned && this.table) this.lay(this.table, true);
  }

  // --- BoardShow ------------------------------------------------------------------------

  set(table: BoardTable): void {
    // A throw that never came (the server refused it) is called off.
    if (this.toss) this.stop();
    const first = !this.table;
    this.table = table;
    this.lay(table, first);
    this.stage.draw();
  }

  shake(): void {
    this.stop();
    this.start();
  }

  roll({ dice, seed }: Throw): Promise<void> {
    if (this.toss?.flight) this.stop();
    if (!this.toss) this.start();
    const toss = this.toss!;
    toss.flight = flight(dice.length, seed);
    toss.release = Math.max(toss.time, LIFT_S + SHAKE_S);
    dice.forEach((n, i) => {
      const { turn } = toss.flight!.at(i, Infinity);
      this.dice[i].cube.quaternion.set(...swapFaces(n, topOf(turn)));
      this.dice[i].cube.material = this.bone;
    });
    if (calm()) this.stop();
    return new Promise((done) => {
      if (this.toss === toss) toss.done = done;
      else done();
    });
  }

  // --- the pointer ----------------------------------------------------------------------

  /** Which point is there, by the numbers of whoever chooses: one that can be chosen if there is
   * one at hand, since a point is narrower than a finger. */
  private pointAt(at: THREE.Vector3, wanted: readonly number[]): number | null {
    const [x, z] = turnTall(this.tall, at.x, at.z);
    const side = this.table?.choice?.side ?? 0;
    const near = [0, -NEARLY, NEARLY].map((dx) => pointAt(side, x + dx, z));
    return near.find((point) => point !== null && wanted.includes(point)) ?? near[0];
  }

  grab(event: PointerEvent): Drag | null {
    const choice = this.table?.choice;
    const at = this.stage.touch(event, THICK);
    if (!choice || !at || this.toss) return null;
    const { asks } = this.options;
    const start = this.pointAt(at, [...choice.ends, ...choice.starts]);
    // A tap where the one picked can go is a move, even if another one could leave from there.
    if (start === null || !choice.starts.includes(start)) return null;
    const checker = this.stacks[choice.side][start].at(-1)!;
    // A finger hides what is under it, so there the checker goes a little ahead.
    const ahead = event.pointerType === "touch" ? 0.9 : 0;
    let held = false;
    return {
      move: (e) => {
        const to = this.stage.touch(e, HELD);
        if (!to) return;
        if (!held) asks.hold(start);
        held = true;
        checker.moves++;
        checker.at = "";
        checker.quaternion.copy(NONE);
        checker.position.copy(to).add(vec(0, 0, -ahead));
        this.stage.draw();
      },
      drop: (moved) => {
        if (!moved) return asks.tap(start);
        asks.drop(start, this.pointAt(checker.position, this.table?.choice?.ends ?? []));
      },
    };
  }

  protected tapGame(event: MouseEvent): boolean {
    if (this.stage.pick(event, [this.tray])) {
      this.options.asks.throwIt();
      return true;
    }
    const at = this.stage.touch(event, THICK / 2);
    if (!at) return false;
    const { starts = [], ends = [] } = this.table?.choice ?? {};
    const point = this.pointAt(at, [...ends, ...starts]);
    if (point !== null) this.options.asks.tap(point);
    return point !== null;
  }

  // --- what lies on the board -----------------------------------------------------------

  private lay(table: BoardTable, atOnce: boolean): void {
    for (const side of [0, 1] as const) this.deal(side, table.sides[side], atOnce);
    this.count(table);
    this.mark(table);
    this.turnCube(table, atOnce);
    if (table.dice.length) this.settle(table.dice, atOnce);
    else for (const { cube } of this.dice) cube.material = this.spent;
  }

  private place({ x, z, layer, edge }: Spot, lift = 0): Place {
    const [wx, wz] = turnTall(this.tall, x, z);
    if (edge) return { position: vec(wx, RADIUS, wz), turn: this.tall ? ON_EDGE_TALL : ON_EDGE };
    const foot = Math.abs(x) < BAR_W / 2 ? BAR_Y : 0;
    return { position: vec(wx, foot + (layer + 0.5) * THICK + lift, wz), turn: NONE };
  }

  /** Puts a side's checkers where they are now: the ones left over on a point go where one is
   * missing. */
  private deal(side: Side, now: Checkers, atOnce: boolean): void {
    const stacks = this.stacks[side];
    if (!stacks.length) {
      const left = [...this.checkers[side]];
      stacks.push(...now.map((n) => left.splice(0, n)));
    }
    // From the back to the front, so each takes the shortest way.
    const spare = now.flatMap((n, point) => stacks[point].splice(n).toReversed());
    now.forEach((n, point) => {
      while (stacks[point].length < n) stacks[point].push(spare.shift()!);
    });
    const { nearDark, choice } = this.table!;
    const paint = (side === 0) === nearDark ? this.dark : this.light;
    stacks.forEach((stack, point) =>
      stack.forEach((checker, i) => {
        checker.material = paint;
        const up =
          choice?.side === side && choice.picked === point && i === stack.length - 1 ? PICKED : 0;
        const place = this.place(spotOf(side, point, i), up);
        // The one hit leaves as the one that hits it lands.
        const wait = side !== choice?.side && point === stacks.length - 1 ? 0.7 : 0;
        this.move(checker, `${point}.${i}.${up}`, place, atOnce, wait);
      }),
    );
  }

  /** Sends a thing to its place in an arc, unless it is there or on its way. */
  private move(thing: Mover, at: string, to: Place, atOnce: boolean, wait = 0): void {
    if (thing.at === at && !atOnce) return;
    thing.at = at;
    const mine = ++thing.moves;
    const [from, was] = [thing.position.clone(), thing.quaternion.clone()];
    const far = Math.hypot(to.position.x - from.x, to.position.z - from.z);
    const near = far < 0.6;
    const seconds = atOnce || calm() ? 0 : (near ? 0.12 : MOVE_S) * this.options.pace();
    const late = near ? 0 : wait;
    void this.stage.animate(seconds * (1 + late), (t) => {
      if (thing.moves !== mine) return;
      const k = ease(clamp(t * (1 + late) - late, 0, 1));
      thing.position.lerpVectors(from, to.position, k);
      if (!near) thing.position.y += Math.sin(k * Math.PI) * Math.min(2, 0.5 + far * 0.14);
      thing.quaternion.slerpQuaternions(was, to.turn, k);
    });
  }

  private count({ sides, choice }: BoardTable): void {
    const piles = ([0, 1] as const).flatMap((side) =>
      sides[side].flatMap((n, point) => {
        const { layer } = spotOf(side, point, n - 1);
        return point !== OFF && layer > 0 ? [{ side, point, n }] : [];
      }),
    );
    this.counts.forEach(({ badge, number }, k) => {
      badge.visible = k < piles.length;
      if (!badge.visible) return;
      const { side, point, n } = piles[k];
      const up = choice?.side === side && choice.picked === point ? PICKED : 0;
      badge.position.copy(this.place(spotOf(side, point, n - 1), up + THICK / 2 + 0.01).position);
      number.geometry = this.numbers[n - 1].geometry;
    });
  }

  /** Rings on what can move, and a light where the one picked can go. */
  private mark({ choice, sides }: BoardTable): void {
    const starts = choice?.picked == null ? (choice?.starts ?? []) : [choice.picked];
    const over = (point: number, i: number, y: number) =>
      this.place(spotOf(choice!.side, point, i)).position.add(vec(0, y, 0));
    this.starts.forEach((ring, k) => {
      ring.visible = k < starts.length;
      if (!ring.visible) return;
      const up = choice!.picked === null ? 0 : PICKED;
      ring.position.copy(over(starts[k], sides[choice!.side][starts[k]] - 1, THICK / 2 + up));
    });
    const ends = (choice?.ends ?? []).filter((end) => end !== OFF);
    this.ends.forEach((light, k) => {
      light.visible = k < ends.length;
      if (light.visible)
        light.position.copy(over(ends[k], sides[choice!.side][ends[k]], 0.03 - THICK / 2));
    });
    this.way.visible = Boolean(choice?.ends.includes(OFF));
    if (this.way.visible) {
      const [half, long] = [HALF_D / 2 + 0.1, HALF_D - 0.2];
      const [x, z] = turnTall(this.tall, OFF_X, choice!.side ? -half : half);
      const [w, d] = turnTall(this.tall, OFF_W, long);
      this.way.position.set(x, 0.02, z);
      this.way.scale.set(w, 1, d);
    }
  }

  private turnCube({ cube }: BoardTable, atOnce: boolean): void {
    const seen = this.cube.visible;
    this.cube.visible = Boolean(cube);
    if (!cube) return;
    const edge = HALF_D - 0.6;
    const [x, z] = turnTall(
      this.tall,
      0,
      cube.owner === null ? 0 : cube.owner === 0 ? edge : -edge,
    );
    // Before anyone doubles it shows the 64, as there is no 1 (B8.1).
    const shown = CUBE.indexOf(cube.value === 1 ? 64 : cube.value);
    const place = { position: vec(x, BAR_Y + 0.475, z), turn: CUBE_TURNS[Math.max(0, shown)] };
    this.move(this.cube, `${cube.value}.${cube.owner}`, place, atOnce || !seen);
  }

  /** The shadows go with what casts them, and fade as it goes up. */
  private shadeAll(): void {
    const { tray, cup, cupShade, cube, cubeShade } = this;
    for (const { position: at, scale, shade, visible } of this.dice) {
      const inTray = Math.abs(at.x) < TRAY.w / 2 && Math.abs(at.z) < TRAY.d / 2;
      const ground = inTray ? 0 : -tray.position.y / tray.scale.x;
      const high = at.y - scale.x / 2 - ground;
      shade.visible = visible && high < 2;
      shade.position.set(at.x, ground + 0.02, at.z);
      shade.scale.setScalar(scale.x);
      shade.material.opacity = 1 - clamp(high / 2, 0, 1);
    }
    const lifted = cup.position.y - this.rest.y;
    cupShade.visible = lifted < 2;
    cupShade.position.x = cup.position.x;
    cupShade.position.z = cup.position.z;
    cupShade.material.opacity = 1 - clamp(lifted / 2, 0, 1);
    cubeShade.visible = cube.visible;
    cubeShade.position.x = cube.position.x;
    cubeShade.position.z = cube.position.z;
  }

  // --- the dice -------------------------------------------------------------------------

  /** The dice lie still in the middle of the board, the ones already played darker. */
  private settle(dice: readonly BoardDie[], atOnce: boolean): void {
    const { tray, tall } = this;
    this.dice.forEach((die, i) => {
      const was = die.visible;
      die.visible = i < dice.length;
      if (!die.visible) return;
      const { n, spent } = dice[i];
      die.cube.material = spent ? this.spent : this.bone;
      const [x, z] = turnTall(tall, DICE_X + (i - (dice.length - 1) / 2) * DICE_GAP, 0);
      const position = vec(x, DIE / 2, z)
        .sub(tray.position)
        .divideScalar(tray.scale.x);
      // The other two of a double come out of the first two.
      if (!was && i > 1) {
        const twin = this.dice[i - 2];
        die.position.copy(twin.position);
        die.quaternion.copy(twin.quaternion);
        die.cube.quaternion.copy(twin.cube.quaternion);
      }
      // All the turning in the group, so it can be straightened on the way.
      die.quaternion.multiply(die.cube.quaternion);
      die.cube.quaternion.identity();
      const top = new THREE.Quaternion(...swapFaces(n, topOf([0, 0, 0, 1])));
      const turn = [0, 1, 2, 3]
        .map((k) => turnOf(0, 1, 0, (k * Math.PI) / 2).multiply(top))
        .reduce((best, q) =>
          Math.abs(q.dot(die.quaternion)) > Math.abs(best.dot(die.quaternion)) ? q : best,
        );
      die.scale.setScalar(DIE / tray.scale.x);
      const now = atOnce || (!was && i < 2);
      this.move(die, `${i}.${dice.length}.${n}`, { position, turn }, now);
    });
  }

  /** The dice on the board go in the cup, which goes up and shakes until `release`. */
  private start(): void {
    const into = this.dice
      .filter((die) => die.visible)
      .map((die) => ({ die, from: die.position.clone(), size: die.scale.x }));
    for (const { die } of into) {
      die.at = "";
      die.moves++;
    }
    const toss: Toss = {
      into,
      time: 0,
      release: Infinity,
      flight: null,
      heard: false,
      done: () => {},
    };
    this.toss = toss;
    if (calm()) return;
    into.forEach((_, i) => knock({ delay: 0.25 + i * 0.05, pitch: 1500, volume: 0.25 }));
    void this.stage.loop((dt) => {
      if (this.toss !== toss) return true;
      toss.time += dt / this.options.pace();
      this.pose(toss);
      if (!toss.flight || toss.time < toss.release + TIP_S + toss.flight.seconds) return false;
      this.stop();
      return true;
    });
  }

  /** Ends the throw where it was going: the dice lie as they land, or back where they were. */
  private stop(): void {
    const { toss } = this;
    if (!toss) return;
    this.toss = null;
    if (toss.flight) this.follow(toss.flight, Infinity);
    else
      for (const { die, from, size } of toss.into) {
        die.position.copy(from);
        die.scale.setScalar(size);
        die.visible = true;
      }
    this.park();
    toss.done();
    this.stage.draw();
  }

  private follow(thrown: Flight, time: number): void {
    this.dice.forEach((die, i) => {
      die.visible = i < 2;
      if (!die.visible) return;
      const { position, turn } = thrown.at(i, time);
      die.position.set(...position);
      die.quaternion.set(...turn);
      die.scale.setScalar(1);
    });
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

    const brim = this.rest.clone().add(vec(0, 0.3, 0));
    if (flown >= 0) this.follow(toss.flight!, flown);
    else
      toss.into.forEach(({ die, from, size }, i) => {
        const k = clamp((time - i * 0.04) / 0.36, 0, 1);
        die.position.lerpVectors(from, brim, ease(k));
        die.position.y += Math.sin(k * Math.PI) * 2.4;
        die.scale.setScalar(mixed(size, 0.8, k));
        die.visible = k < 1;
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
      clatter(toss.flight!, 2, this.options.pace());
    }
  }

  private park(): void {
    this.cup.position.copy(this.rest);
    this.cup.quaternion.copy(UPSIDE_DOWN);
  }
}

export const openBoard = (canvas: HTMLCanvasElement, options: BoardOptions): BoardScene =>
  new BoardScene(canvas, options);
export type { BoardScene };
