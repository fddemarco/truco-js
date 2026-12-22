/**
 * Batalla naval's 3D table: two wooden trays of varnished sea, side by side on the bar, with tin
 * ships. The near player's is the left one. It shows what the server answered (`show.ts`): a
 * shot's peg goes in when its shell lands. The page's flat table keeps the same promises.
 */
import * as THREE from "three";
import { calm, clamp, ease } from "$lib/stage/ease";
import { FLOOR } from "$lib/stage/room";
import type { Shot as CameraShot } from "$lib/stage/stage";
import { painted, shadowed, slab, standard, turned, vec } from "$lib/stage/surfaces";
import { Table3D, type Drag, type TableOptions } from "$lib/stage/table";
import { cellAt, cellsOf, colOf, LENGTH, LETTERS, onBoard, rowOf, SIDE } from "./board";
import { middleOf, shipShapes } from "./models";
import {
  BLAST_S,
  FLIGHT_S,
  landsAt,
  other,
  SINK_S,
  volleyS,
  type SeaAsks,
  type SeaShow,
  type SeaTable,
  type Side,
} from "./show";
import { boom, hit, sink, splash } from "./sounds";
import type { Ship, ShipKind, Shot } from "./types";

/** From the middle of the table to the middle of each tray, and half a tray. */
const APART = 6.55;
const HALF = 6.2;
/** The letters' and numbers' strip takes a cell on the left and at the back. */
const STRIP = 1;
const SEA = SIDE + STRIP;
const AIMS = 10;
/** A ship dragged is held this high; one sunk sits this low. */
const HELD = 0.5;
const SUNK = -0.1;
const LIST = 0.16;

const seaX = (side: Side) => (side ? APART : -APART);
/** The middle of a cell. */
const spotOf = (side: Side, cell: number, y = 0) =>
  vec(
    seaX(side) + STRIP / 2 + colOf(cell) - (SIDE - 1) / 2,
    y,
    STRIP / 2 + rowOf(cell) - (SIDE - 1) / 2,
  );

