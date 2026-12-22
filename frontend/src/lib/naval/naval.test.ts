import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cellNamed, cellsOf, fits, FLEETS } from "./board";
import NavalTable from "./NavalTable.svelte";
import { NavalSession, stepBeat } from "./session.svelte";
import { FLIGHT_S, volleyS } from "./show";
import { eventText } from "./text";
import type { NavalEvent, NavalSeatView, NavalStepView, NavalView, Ship, Shot } from "./types";

// jsdom has no WebGL, so the table draws its flat seas: the same promises as the 3D one.

const at = (names: string) => names.split(" ").filter(Boolean).map(cellNamed);
const shot = (name: string, result: Shot["result"] = "agua", ship: Ship | null = null): Shot => ({
  cell: cellNamed(name),
  result,
  ship,
});
const ev = (kind: string, seat: number | null = null, shots: Shot[] = []) =>
  ({ kind, seat, shots }) as NavalEvent;

const MINE: Ship[] = [
  { kind: "portaaviones", cell: cellNamed("A1"), down: false },
  { kind: "acorazado", cell: cellNamed("C1"), down: false },
  { kind: "crucero", cell: cellNamed("E1"), down: false },
  { kind: "submarino", cell: cellNamed("G1"), down: false },
  { kind: "destructor", cell: cellNamed("I1"), down: false },
];
const CRUISER: Ship = { kind: "crucero", cell: cellNamed("E4"), down: false };

const seat = (i: number, extra: Partial<NavalSeatView> = {}) => ({
  seat: i,
  name: ["Ana", "Beto"][i],
  character: "roca" as const,
  marker: null,
  kind: i === 0 ? ("human" as const) : ("bot" as const),
  joined: true,
  online: true,
  forfeit_at: null,
  ready: true,
  ships: i === 0 ? MINE : null,
  sunk: [],
  hits: [],
  water: [],
  clear: [],
  ...extra,
});

