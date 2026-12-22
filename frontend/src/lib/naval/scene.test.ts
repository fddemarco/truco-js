import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cellNamed, FLEETS, LENGTH } from "./board";
import { middleOf, shipShapes } from "./models";
import { openSeas, type SeaScene } from "./scene";
import { FLIGHT_S, volleyS, type Sea, type SeaTable, type Side } from "./show";
import type { Ship, ShipKind, Shot } from "./types";

// The real 3D table with nothing to draw on: jsdom has no WebGL and no 2D canvas, so the
// renderer and what paints the textures are stand-ins. The camera, the pointer, the clock and
// everything on the seas are the ones that play.

vi.mock("three", async (original) => {
  class WebGLRenderer {
    shadowMap = {};
    setPixelRatio() {}
    setSize() {}
    render() {}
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

const ship = (kind: ShipKind, at: string, down = false): Ship => ({
  kind,
  cell: cellNamed(at),
  down,
});
const CRUISER = ship("crucero", "E4");
const EMPTY: Sea = { ships: [], sunk: [], hits: [], water: [], clear: [] };
const lay = (own: Partial<Sea> = {}, rival: Partial<Sea> = {}, extra: Partial<SeaTable> = {}) =>
  ({
    seas: [
      { ...EMPTY, ...own },
      { ...EMPTY, ...rival },
    ],
    placing: null,
    aimed: [],
    cursor: null,
    last: null,
    facing: 1,
    ...extra,
  }) as SeaTable;

const asks = { aim: vi.fn(), fits: vi.fn(() => true), move: vi.fn(), turn: vi.fn() };
let table: SeaScene;

function open(width = 1280, height = 800) {
  const canvas = document.createElement("canvas");
  Object.defineProperties(canvas, {
    clientWidth: { value: width },
    clientHeight: { value: height },
  });
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width, height }) as DOMRect;
  const insets = () => ({ top: 50, right: 0, bottom: 120, left: 0 });
  table = openSeas(canvas, { insets, mutter: vi.fn(), asks, pace: () => 1, first: false });
  table.set(lay());
  return table;
}
const pass = (seconds: number) => vi.advanceTimersByTimeAsync(1000 * seconds);

/** Where a cell is on the window, as [x, y]. */
function onScreen(side: Side, name: string): [x: number, y: number] {
  const { camera, canvas } = table.stage as unknown as {
    camera: THREE.PerspectiveCamera;
    canvas: HTMLCanvasElement;
  };
  const cell = cellNamed(name);
  const at = new THREE.Vector3(
    (side ? 6.55 : -6.55) + (cell % 10) - 4,
    0,
    Math.floor(cell / 10) - 4,
  );
  camera.updateMatrixWorld();
  at.project(camera);
  return [((at.x + 1) / 2) * canvas.clientWidth, ((1 - at.y) / 2) * canvas.clientHeight];
}
const point = (side: Side, name: string) => {
  const [clientX, clientY] = onScreen(side, name);
  return new MouseEvent("pointermove", { clientX, clientY }) as PointerEvent;
};
/** How many pegs of a colour are up. */
function pegs(what: "hits" | "water") {
  return (table as unknown as { pegs: Record<string, THREE.InstancedMesh> }).pegs[what].count;
}
const boats = (side: Side) => (table as unknown as { boats: THREE.Group[][] }).boats[side];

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

describe("the ships' models", () => {
  it("stay over their own cells, and low", () => {
    const shape = shipShapes();
    for (const kind of Object.keys(LENGTH) as ShipKind[]) {
      const made = shape(kind);
      expect(shape(kind)).toBe(made);
      made.computeBoundingBox();
      const { min, max } = made.boundingBox!;
      expect(min.x).toBeGreaterThan(-0.56);
      expect(max.x).toBeLessThan(LENGTH[kind] - 1 + 0.56);
      expect(Math.max(-min.z, max.z)).toBeLessThan(0.5);
      expect(max.y).toBeLessThan(0.8);
      expect(middleOf(kind)).toBe((LENGTH[kind] - 1) / 2);
    }
  });
});

describe("the pointer", () => {
  it("aims at the cell of the rival's sea under it, never at one's own", async () => {
    open();
    await pass(0.1);
    for (const name of ["A1", "B7", "J10", "J1"]) {
      table.tap(point(1, name));
      expect(asks.aim).toHaveBeenLastCalledWith(cellNamed(name));
    }
    asks.aim.mockClear();
    table.tap(point(0, "E5"));
    expect(asks.aim).not.toHaveBeenCalled();
  });

  it("drags a ship to other cells, and turns it with a tap", async () => {
    open();
    const ships = [ship("acorazado", "B2"), CRUISER];
    table.set(lay({ ships }, {}, { placing: { picked: 0 }, facing: 0 }));
    await pass(0.1);
    const drag = table.grab(point(0, "E5"))!;
    drag.move(point(0, "H6"));
    drag.drop(true);
    expect(asks.move).toHaveBeenCalledWith(1, ship("crucero", "H5"));
    table.grab(point(0, "E6"))!.drop(false);
    expect(asks.turn).toHaveBeenCalledWith(1, cellNamed("E6"));
    expect(table.grab(point(0, "J10"))).toBeNull();
  });

  it("keeps a ship dragged off the edge whole on the board", async () => {
    open();
    table.set(lay({ ships: [CRUISER] }, {}, { placing: { picked: 0 }, facing: 0 }));
    await pass(0.1);
    asks.fits.mockReturnValueOnce(false);
    const drag = table.grab(point(0, "E4"))!;
    drag.move(point(1, "A1"));
    drag.drop(true);
    expect(asks.move).toHaveBeenCalledWith(0, ship("crucero", "A8"));
  });

  it("holds nothing once the fleet is placed", async () => {
    open();
    table.set(lay({ ships: [CRUISER] }));
    await pass(0.1);
    expect(table.grab(point(0, "E5"))).toBeNull();
  });
});

describe("what lies on the seas", () => {
  it("slides a ship to its new place, and drops the ones that aren't there", async () => {
    open();
    table.set(lay({ ships: [CRUISER, ship("destructor", "A1")] }));
    const [cruiser] = boats(0);
    const from = cruiser.position.clone();
    table.set(lay({ ships: [ship("crucero", "D5", true)] }));
    expect(boats(0)).toEqual([cruiser]);
    await pass(0.6);
    expect(cruiser.position.distanceTo(from)).toBeCloseTo(0); // turned around its middle
    expect(cruiser.rotation.y).toBeCloseTo(-Math.PI / 2);
  });

  it("has every ship of a fleet and a peg per shot", () => {
    open();
    const ships = FLEETS.cuaderno.map((kind, i) => ({ kind, cell: i * 10, down: false }));
    table.set(lay({ ships, hits: [0, 1], water: [99] }, { water: [5, 6], clear: [7] }));
    expect(boats(0)).toHaveLength(10);
    expect([pegs("hits"), pegs("water")]).toEqual([2, 3]);
  });
});

describe("a volley", () => {
  const shots: Shot[] = [
    { cell: cellNamed("A1"), result: "agua", ship: null },
    { cell: cellNamed("E6"), result: "hundido", ship: CRUISER },
  ];
  const hits = [cellNamed("E4"), cellNamed("E5")];

  it("puts each peg in when its shot lands, and brings up the ship sunk", async () => {
    open();
    table.set(lay({}, { hits }, { aimed: shots.map((s) => s.cell) }));
    const done = vi.fn();
    void table.fire(1, shots).then(done);
    await pass(FLIGHT_S * 0.8);
    expect([pegs("hits"), pegs("water")]).toEqual([2, 0]);
    expect(boats(1)).toHaveLength(0);
    await pass(FLIGHT_S * 0.2 + 0.1);
    expect([pegs("hits"), pegs("water")]).toEqual([2, 1]);
    expect(done).not.toHaveBeenCalled();
    await pass(volleyS(shots) - FLIGHT_S);
    expect([pegs("hits"), pegs("water")]).toEqual([3, 1]);
    expect(boats(1)).toHaveLength(1);
    expect(done).toHaveBeenCalled();
    const [sunk] = boats(1);
    table.set(lay({}, { ships: [CRUISER], sunk: [CRUISER], hits: [...hits, cellNamed("E6")] }));
    expect(boats(1)).toEqual([sunk]);
  });

  it("ends at once when the table moves on", async () => {
    open();
    const done = vi.fn();
    void table.fire(1, shots).then(done);
    await pass(0.1);
    table.set(lay());
    await pass(0);
    expect(done).toHaveBeenCalled();
    expect([pegs("hits"), pegs("water")]).toEqual([0, 0]);
  });

  it("tells it without the flight where less motion is asked for", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    open();
    void table.fire(0, shots);
    expect([pegs("hits"), pegs("water")]).toEqual([1, 1]);
  });
});

describe("an upright window", () => {
  it("shows the sea that matters, and pans to the other one", async () => {
    open(390, 844);
    const inSight = (side: Side) =>
      ["A1", "A10", "J1", "J10"].every((name) => {
        const [x, y] = onScreen(side, name);
        return x > 0 && x < 390 && y > 50 && y < 724;
      });
    await pass(0.1);
    expect([inSight(0), inSight(1)]).toEqual([false, true]);
    table.set(lay({}, {}, { facing: 0 }));
    await pass(0.8);
    expect([inSight(0), inSight(1)]).toEqual([true, false]);
  });

  it("has both in sight in a wide one", async () => {
    open(844, 390);
    await pass(0.1);
    for (const side of [0, 1] as const)
      for (const name of ["A1", "J10"]) {
        const [x] = onScreen(side, name);
        expect(x > 0 && x < 844).toBe(true);
      }
  });
});