/** The sea's paint: deep water with a grid scored in it, and the strips with their names. */
function seaPaint(): THREE.MeshStandardMaterial {
  const map = painted(1408, 1408, (c, n) => {
    const u = n / SEA;
    c.fillStyle = "#0a1c3c";
    c.fillRect(0, 0, n, n);
    const deep = c.createRadialGradient(6 * u, 6 * u, u, 6 * u, 6 * u, 7.6 * u);
    deep.addColorStop(0, "#0a68b4");
    deep.addColorStop(1, "#043264");
    c.fillStyle = deep;
    c.fillRect(u, u, n, n);
    // Swell: long strokes, light and dark, all more or less one way.
    for (let i = 0; i < 900; i++) {
      const [x, y] = [u + Math.random() * 10 * u, u + Math.random() * 10 * u];
      const long = 20 + Math.random() * 90;
      c.strokeStyle = `rgb(${Math.random() < 0.5 ? "190 236 240" : "2 30 48"} / ${0.04 + Math.random() * 0.1})`;
      c.lineWidth = 1 + Math.random() * 3;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + long / 2, y - 8 + Math.random() * 4, x + long, y + Math.random() * 6);
      c.stroke();
    }
    c.fillStyle = "#0a1c3c";
    c.fillRect(0, 0, n, u);
    c.fillRect(0, 0, u, n);
    c.strokeStyle = "rgb(214 240 245 / 0.42)";
    c.lineWidth = 2.5;
    for (let i = 1; i <= SEA; i++) {
      c.beginPath();
      c.moveTo(i * u, u);
      c.lineTo(i * u, n);
      c.moveTo(u, i * u);
      c.lineTo(n, i * u);
      c.stroke();
    }
    c.fillStyle = "#f3dfb6";
    c.font = `700 ${0.56 * u}px ui-sans-serif, system-ui, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 0; i < SIDE; i++) {
      c.fillText(LETTERS[i], u / 2, (i + 1.54) * u);
      c.fillText(String(i + 1), (i + 1.5) * u, 0.54 * u);
    }
  });
  const bumpMap = painted(
    256,
    256,
    (c, n) => {
      c.fillStyle = "#808080";
      c.fillRect(0, 0, n, n);
      for (let i = 0; i < 260; i++) {
        const [x, y, r] = [Math.random() * n, Math.random() * n, 6 + Math.random() * 16];
        const tone = Math.random() < 0.5 ? "0 0 0" : "255 255 255";
        for (const [dx, dy] of [
          [0, 0],
          [n, 0],
          [-n, 0],
          [0, n],
          [0, -n],
        ]) {
          c.fillStyle = `rgb(${tone} / 0.09)`;
          c.beginPath();
          c.ellipse(x + dx, y + dy, r * 1.7, r * 0.6, 0.1, 0, 7);
          c.fill();
        }
      }
    },
    { colour: false, repeat: [3, 3] },
  );
  return standard({ map, bumpMap, bumpScale: 0.9, roughness: 0.78, envMapIntensity: 0.35 });
}

/** A peg: a pin with a round head. */
const pegShape = () =>
  turned(
    [
      [0, -0.1],
      [0.09, -0.1],
      [0.09, 0.04],
      [0.2, 0.06],
      [0.25, 0.14],
      [0.2, 0.24],
      [0, 0.28],
    ],
    20,
  );

class Boat extends THREE.Group {
  readonly kind: ShipKind;
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  ship: Ship;
  /** The move it is on; a newer one takes over. */
  turn = 0;

  constructor(ship: Ship, shape: THREE.BufferGeometry, paint: THREE.MeshStandardMaterial) {
    super();
    this.kind = ship.kind;
    this.ship = ship;
    this.mesh = shadowed(new THREE.Mesh(shape, paint));
    // The group is at the ship's middle, so it turns around it.
    this.mesh.position.x = -middleOf(ship.kind);
    this.add(this.mesh);
  }
}

const same = (a: Ship, b: Ship) => a.kind === b.kind && a.cell === b.cell && a.down === b.down;

export interface SeaOptions extends TableOptions {
  asks: SeaAsks;
  /** The factor on a volley's times. */
  pace: () => number;
  /** The partida is beginning: look at the bar before the game. */
  first: boolean;
}

class SeaScene extends Table3D implements SeaShow {
  private readonly options: SeaOptions;
  private readonly shapeOf = shipShapes();
  private readonly paint = standard({ vertexColors: true, roughness: 0.38, metalness: 0.15 });
  /** What is left of a ship sunk, and one held where it can't stay. */
  private readonly burnt = standard({ vertexColors: true, roughness: 0.9, color: "#4a3a34" });
  private readonly refused = standard({ vertexColors: true, roughness: 0.4, color: "#ff8d7c" });
  private readonly boats: [Boat[], Boat[]] = [[], []];
  private readonly pegs: Record<"hits" | "water" | "clear", THREE.InstancedMesh>;
  private readonly aims: THREE.Group[];
  private readonly marks: THREE.Mesh[];
  private readonly cursor: THREE.Mesh;
  private readonly footprint: THREE.Mesh;
  private readonly shells: THREE.Mesh[];
  private table: SeaTable | null = null;
  /** The volley in the air; ending it puts the camera and the sounds to rest. */
  private volley: { done: () => void } | null = null;
  private held: Boat | null = null;
  private facing: Side = 1;

  constructor(canvas: HTMLCanvasElement, options: SeaOptions) {
    super(canvas, options);
    this.options = options;
    const { look, scene } = this.stage;
    const water = seaPaint();
    for (const side of [0, 1] as const) {
      const tray = slab({
        w: 2 * HALF,
        d: 2 * HALF,
        r: 0.55,
        h: 0.62,
        y: FLOOR,
        bevel: 0.1,
        hole: { w: SEA, d: SEA, r: 0.1 },
        material: look.trim,
      });
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(SEA, SEA), water);
      sea.receiveShadow = true;
      sea.rotation.x = -Math.PI / 2;
      tray.position.x = sea.position.x = seaX(side);
      scene.add(tray, sea);
    }

    const instanced = (shape: THREE.BufferGeometry, paint: THREE.Material) => {
      const mesh = new THREE.InstancedMesh(shape, paint, 2 * SIDE * SIDE);
      mesh.count = 0;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    };
    const flat = (colour: string, opacity: number) =>
      new THREE.MeshBasicMaterial({
        color: colour,
        transparent: true,
        opacity,
        depthWrite: false,
        toneMapped: false,
      });
    const dot = new THREE.CircleGeometry(0.1, 16);
    dot.rotateX(-Math.PI / 2);
    this.pegs = {
      hits: shadowed(
        instanced(
          pegShape(),
          standard({
            color: "#e02a1c",
            roughness: 0.3,
            emissive: "#8a0f05",
            emissiveIntensity: 0.5,
          }),
        ),
      ),
      water: shadowed(instanced(pegShape(), standard({ color: "#f4f1e6", roughness: 0.35 }))),
      clear: instanced(dot, flat("#d6f0f5", 0.45)),
    };

    const brass = flat("#ffd257", 1);
    this.aims = Array.from({ length: AIMS }, () => {
      const aim = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 40), brass);
      ring.rotation.x = Math.PI / 2;
      aim.add(ring);
      for (let i = 0; i < 4; i++) {
        const tick = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.06), brass);
        tick.position.set(
          Math.cos((i * Math.PI) / 2) * 0.36,
          0,
          Math.sin((i * Math.PI) / 2) * 0.36,
        );
        tick.rotation.y = (i * Math.PI) / 2;
        aim.add(tick);
      }
      aim.visible = false;
      scene.add(aim);
      return aim;
    });
    const square = (inner: number, outer: number) => {
      const shape = new THREE.Shape([
        new THREE.Vector2(-outer, -outer),
        new THREE.Vector2(outer, -outer),
        new THREE.Vector2(outer, outer),
        new THREE.Vector2(-outer, outer),
      ]);
      shape.holes.push(
        new THREE.Path([
          new THREE.Vector2(-inner, -inner),
          new THREE.Vector2(-inner, inner),
          new THREE.Vector2(inner, inner),
          new THREE.Vector2(inner, -inner),
        ]),
      );
      const geometry = new THREE.ShapeGeometry(shape);
      geometry.rotateX(-Math.PI / 2);
      return geometry;
    };
    const hidden = <M extends THREE.Mesh>(mesh: M): M => {
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    };
    const mark = square(0.42, 0.48);
    this.marks = Array.from({ length: AIMS }, () =>
      hidden(new THREE.Mesh(mark, flat("#fde68a", 0.85))),
    );
    this.cursor = hidden(new THREE.Mesh(square(0.4, 0.49), flat("#ffffff", 0.95)));
    const sheet = new THREE.PlaneGeometry(1, 1);
    sheet.rotateX(-Math.PI / 2);
    this.footprint = hidden(new THREE.Mesh(sheet, flat("#fde68a", 0.35)));
    const ball = new THREE.SphereGeometry(0.17, 20, 14);
    const iron = standard({ color: "#2b2b2e", roughness: 0.4, metalness: 0.7 });
    this.shells = Array.from({ length: AIMS }, () => hidden(shadowed(new THREE.Mesh(ball, iron))));

    this.stage.onLayout = (tall) => this.layout(tall);
    if (options.first) {
      this.stage.cut(this.home);
      void this.stage.go(this.play, 1.6);
    } else this.stage.cut(this.play);
  }

  // --- shots ----------------------------------------------------------------------------

  /** The table and the bar behind it, before the first look at the game. */
  private readonly home = (): CameraShot => {
    const { tall } = this.stage;
    return {
      x: tall ? seaX(this.facing) : 0,
      side: tall ? 6.4 : 14,
      top: tall ? 8.5 : 6,
      back: -8.5,
      front: 6.8,
      tilt: 0.36,
      height: 1.2,
      spread: 0.95,
    };
  };

  /** Steep, so a cell at the back is as easy to touch as one in front: both seas in a wide
   * window, and in an upright one the sea that matters now. */
  private readonly play = (): CameraShot => {
    const { tall } = this.stage;
    return {
      x: tall ? seaX(this.facing) : 0,
      side: tall ? HALF - 0.1 : APART + HALF,
      top: 0.4,
      back: -HALF,
      front: HALF,
      tilt: tall ? 1.36 : 1.3,
      spread: 0.95,
    };
  };

  private layout(tall: boolean): void {
    this.room.layout(
      tall
        ? { siphon: [-APART - 2.2, -9.2], glass: [-APART + 0.2, -8.8], peanuts: [APART, -9] }
        : {
            siphon: [-APART - HALF - 2.6, -4.4],
            glass: [-APART - HALF - 1.6, -0.6],
            peanuts: [APART + HALF + 2.4, -1],
            mate: [APART + HALF + 2.2, -5.6],
          },
      tall,
    );
  }

  // --- SeaShow --------------------------------------------------------------------------

  set(table: SeaTable): void {
    this.stop();
    this.table = table;
    for (const side of [0, 1] as const) this.moor(side, table);
    this.plant();
    this.point(this.aims, 1, table.aimed, 0.12);
    this.point(this.marks, table.last?.side ?? 0, table.last?.cells ?? [], 0.02);
    this.point([this.cursor], 1, table.cursor === null ? [] : [table.cursor], 0.03);
    this.stand();
    this.face(table.facing);
    this.stage.draw();
  }

  async fire(side: Side, shots: readonly Shot[]): Promise<void> {
    this.stop();
    this.point(this.marks, 0, [], 0);
    this.point([this.cursor], 1, [], 0);
    this.point(
      this.aims,
      side,
      shots.map((s) => s.cell),
      0.12,
    );
    this.face(side);
    if (calm()) {
      shots.forEach((shot) => this.land(side, shot));
      this.point(this.aims, side, [], 0);
      this.stage.draw();
      return this.stage.wait(BLAST_S);
    }
    boom();
    const total = volleyS(shots);
    const from = vec(seaX(other(side)) * 0.8, 1.2, 1.5);
    const landed = new Set<number>();
    let time = 0;
    await new Promise<void>((done) => {
      const volley = { done };
      this.volley = volley;
      void this.stage.loop((dt) => {
        if (this.volley !== volley) return true;
        time += dt / this.options.pace();
        shots.forEach((shot, i) => {
          const shell = this.shells[i];
          const t = 1 - (landsAt(i) - time) / FLIGHT_S;
          shell.visible = t > 0 && t < 1;
          if (t < 1) {
            const k = clamp(t, 0, 1);
            shell.position.lerpVectors(from, spotOf(side, shot.cell), k);
            shell.position.y += Math.sin(k * Math.PI) * 4.6;
          } else if (!landed.has(i)) {
            landed.add(i);
            this.aims[i].visible = false;
            this.land(side, shot);
          }
        });
        if (time < total) return false;
        this.stop();
        return true;
      });
    });
  }

  /** Ends the volley: whoever waits for it goes on. */
  private stop(): void {
    const { volley } = this;
    this.volley = null;
    for (const shell of this.shells) shell.visible = false;
    volley?.done();
  }

  // --- the pointer ----------------------------------------------------------------------

  /** Which row and column of a sea is under the pointer, off its edges too. */
  private under(event: MouseEvent, side: Side): [row: number, col: number] | null {
    const at = this.stage.touch(event);
    if (!at) return null;
    const edge = STRIP / 2 - SIDE / 2;
    return [Math.floor(at.z - edge), Math.floor(at.x - seaX(side) - edge)];
  }

  grab(event: PointerEvent): Drag | null {
    const { table } = this;
    const under = table?.placing && this.under(event, 0);
    if (!table || !under) return null;
    const cell = cellAt(...under);
    const { ships } = table.seas[0];
    const touched = this.stage.pick(event, this.boats[0]);
    let i = ships.findIndex((s) => cell !== null && cellsOf(s).includes(cell));
    if (i < 0 && touched) i = ships.indexOf(touched.ship);
    const boat = this.boats[0][i];
    if (!boat) return null;
    const { kind, down } = ships[i];
    const grip = Math.max(0, cell === null ? 0 : cellsOf(ships[i]).indexOf(cell));
    const { asks } = this.options;
    let to = ships[i];
    const ground = this.stage.touch(event)!;
    const hold = boat.position.clone().sub(ground);
    return {
      move: (e) => {
        const at = this.stage.touch(e)?.add(hold);
        if (!at) return;
        this.held = boat;
        boat.turn++;
        // The cells nearest to the ship, wherever on it the finger is.
        const [first, half] = [spotOf(0, 0), middleOf(kind)];
        to = onBoard(
          kind,
          down,
          Math.round(at.z - first.z - (down ? half : 0)),
          Math.round(at.x - first.x - (down ? 0 : half)),
        );
        const good = asks.fits(i, to);
        boat.position.copy(at).setY(HELD);
        boat.mesh.material = good ? this.paint : this.refused;
        this.stand(to, good);
        this.stage.draw();
      },
      drop: (moved) => {
        this.held = null;
        if (moved) asks.move(i, to);
        else asks.turn(i, cellsOf(ships[i])[grip]);
      },
    };
  }

  protected tapGame(event: MouseEvent): boolean {
    const [own, rival] = [this.under(event, 0), this.under(event, 1)];
    const cell = rival && cellAt(...rival);
    if (cell !== null) this.options.asks.aim(cell);
    return cell !== null || (own !== null && cellAt(...own) !== null);
  }

  // --- what lies on the seas ------------------------------------------------------------

  /** The ships of a sea: each boat goes to its ship's place, new ones just appear there. */
  private moor(side: Side, table: SeaTable): void {
    const { ships, sunk } = table.seas[side];
    const old = [...this.boats[side]];
    const take = (match: (boat: Boat) => boolean) => {
      const at = old.findIndex(match);
      return at < 0 ? null : old.splice(at, 1)[0];
    };
    // The ones that stay where they are first, so of two cruisers the one that moved moves.
    const found = ships.map((ship) => take((boat) => same(boat.ship, ship)));
    this.boats[side] = ships.map((ship, i) => {
      const boat = found[i] ?? take((b) => b.kind === ship.kind) ?? this.launch(side, ship);
      const down = sunk.some((s) => same(s, ship));
      const moves = !same(boat.ship, ship) || boat === this.held || boat.position.y === HELD;
      boat.ship = ship;
      boat.mesh.material = down ? this.burnt : this.paint;
      if (moves) void this.sail(boat, side);
      else if (!boat.turn || down) this.berth(boat, side, down);
      return boat;
    });
    for (const boat of old) this.stage.scene.remove(boat);
  }

  private launch(side: Side, ship: Ship): Boat {
    const boat = new Boat(ship, this.shapeOf(ship.kind), this.paint);
    this.berth(boat, side, false);
    this.stage.scene.add(boat);
    return boat;
  }

  /** Where a ship lies, and which way. */
  private place({ kind, cell, down }: Ship, side: Side) {
    const half = middleOf(kind);
    const position = spotOf(side, cell).add(vec(down ? 0 : half, 0, down ? half : 0));
    return { position, yaw: down ? -Math.PI / 2 : 0 };
  }

  private berth(boat: Boat, side: Side, sunk: boolean): void {
    const { position, yaw } = this.place(boat.ship, side);
    boat.position.copy(position).setY(sunk ? SUNK : 0);
    boat.rotation.set(0, yaw, 0);
    boat.mesh.rotation.x = sunk ? LIST : 0;
  }

  /** Slides a boat to its place, turning if it has to. */
  private sail(boat: Boat, side: Side): Promise<void> {
    const mine = ++boat.turn;
    const { position, yaw } = this.place(boat.ship, side);
    const [from, was] = [boat.position.clone(), boat.rotation.y];
    return this.stage.animate(calm() ? 0 : 0.28, (t) => {
      if (boat.turn !== mine) return;
      const k = ease(t);
      boat.position.lerpVectors(from, position, k);
      boat.position.y += Math.sin(t * Math.PI) * 0.25;
      boat.rotation.y = was + (yaw - was) * k;
    });
  }

  /** The pegs of both seas: on the deck of a ship that shows, or in the water. */
  private plant(extra?: { side: Side; shot: Shot }): void {
    const { table } = this;
    if (!table) return;
    const counts = { hits: 0, water: 0, clear: 0 };
    const place = new THREE.Matrix4();
    const put = (what: keyof typeof counts, side: Side, cell: number, y: number) => {
      const { x, z } = spotOf(side, cell);
      this.pegs[what].setMatrixAt(counts[what]++, place.makeTranslation(x, y, z));
    };
    for (const side of [0, 1] as const) {
      const sea = table.seas[side];
      const [afloat, sunk] = [new Set<number>(), new Set<number>()];
      for (const ship of sea.ships) {
        const down = sea.sunk.some((s) => same(s, ship));
        for (const cell of cellsOf(ship)) (down ? sunk : afloat).add(cell);
      }
      const deck = (cell: number) => (afloat.has(cell) ? 0.26 : sunk.has(cell) ? 0.17 : 0.02);
      for (const cell of sea.hits) put("hits", side, cell, deck(cell));
      for (const cell of sea.water) put("water", side, cell, 0.02);
      for (const cell of sea.clear) put("clear", side, cell, 0.015);
      if (extra?.side === side) {
        const { cell, result } = extra.shot;
        put(result === "agua" ? "water" : "hits", side, cell, deck(cell));
      }
    }
    for (const what of ["hits", "water", "clear"] as const) {
      this.pegs[what].count = counts[what];
      this.pegs[what].instanceMatrix.needsUpdate = true;
    }
  }

  private point(marks: readonly THREE.Object3D[], side: Side, cells: readonly number[], y: number) {
    marks.forEach((mark, i) => {
      mark.visible = i < cells.length;
      if (mark.visible) mark.position.copy(spotOf(side, cells[i], y));
    });
  }

  /** The cells under the ship held, or under the one the buttons move. */
  private stand(ship?: Ship, good = true): void {
    const { table, footprint } = this;
    const at = ship ?? (table?.placing ? table.seas[0].ships[table.placing.picked] : undefined);
    footprint.visible = Boolean(at);
    if (!at) return;
    const long = LENGTH[at.kind];
    footprint.position.copy(this.place(at, 0).position).setY(0.018);
    footprint.scale.set(at.down ? 1 : long, 1, at.down ? long : 1);
    const paint = footprint.material as THREE.MeshBasicMaterial;
    paint.color.set(good ? "#fde68a" : "#ff5a45");
    paint.opacity = ship ? 0.45 : 0.25;
  }

  private face(side: Side): void {
    if (this.facing === side) return;
    this.facing = side;
    if (this.stage.tall) void this.stage.go(this.play, 0.5);
  }

  // --- what a shot does -----------------------------------------------------------------

  private land(side: Side, shot: Shot): void {
    const { table } = this;
    if (!table) return;
    const sea = table.seas[side];
    const wet = shot.result === "agua";
    // It stays: the next `set` comes with it too.
    const seas: [typeof sea, typeof sea] = [...table.seas];
    seas[side] = {
      ...sea,
      hits: wet ? sea.hits : [...sea.hits, shot.cell],
      water: wet ? [...sea.water, shot.cell] : sea.water,
    };
    this.table = { ...table, seas };
    this.plant();
    if (calm()) return;
    const at = spotOf(side, shot.cell);
    if (wet) splash();
    else hit();
    void this.spray(at, wet);
    if (shot.ship) void this.goDown(side, shot.ship);
  }

  /** A ship goes down: the rival's comes up burnt first, since it wasn't in sight. */
  private async goDown(side: Side, ship: Ship): Promise<void> {
    const known = this.boats[side].find((b) => same(b.ship, ship));
    const boat = known ?? this.launch(side, ship);
    if (!known) this.boats[side].push(boat);
    boat.mesh.material = this.burnt;
    const mine = ++boat.turn;
    const [start, top] = known ? [0, 0] : [-1.1, 0.25];
    boat.position.y = start;
    sink();
    await this.stage.animate(SINK_S * this.options.pace(), (t) => {
      if (boat.turn !== mine) return;
      const up = ease(clamp(t / 0.45, 0, 1));
      const down = ease(clamp((t - 0.45) / 0.55, 0, 1));
      boat.position.y = start + (top - start) * up + (SUNK - top) * down;
      boat.mesh.rotation.x = LIST * down;
    });
  }

  /** A column of water and a ring that widens, or a blast and its smoke. */
  private async spray(at: THREE.Vector3, wet: boolean): Promise<void> {
    const { scene, look } = this.stage;
    const count = wet ? 34 : 26;
    const drops = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.075, 8, 6),
      wet
        ? standard({ color: "#e8fbff", roughness: 0.15 })
        : new THREE.MeshBasicMaterial({ color: "#ffb347", toneMapped: false }),
      count,
    );
    drops.frustumCulled = false;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 48),
      new THREE.MeshBasicMaterial({
        color: wet ? "#dff7fb" : "#ffd9a0",
        transparent: true,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(at).setY(0.03);
    const puffs = Array.from({ length: wet ? 0 : 5 }, () => {
      const paint = new THREE.SpriteMaterial({
        map: look.steam,
        color: "#40342e",
        depthWrite: false,
      });
      return new THREE.Sprite(paint);
    });
    const flights = Array.from({ length: count }, () => ({
      around: Math.random() * Math.PI * 2,
      out: 0.15 + Math.random() * (wet ? 0.55 : 0.95),
      up: (wet ? 1.1 : 0.6) + Math.random() * 1.1,
      size: 0.5 + Math.random(),
    }));
    scene.add(drops, ring, ...puffs);
    const place = new THREE.Matrix4();
    await this.stage.animate(0.85 * this.options.pace(), (t) => {
      const fly = Math.min(1, t * 1.5);
      flights.forEach(({ around, out, up, size }, i) => {
        const s = fly < 1 ? size * (1 - fly * 0.6) : 0;
        place.makeScale(s, s, s);
        place.setPosition(
          at.x + Math.cos(around) * out * fly,
          at.y + 0.1 + 4 * up * fly * (1 - fly),
          at.z + Math.sin(around) * out * fly,
        );
        drops.setMatrixAt(i, place);
      });
      drops.instanceMatrix.needsUpdate = true;
      ring.scale.setScalar(0.2 + 1.1 * Math.sqrt(t));
      ring.material.opacity = 0.75 * (1 - t);
      puffs.forEach((puff, i) => {
        const k = clamp(t * 1.4 - i * 0.08, 0, 1);
        puff.position.set(
          at.x + Math.sin(i * 2.4) * 0.25,
          0.4 + k * 1.5,
          at.z + Math.cos(i * 2.4) * 0.2,
        );
        puff.scale.setScalar(0.5 + k * 1.1);
        puff.material.opacity = Math.sin(k * Math.PI) * 0.6;
      });
    });
    scene.remove(drops, ring, ...puffs);
    drops.geometry.dispose();
    (drops.material as THREE.Material).dispose();
    drops.dispose();
    ring.geometry.dispose();
    ring.material.dispose();
    for (const puff of puffs) puff.material.dispose();
  }
}

export const openSeas = (canvas: HTMLCanvasElement, options: SeaOptions): SeaScene =>
  new SeaScene(canvas, options);
export type { SeaScene };