function makeView(extra: Partial<NavalView> = {}): NavalView {
  const seats = extra.seats ?? [seat(0), seat(1)];
  return {
    id: "n1",
    game: "naval",
    version: 3,
    server_ms: 0,
    started: true,
    seats,
    score: [0, 0],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [],
    me: 0,
    step: 1,
    tiros: "repite",
    fleet: "clasica",
    fleet_ships: FLEETS.clasica,
    touching: false,
    placing: false,
    turn: 1,
    volley: 1,
    assisted: false,
    hint: [],
    winners: [],
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as unknown as NavalView;
}
const placing = (extra: Partial<NavalView> = {}) =>
  makeView({
    placing: true,
    turn: 0,
    seats: [seat(0, { ready: false, ships: [] }), seat(1)] as NavalView["seats"],
    ...extra,
  });

const idle = { events: [] as NavalEvent[], busy: false, thinking: false, beatSeat: null };
function table(view: NavalView, beat: Partial<Record<keyof typeof idle, unknown>> = {}) {
  const onPlace = vi.fn<(ships: readonly Ship[]) => Promise<void>>(async () => {});
  const onFire = vi.fn<(cells: readonly number[]) => Promise<void>>(async () => {});
  const made = render(NavalTable, {
    props: { ...idle, ...beat, view, onPlace, onFire } as never,
  });
  return { onPlace, onFire, ...made };
}
const line = () => screen.getByTestId("line").textContent;
const button = (name: RegExp) =>
  within(screen.getByTestId("actions")).getByRole<HTMLButtonElement>("button", { name });
const seaOf = (name: string) => screen.getByRole("group", { name });
const own = () => seaOf("Tu mar");
const rival = () => seaOf("El mar de Beto");
const cell = (name: string) => within(rival()).getByRole("button", { name });
const marks = (sea: HTMLElement, what: "hit" | "water" | "aimed") =>
  [...sea.querySelectorAll(`[data-${what}]`)].map((e) => e.getAttribute(`data-${what}`));
const key = (name: string) => fireEvent.keyDown(window, { key: name });
/** The ships as the buttons over them say: "Crucero E4". */
const berths = () =>
  within(own())
    .getAllByRole("button")
    .map((b) => b.getAttribute("aria-label")!);

beforeEach(() => {
  vi.useFakeTimers();
  // The same fleets in every run.
  let seed = 7;
  vi.spyOn(Math, "random").mockImplementation(
    () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31,
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("placing the fleet", () => {
  it("starts with a fleet that can go as it is", async () => {
    const { onPlace } = table(placing());
    expect(line()).toBe("Arrastrá tus barcos. Un toque los gira.");
    await fireEvent.click(button(/Listo/));
    const [ships] = onPlace.mock.calls[0];
    expect(ships.map((s) => s.kind)).toEqual(FLEETS.clasica);
    ships.forEach((s, i) => expect(fits(s, ships.slice(i + 1), false)).toBe(true));
  });

  it("moves and turns the chosen ship with the keys", async () => {
    const { onPlace } = table(placing());
    await key("5"); // the destroyer
    const before = berths();
    await key("ArrowLeft");
    expect(berths().slice(0, 4)).toEqual(before.slice(0, 4));
    expect(berths()[4]).not.toBe(before[4]);
    await key("ArrowRight");
    expect(berths()).toEqual(before);
    await key("ArrowUp");
    await key("r");
    await key("Enter");
    const [ships] = onPlace.mock.calls[0];
    ships.forEach((s, i) => expect(fits(s, ships.slice(i + 1), false)).toBe(true));
  });

  it("shuffles them", async () => {
    table(placing());
    const before = berths();
    await fireEvent.click(button(/Al azar/));
    await fireEvent.click(button(/Al azar/));
    expect(berths()).not.toEqual(before);
  });

  it("turns the ship touched, and drags it", async () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 100,
      height: 100,
    } as DOMRect);
    const { onPlace } = table(placing({ fleet_ships: ["crucero"] }));
    const ship = () => within(own()).getByRole("button", { name: /Crucero/ });
    const point = (kind: "Down" | "Move" | "Up", x: number, y: number) =>
      // jsdom has no PointerEvent with a place.
      fireEvent(
        ship(),
        new MouseEvent(`pointer${kind.toLowerCase()}`, { clientX: x, clientY: y, bubbles: true }),
      );
    const was = berths()[0].split(" ")[1];
    const [x, y] = [(cellNamed(was) % 10) * 10 + 5, Math.floor(cellNamed(was) / 10) * 10 + 5];
    await point("Down", x, y);
    await point("Move", 25, 35);
    await point("Up", 25, 35);
    expect(berths()).toEqual(["Crucero D3"]);
    await point("Down", 25, 35);
    await point("Up", 25, 35);
    await fireEvent.click(button(/Listo/));
    const [[one]] = onPlace.mock.calls[0];
    expect(cellsOf(one)).toContain(cellNamed("D3"));
  });

  it("waits for the rival, saying nothing of their ships (N2.6)", () => {
    table(placing({ to_act: 1, seats: [seat(0), seat(1, { ready: false })] as never }));
    expect(line()).toBe("Beto está ubicando su flota…");
    expect(rival().querySelectorAll("[data-ship]")).toHaveLength(0);
    expect(button(/Fuego/).disabled).toBe(true);
  });
});

describe("shooting", () => {
  it("aims first and fires with the button", async () => {
    const { onFire } = table(makeView());
    expect(line()).toBe("Te toca: elegí dónde tirar");
    expect(button(/Fuego/).disabled).toBe(true);
    await fireEvent.click(cell("B7"));
    await fireEvent.click(cell("C3")); // changed their mind
    expect(line()).toBe("Apuntás a C3");
    expect(marks(rival(), "aimed")).toEqual(["C3"]);
    expect(onFire).not.toHaveBeenCalled();
    await fireEvent.click(button(/Fuego/));
    expect(onFire).toHaveBeenCalledWith(at("C3"));
  });

  it("or with a second tap on the same cell", async () => {
    const { onFire } = table(makeView());
    await fireEvent.click(cell("J10"));
    await fireEvent.click(cell("J10"));
    expect(onFire).toHaveBeenCalledWith([99]);
  });

  it("doesn't aim where the answer is known (N3.4)", async () => {
    const beto = seat(1, { water: at("A1"), clear: at("A2") });
    table(makeView({ seats: [seat(0), beto] as never }));
    await fireEvent.click(cell("A2"));
    expect(line()).toBe("Ahí ya sabés lo que hay");
    expect(marks(rival(), "aimed")).toEqual([]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(line()).toBe("Te toca: elegí dónde tirar");
    await fireEvent.click(cell("A1"));
    await fireEvent.click(cell("C3"));
    expect(line()).toBe("Apuntás a C3");
  });

  it("takes as many cells as ships afloat in a salva (N4.3)", async () => {
    const { onFire } = table(makeView({ tiros: "salva", volley: 3 }));
    await fireEvent.click(cell("A1"));
    expect(line()).toBe("Elegí 2 más");
    await fireEvent.click(cell("A2"));
    await fireEvent.click(cell("A2")); // off again
    await fireEvent.click(cell("A3"));
    await fireEvent.click(cell("A5"));
    await fireEvent.click(cell("A7")); // a fourth lets go of the first
    await fireEvent.click(button(/Fuego/));
    expect(onFire).toHaveBeenCalledWith(at("A3 A5 A7"));
  });

  it("is played whole with the keys", async () => {
    const { onFire } = table(makeView());
    await key("ArrowDown"); // from E5
    await key("ArrowRight");
    await key(" ");
    expect(marks(rival(), "aimed")).toEqual(["F6"]);
    await key("Escape");
    expect(marks(rival(), "aimed")).toEqual([]);
    await key(" ");
    await key("Enter");
    expect(onFire).toHaveBeenCalledWith(at("F6"));
  });

  it("does nothing on the rival's turn", async () => {
    const { onFire } = table(makeView({ to_act: 1 }));
    expect(line()).toBe("Le toca a Beto");
    await fireEvent.click(cell("C3"));
    await key("Enter");
    expect(marks(rival(), "aimed")).toEqual([]);
    expect(onFire).not.toHaveBeenCalled();
  });

  it("says a hit shoots again (N4.2)", () => {
    const events = [ev("tirar", 0, [shot("E4", "tocado")])];
    table(makeView({ events, seats: [seat(0), seat(1, { hits: at("E4") })] as never }));
    expect(line()).toBe("E4: ¡tocado! · Tirás de nuevo");
  });

  it("aims where the hint says", async () => {
    const { onFire } = table(makeView({ assisted: true, hint: at("D6") }));
    await fireEvent.click(button(/Pista/));
    expect(line()).toBe("Pista: tirá a D6");
    await fireEvent.click(button(/Fuego/));
    expect(onFire).toHaveBeenCalledWith(at("D6"));
  });

  it("lets a player look at the other sea where one shows at a time", async () => {
    table(makeView());
    const away = () => own().closest(".away") !== null;
    expect(away()).toBe(true);
    await fireEvent.click(button(/Mi mar/));
    expect(away()).toBe(false);
    await fireEvent.click(button(/Mar rival/));
    expect(away()).toBe(true);
  });
});

describe("a volley in the air", () => {
  const before = makeView({ seats: [seat(0), seat(1, { hits: at("E4 E5") })] as never });
  const sunk = seat(1, { hits: at("E4 E5 E6"), sunk: [CRUISER], clear: at("D4") });
  const after = makeView({ seats: [seat(0), sunk] as never });
  const shots = [shot("E6", "hundido", CRUISER)];
  const beat = { events: [ev("tirar", 0, shots)], busy: true, beatSeat: 0 };

  it("tells what it did only once it lands", async () => {
    const { rerender } = table(before);
    await rerender({ view: after, ...beat } as never);
    const afloat = () =>
      within(screen.getByTestId("scores")).queryByRole("group", { name: "Beto: 4 barcos a flote" });
    await vi.advanceTimersByTimeAsync(300 * FLIGHT_S);
    expect(line()).toBe("Tiro a E6…");
    expect(marks(rival(), "hit")).toEqual(["E4", "E5"]);
    expect(afloat()).toBeNull();
    await vi.advanceTimersByTimeAsync(1600 * volleyS(shots));
    expect(line()).toBe("E6: ¡hundido! Era el crucero");
    expect(marks(rival(), "hit")).toEqual(["E4", "E5", "E6"]);
    expect(afloat()).not.toBeNull();
  });
});

describe("the end", () => {
  it("shows who won, both fleets and how well each shot (N6.3)", () => {
    const beto = seat(1, {
      ships: [CRUISER],
      sunk: [CRUISER],
      hits: at("E4 E5 E6"),
      water: at("A1"),
    });
    const over = { to_act: null, finished: true, seats: [seat(0), beto] as never };
    const { unmount } = table(makeView({ ...over, winners: [0] }));
    const end = screen.getByTestId("end");
    expect(end.textContent).toContain("¡Hundiste toda la flota!");
    expect(end.textContent).toContain("Ana: 3 de 4 tiros pegaron");
    unmount();
    table(makeView({ ...over, winners: [1] }));
    expect(screen.getByTestId("end").textContent).toContain("¡Ganó Beto!");
  });

  it("gives a spectator no buttons and no ships", () => {
    table(makeView({ me: null, seats: [seat(0, { ships: null }), seat(1)] as never }));
    expect(screen.queryByTestId("actions")).toBeNull();
    expect(seaOf("El mar de Ana")).toBeTruthy();
    expect(line()).toBe("Le toca a Ana");
  });
});

describe("the words for what happened", () => {
  const text = (e: NavalEvent) => eventText(e, makeView());

  it("has a line for each event", () => {
    expect(text(ev("empieza", 0))).toBe("Empezás vos");
    expect(text(ev("empieza", 1))).toBe("Empieza Beto");
    expect(text(ev("tirar", 0, [shot("B7")]))).toBe("B7: agua");
    expect(text(ev("tirar", 0, [shot("B7", "tocado")]))).toBe("B7: ¡tocado!");
    expect(text(ev("resultado"))).toBeNull();
  });

  it("counts a salva's shots together (N4.3)", () => {
    const salva = (...shots: Shot[]) => text(ev("tirar", 0, shots));
    expect(salva(shot("A1"), shot("A2"))).toBe("2 tiros, todos al agua");
    expect(salva(shot("A1"), shot("E4", "tocado"))).toBe("1 de 2 pegaron");
    expect(salva(shot("A1"), shot("E6", "hundido", CRUISER))).toBe(
      "1 de 2 pegaron. Hundido: el crucero",
    );
  });
});

describe("the session", () => {
  const step = (events: NavalEvent[], by: number | null, view = makeView()) =>
    ({ index: 1, seat: by, events, view }) as unknown as NavalStepView;

  it("waits as long as the shots take to land", () => {
    const shots = [shot("A1"), shot("A2")];
    const mine = stepBeat(step([ev("tirar", 0, shots)], 0), 0);
    expect(mine.think).toBe(0);
    expect(mine.ms).toBeGreaterThanOrEqual(1000 * volleyS(shots) * 0.35);
    const theirs = stepBeat(step([ev("tirar", 1, shots)], 1), 0);
    expect(theirs.ms).toBeGreaterThan(mine.ms + theirs.think);
    const last = stepBeat(step([ev("tirar", 0, shots), ev("resultado")], 0), 0);
    expect(last.ms).toBeGreaterThan(mine.ms);
  });

  it("shows placed ships at once, and gives time to read who starts", () => {
    expect(stepBeat(step([ev("colocar", 1)], 1), 0).ms).toBe(0);
    expect(stepBeat(step([ev("empieza", 1)], 1), 0).ms).toBeGreaterThan(500);
  });

  it("holds a shared device a little longer before it changes hands", () => {
    const next = makeView({ to_act: 1 });
    const wait = (shared: boolean) =>
      stepBeat(step([ev("tirar", 0, [shot("A1")])], 0, next), 0, shared).ms;
    expect(wait(true)).toBeGreaterThan(wait(false));
  });

  it("asks for the next player's own view behind the curtain", () => {
    const game = new NavalSession("local.n", () => {});
    const refresh = vi.spyOn(game, "refresh").mockResolvedValue();
    game.tokens = { 0: "a", 1: "b" };
    game.seat = 0;
    game.show(makeView({ to_act: 1 }));
    expect(game.seat).toBe(1);
    expect(game.revealed).toBe(false);
    expect(refresh).toHaveBeenCalled();
  });
});
