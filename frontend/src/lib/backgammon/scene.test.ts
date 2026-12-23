import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { topOf, type Turn } from "$lib/stage/dice/throws";
import { spotOf, turnTall, type Side } from "./layout";
import { BAR, OFF, side, START } from "./rules";
import { openBoard, type BoardScene } from "./scene";
import { MOVE_S, TOSS_S, type BoardTable } from "./show";

// The real 3D table with nothing to draw on: jsdom has no WebGL and no 2D canvas, so the
// renderer and what paints the textures are stand-ins. The camera, the pointer, the clock and
// everything on the board are the ones that play.

vi.mock("three", async (original) => {
  class WebGLRenderer {
    shadowMap = {};
    setPixelRatio() {}
    setSize() {}
    render(scene: THREE.Scene) {
      scene.updateMatrixWorld();
    }
    dispose() {}
  }
  class PMREMGenerator {
    fromScene = () => ({ texture: null });
    dispose() {}
  }
  return { ...(await original<typeof THREE>()), WebGLRenderer, PMREMGenerator };
});

/** A 2D context that takes any call and paints nothing. */
const brush = (): CanvasRenderingContext2D =>
  new Proxy({} as Record<string | symbol, unknown>, {
    get: (own, name) => own[name] ?? (() => brush()),
    set: (own, name, value) => {
      own[name] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

const lay = (extra: Partial<BoardTable> = {}): BoardTable => ({
  sides: [START, START],
  nearDark: false,
  choice: null,
  dice: [],
  cube: null,
  ...extra,
});
const choosing = (extra: Partial<NonNullable<BoardTable["choice"]>> = {}) =>
  lay({
    choice: { side: 0, starts: [13, 8], picked: null, ends: [], ...extra },
    dice: [
      { n: 5, spent: false },
      { n: 3, spent: false },
    ],
  });

const asks = { tap: vi.fn(), hold: vi.fn(), drop: vi.fn(), throwIt: vi.fn() };
let table: BoardScene;
let tall = false;

function open(width = 1280, height = 800) {
  tall = width < height;
  const canvas = document.createElement("canvas");
  Object.defineProperties(canvas, {
    clientWidth: { value: width },
    clientHeight: { value: height },
  });
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width, height }) as DOMRect;
  const insets = () => ({ top: 50, right: 0, bottom: 120, left: 0 });
  table = openBoard(canvas, { insets, mutter: vi.fn(), asks, pace: () => 1 });
  table.set(lay());
  return table;
}
const pass = (seconds: number) => vi.advanceTimersByTimeAsync(1000 * seconds);

type Moving = THREE.Object3D & { visible: boolean };
const inside = () =>
  table as unknown as {
    stacks: Moving[][][];
    dice: (Moving & { cube: THREE.Object3D })[];
    starts: Moving[];
    ends: Moving[];
    counts: { badge: Moving }[];
    way: Moving;
    cube: Moving;
    tray: THREE.Object3D;
    cup: THREE.Object3D;
  };
const shown = (things: readonly Moving[]) => things.filter((x) => x.visible).length;
/** The numbers on top of the dice in sight, wherever they are. */
const numbers = () =>
  inside()
    .dice.filter((d) => d.visible)
    .map((d) => topOf(d.quaternion.clone().multiply(d.cube.quaternion).toArray() as Turn));

/** Where a place of the board is on the window. */
function onScreen(at: THREE.Vector3): { clientX: number; clientY: number } {
  const { camera, canvas } = table.stage as unknown as {
    camera: THREE.PerspectiveCamera;
    canvas: HTMLCanvasElement;
  };
  camera.updateMatrixWorld();
  const p = at.clone().project(camera);
  return {
    clientX: ((p.x + 1) / 2) * canvas.clientWidth,
    clientY: ((1 - p.y) / 2) * canvas.clientHeight,
  };
}
function point(who: Side, number: number, i = 0, aside = 0, y = 0.2): PointerEvent {
  const spot = spotOf(who, number, i);
  const [x, z] = turnTall(tall, spot.x + aside, spot.z);
  return new MouseEvent("pointermove", onScreen(new THREE.Vector3(x, y, z))) as PointerEvent;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(brush as never);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  table?.dispose();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe.each([
  ["a wide window", 1280, 800],
  ["an upright phone", 390, 844],
])("in %s", (_, width, height) => {
  it("has the whole board and the tray in sight", async () => {
    open(width, height);
    await pass(2);
    const things = [
      ...inside().stacks.flat(2),
      inside().tray,
      inside().cup.getWorldPosition(new THREE.Vector3()),
    ].map((x) => (x instanceof THREE.Vector3 ? x : x.position));
    for (const at of things) {
      const { clientX, clientY } = onScreen(at);
      expect(clientX).toBeGreaterThan(0);
      expect(clientX).toBeLessThan(width);
      expect(clientY).toBeGreaterThan(50);
      expect(clientY).toBeLessThan(height - 120);
    }
  });

  it("knows which point is touched, by the numbers of who chooses", async () => {
    open(width, height);
    table.set(choosing());
    await pass(2);
    for (const number of [1, 6, 7, 12, 13, 18, 19, 24]) {
      table.tap(point(0, number));
      expect(asks.tap).toHaveBeenLastCalledWith(number);
    }
    table.set(choosing({ side: 1 }));
    table.tap(point(1, 24));
    expect(asks.tap).toHaveBeenLastCalledWith(24);
    table.tap(point(0, 24));
    expect(asks.tap).toHaveBeenLastCalledWith(1);
  });

  it("takes a tap just beside a point that can be chosen as meant for it", async () => {
    open(width, height);
    table.set(choosing());
    await pass(2);
    table.tap(point(0, 8, 2, 0.8));
    expect(asks.tap).toHaveBeenLastCalledWith(8);
  });
});

describe("the pointer", () => {
  it("throws with a tap on the cup or the tray", async () => {
    open();
    await pass(2);
    const { x, z } = inside().tray.position;
    table.tap(new MouseEvent("click", onScreen(new THREE.Vector3(x, 0, z))));
    expect(asks.throwIt).toHaveBeenCalled();
    expect(asks.tap).not.toHaveBeenCalled();
  });

  it("drags a checker to a point, and says where from and where to", async () => {
    open();
    table.set(choosing());
    await pass(2);
    const drag = table.grab(point(0, 13, 4))!;
    drag.move(point(0, 10, 0, 0, 1.1));
    expect(asks.hold).toHaveBeenCalledWith(13);
    table.set(choosing({ picked: 13, ends: [10, 8, 5] }));
    drag.move(point(0, 8, 3, 0, 1.1));
    drag.drop(true);
    expect(asks.hold).toHaveBeenCalledTimes(1);
    expect(asks.drop).toHaveBeenCalledWith(13, 8);
  });

  it("puts a checker let go of nowhere back where it was", async () => {
    open();
    const picked = choosing();
    table.set(picked);
    await pass(2);
    const checker = inside().stacks[0][13][4];
    const home = checker.position.clone();
    const drag = table.grab(point(0, 13, 4))!;
    drag.move(point(0, 20, 0, 0, 1.1));
    expect(checker.position.distanceTo(home)).toBeGreaterThan(3);
    drag.drop(true);
    table.set({ ...picked });
    await pass(1);
    expect(checker.position.distanceTo(home)).toBeCloseTo(0);
  });

  it("takes a press that didn't move as a tap, and holds only what can move", async () => {
    open();
    table.set(choosing());
    await pass(2);
    table.grab(point(0, 8, 2))!.drop(false);
    expect(asks.tap).toHaveBeenCalledWith(8);
    expect(table.grab(point(0, 6))).toBeNull();
    table.set(lay());
    expect(table.grab(point(0, 8))).toBeNull();
  });
});

describe("what lies on the board", () => {
  it("moves the checker that moved, and sends the one hit to the bar", async () => {
    open();
    const before = lay({ sides: [START, side({ 24: 2, 13: 5, 8: 3, 6: 4, 4: 1 })] });
    table.set(before);
    await pass(2);
    const mine = inside().stacks[0][24][1];
    const theirs = inside().stacks[1][4][0];
    table.set(
      lay({
        sides: [
          side({ 24: 1, 21: 1, 13: 5, 8: 3, 6: 5 }),
          side({ 25: 1, 24: 2, 13: 5, 8: 3, 6: 4 }),
        ],
      }),
    );
    expect(inside().stacks[0][21]).toEqual([mine]);
    expect(inside().stacks[1][BAR]).toEqual([theirs]);
    await pass(2 * MOVE_S + 0.2);
    expect(mine.position.x).toBeCloseTo(spotOf(0, 21, 0).x);
    expect(theirs.position.x).toBeCloseTo(0);
  });

  it("stands the ones borne off on their edges, and lights the way there", async () => {
    open();
    table.set(
      lay({
        sides: [side({ 3: 2 }), START],
        choice: { side: 0, starts: [3], picked: 3, ends: [OFF, 1] },
      }),
    );
    await pass(1);
    expect(inside().stacks[0][OFF]).toHaveLength(13);
    expect(inside().stacks[0][OFF][0].quaternion.w).toBeCloseTo(Math.SQRT1_2);
    expect(inside().way.visible).toBe(true);
    expect([shown(inside().starts), shown(inside().ends)]).toEqual([1, 1]);
  });

  it("counts the checkers of a pile", () => {
    open();
    table.set(lay({ sides: [side({ 6: 8, 5: 5, 4: 2 }), START] }));
    expect(shown(inside().counts.map((c) => c.badge))).toBe(1);
  });

  it("puts the cube by who has it", async () => {
    open();
    expect(inside().cube.visible).toBe(false);
    table.set(lay({ cube: { value: 1, owner: null } }));
    expect(inside().cube.position.z).toBeCloseTo(0);
    table.set(lay({ cube: { value: 2, owner: 1 } }));
    await pass(1);
    expect(inside().cube.position.z).toBeLessThan(-4);
    table.set(lay({ cube: { value: 4, owner: 0 } }));
    await pass(1);
    expect(inside().cube.position.z).toBeGreaterThan(4);
  });
});

describe("a throw", () => {
  it("lands on the numbers it was told, whichever way the dice tumble", async () => {
    open();
    for (const seed of [0, 1, 6, 7]) {
      table.shake();
      await pass(0.6);
      const done = vi.fn();
      void table.roll({ dice: [6, 2], seed }).then(done);
      await pass(0.3);
      expect(done).not.toHaveBeenCalled();
      await pass(TOSS_S);
      expect(done).toHaveBeenCalled();
      expect(numbers()).toEqual([6, 2]);
    }
  });

  it("takes the dice to the middle of the board, and four for a double", async () => {
    open();
    void table.roll({ dice: [4, 4], seed: 3 });
    await pass(TOSS_S + 0.2);
    table.set(lay({ dice: [true, false, false, false].map((spent) => ({ n: 4, spent })) }));
    await pass(1);
    expect(numbers()).toEqual([4, 4, 4, 4]);
    for (const die of inside().dice)
      expect(die.getWorldPosition(new THREE.Vector3()).z).toBeCloseTo(0);
    table.shake();
    await pass(1);
    expect(shown(inside().dice)).toBe(0); // all in the cup
  });

  it("is called off when the table goes on without it", async () => {
    open();
    table.set(choosing());
    await pass(1);
    table.shake();
    await pass(1);
    table.set(lay());
    await pass(0.1);
    expect(numbers()).toEqual([5, 3]);
  });

  it("just shows the numbers where less motion is asked for", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    open();
    const done = vi.fn();
    void table.roll({ dice: [1, 5], seed: 2 }).then(done);
    await pass(0);
    expect(done).toHaveBeenCalled();
    expect(numbers()).toEqual([1, 5]);
  });
});
