import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countOf } from "$lib/achievements/award";
import type { Achievement } from "$lib/achievements/levels";
import { setLocale } from "$lib/i18n.svelte";
import { resetNav } from "$lib/setup/testNav.svelte";
import BolitaHome from "./BolitaHome.svelte";
import BolitaTable from "./BolitaTable.svelte";
import FlatCups from "./FlatCups.svelte";
import {
  answerOf,
  answersOf,
  newGame,
  recordKey,
  roundOf,
  type Game,
  type Options,
  type Round,
} from "./game";
import { SURPRISES } from "./party";
import { BolitaSession } from "./session.svelte";
import type { CupShow } from "./show";
import { gameSave, optionsSave, recordsSave } from "./store";

const { goto } = vi.hoisted(() => ({ goto: vi.fn() }));
vi.mock("$app/navigation", async () => ({
  ...(await import("$lib/setup/testNav.svelte")),
  goto,
}));
vi.mock("$app/state", () => import("$lib/setup/testNav.svelte"));

const OPTIONS: Options = { cups: 4, speed: "normal", length: "corta", double: false, party: false };

/** A table that draws nothing and only writes down what it was asked to show. */
function silent() {
  const calls: [string, ...unknown[]][] = [];
  const note =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push([name, ...args]);
      return Promise.resolve();
    };
  const show = Object.fromEntries(
    ["set", "present", "run", "mark", "reveal", "tidy", "turnTo", "dispose"].map((name) => [
      name,
      note(name),
    ]),
  ) as unknown as CupShow;
  return { show, calls, of: (name: string) => calls.filter((c) => c[0] === name) };
}

function started(game: Partial<Game> = {}) {
  gameSave.save({ ...newGame(OPTIONS, 3), ...game });
  const session = new BolitaSession();
  const table = silent();
  session.attach(table.show);
  return { session, ...table };
}
/** Waits for what the flat table shows, on a clock that doesn't make the test wait. */
async function shown(moving: Promise<void>) {
  let over = false;
  void moving.finally(() => (over = true));
  while (!over) await vi.advanceTimersByTimeAsync(16);
  await moving;
}
const rightPlace = (s: BolitaSession) => answerOf(roundOf(s.game));

beforeEach(() => {
  localStorage.clear();
  resetNav();
  goto.mockClear();
  setLocale("es");
  optionsSave.save(OPTIONS);
  HTMLDialogElement.prototype.showModal ??= () => {};
});

describe("a round", () => {
  it("shows the ball, then the whole shuffle decided before it, and waits for the answer", async () => {
    const { session, of, calls } = started();
    const round = roundOf(session.game);
    await session.choose(0); // nothing to answer yet
    await session.shuffle();
    expect(calls.map((c) => c[0])).toEqual(["set", "turnTo", "present", "run"]);
    expect(of("present")[0][1]).toEqual([round.start]);
    expect(of("run")[0][1]).toEqual(round);
    expect(session.phase).toBe("pick");
    await session.shuffle(); // not again before an answer
    expect(of("run")).toHaveLength(1);
  });

  it("counts a ball found and starts the next round where it is (B1.3)", async () => {
    const { session, of } = started();
    await session.shuffle();
    const place = rightPlace(session);
    await session.choose(place);
    expect(of("reveal")[0]).toEqual(["reveal", [place], [place]]);
    expect([session.game.found, session.game.missed]).toEqual([1, 0]);
    expect(session.says[0]).toBe("bolita.found");
    await session.shuffle();
    expect(of("present")[1][1]).toEqual([place]);
  });

  it("says nothing of the answer before the cup is up", async () => {
    const { session, show } = started();
    let seen: unknown;
    show.reveal = () => {
      seen = [session.game.found, session.best, session.says[0]];
      return Promise.resolve();
    };
    await session.shuffle();
    await session.choose(rightPlace(session));
    expect(seen).toEqual([0, 0, "bolita.see"]);
    expect(session.best).toBe(1);
  });

  it("keeps the answer from the moment it is given, and replays the round if left before (B6.2)", async () => {
    const { session, show } = started();
    await session.shuffle();
    expect(roundOf(new BolitaSession().game)).toEqual(roundOf(session.game));
    show.reveal = () => new Promise(() => {}); // the page closes while the cup goes up
    void session.choose((rightPlace(session) + 1) % 4);
    expect(new BolitaSession().game.missed).toBe(1);
  });

  it("replays the same shuffle in glass, from its end and back (B5.1)", async () => {
    const { session, of } = started();
    await session.replay(); // nothing played yet
    expect(of("turnTo")).toHaveLength(0);
    await session.shuffle();
    await session.choose(rightPlace(session));
    const before = session.game;
    await session.replay();
    const [first, back, again] = of("run").map((c) => c[1] as Round);
    expect(of("turnTo").at(-1)).toEqual(["turnTo", true]);
    expect(back.start).toBe(answerOf(first));
    expect(answerOf(back)).toBe(first.start);
    expect(again).toEqual(first);
    expect(session.game).toEqual(before);
    expect(session.phase).toBe("ready");
  });
});

describe("the table", () => {
  it("plays with the buttons and the number keys, on the flat table when there is no 3D", async () => {
    const session = new BolitaSession();
    render(BolitaTable, { session });
    expect(screen.getByTestId("flat-cups").querySelectorAll(".cup")).toHaveLength(4);
    const table = silent();
    session.attach(table.show);
    await tick();
    expect(screen.getByRole("status").textContent).toContain("Tocá Mezclar");
    await fireEvent.click(screen.getByRole("button", { name: "Mezclar" }));
    await vi.waitFor(() => expect(session.phase).toBe("pick"));
    await fireEvent.keyDown(window, { key: String(rightPlace(session) + 1) });
    await vi.waitFor(() => expect(session.phase).toBe("ready"));
    expect(screen.getByTestId("bolita-stats").textContent).toContain("Encontradas: 1");
    expect(screen.getByTestId("bolita-stats").textContent).toContain("Récord: 1");
    await fireEvent.keyDown(window, { key: "r" });
    await vi.waitFor(() => expect(session.says[0]).toBe("bolita.same"));
  });

  it("ends at the third miss with the record, and plays again", async () => {
    const { session } = started({ found: 5, missed: 2, at: 1, run: 1, bestRun: 3 });
    render(BolitaTable, { session });
    session.attach(silent().show);
    await session.shuffle();
    await session.choose((rightPlace(session) + 1) % 4);
    await tick();
    // Five are a record here, the first game with these options.
    const result = screen.getByRole("dialog", { name: "¡Nuevo récord!" });
    expect(within(result).getByTestId("final-score").textContent).toMatch(/Encontradas\s*5/);
    expect(within(result).getByTestId("end-racha").textContent).toContain("3 seguidas");
    expect(countOf("bolita", { id: "encontradas" } as Achievement)).toBe(5);
    expect(gameSave.load()).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Otra partida" }));
    expect(session.game).toMatchObject({ found: 0, missed: 0, at: null, options: OPTIONS });
    expect(screen.queryByTestId("game-over")).toBeNull();
  });

  it("changes the cups and the speed from its menu", async () => {
    const { session } = started();
    render(BolitaTable, { session });
    const table = silent();
    session.attach(table.show);
    await tick();
    await fireEvent.click(screen.getByTestId("table-menu"));
    await fireEvent.click(screen.getByRole("menuitem", { name: "Opciones" }));
    await fireEvent.click(screen.getByRole("radio", { name: "7" }));
    await fireEvent.click(screen.getByRole("radio", { name: "Relámpago" }));
    await fireEvent.click(screen.getByRole("switch", { name: "Dos cambios a la vez" }));
    await fireEvent.click(screen.getByRole("button", { name: "Jugar" }));
    const chosen: Options = {
      cups: 7,
      speed: "relampago",
      length: "corta",
      double: true,
      party: false,
    };
    expect(session.game.options).toEqual(chosen);
    expect(optionsSave.load()).toEqual(chosen);
    expect(table.of("set").at(-1)).toEqual(["set", 7, null, 7]);
  });
});

describe("the flat table", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("carries the ball in its cup from start to end", async () => {
    let show!: CupShow;
    const onTap = vi.fn();
    render(FlatCups, { onready: (s: CupShow) => (show = s), onTap });
    const round = roundOf({
      ...newGame({ cups: 5, speed: "relampago", length: "corta", double: true, party: false }, 8),
      found: 30,
    });
    round.steps.length = 3;
    show.set(5, round.start, 5);
    await tick();
    const holder = () => document.querySelector<HTMLElement>(".cup:has(.ball)")!;
    await shown(show.present([round.start]));
    await shown(show.run(round));
    await shown(show.turnTo(true));
    await tick();
    const xs = [...document.querySelectorAll<HTMLElement>(".cup")].map((c) => Number(c.dataset.x));
    const place = xs.toSorted((a, b) => a - b).indexOf(Number(holder().dataset.x));
    expect(place).toBe(answerOf(round));
    await fireEvent.click(holder());
    expect(onTap).toHaveBeenCalledWith(place);
  });

  it("shows every surprise of Modo Fiesta (B7), the balls always in their cups", async () => {
    let show!: CupShow;
    render(FlatCups, { onready: (s: CupShow) => (show = s), onTap: vi.fn() });
    const game = {
      ...newGame({ ...OPTIONS, party: true, speed: "relampago" }, 5),
      round: 1,
      deck: [...SURPRISES],
    } satisfies Game;
    const round = roundOf(game);
    const step = { swaps: [], rate: 5 };
    round.start = 1;
    round.extras = [2];
    round.steps = [
      { ...step, moment: { kind: "join", place: 0 } }, // the balls are in 2 and 3
      { ...step, moment: { kind: "paint", colours: [0, 1, 2, 3, 4] } },
      { ...step, moment: { kind: "beer" } },
      { ...step, moment: { kind: "dark", on: true } },
      { swaps: [{ a: 0, b: 2, front: true }], rate: 5 }, // 0 and 3
      { ...step, moment: { kind: "leave", place: 1, kicked: true } }, // 0 and 2
    ];
    const cups = () => [...document.querySelectorAll<HTMLElement>(".cup")];
    const inOrder = () => cups().toSorted((a, b) => Number(a.dataset.x) - Number(b.dataset.x));
    show.set(4, 1, 5);
    await shown(show.present([1, 2]));
    const seen: string[] = [];
    await shown(show.run(round, (moment) => seen.push(moment.kind)));
    await tick();
    expect(seen).toEqual(["join", "paint", "beer", "dark", "leave"]);
    expect(cups()).toHaveLength(4);
    expect(document.querySelector(".beer")).toBeTruthy();
    expect(document.querySelector(".dark")).toBeTruthy();
    show.mark([0, 2]);
    await tick();
    expect(inOrder().map((c) => c.querySelector(".marked") !== null)).toEqual([
      true,
      false,
      true,
      false,
    ]);
    await shown(show.reveal([0, 2], answersOf(round)));
    await tick();
    expect(inOrder().map((c) => c.querySelector(".ball") !== null)).toEqual([
      true,
      false,
      true,
      false,
    ]);
    await shown(show.tidy([]));
    await tick();
    expect(document.querySelectorAll(".beer, .dark, .loose")).toHaveLength(0);
    await shown(show.turnTo(true));
    await tick();
    expect(document.querySelectorAll(".ball")).toHaveLength(1);
  });
});

describe("Modo Fiesta (B7)", () => {
  const PARTY: Options = { ...OPTIONS, party: true };

  it("asks for every ball, and lets a cup be taken back until the last (B7.3)", async () => {
    const { session, of } = started({ options: PARTY, round: 1, deck: ["bolitas"] });
    render(BolitaTable, { session });
    session.attach(silent().show);
    const table = silent();
    session.attach(table.show);
    expect(of("set")[0]).toEqual(["set", 4, null, 5]); // room for one more cup
    await session.shuffle();
    await tick();
    const balls = answersOf(roundOf(session.game));
    expect(table.of("present")[0][1]).toHaveLength(2);
    expect(screen.getByRole("status", { name: "Sorpresas de esta ronda" }).textContent).toContain(
      "Más bolitas",
    );
    const wrong = [0, 1, 2, 3].find((p) => !balls.includes(p))!;
    await session.choose(wrong);
    await session.choose(wrong); // taken back
    await session.choose(balls[1]);
    await tick();
    expect(session.phase).toBe("pick");
    expect(
      screen.getByRole("button", { name: `Vaso ${balls[1] + 1}`, pressed: true }),
    ).toBeTruthy();
    await session.choose(balls[0]);
    expect(table.of("mark").map((c) => c[1])).toEqual([
      [wrong],
      [],
      [balls[1]],
      [balls[1], balls[0]],
    ]);
    expect(session.game).toMatchObject({ found: 2, missed: 0, round: 2 });
    expect(session.says[0]).toBe("bolita.found");
  });

  it("says what was missing when only some are found", async () => {
    const { session } = started({ options: PARTY, round: 1, deck: ["bolitas"] });
    await session.shuffle();
    const balls = answersOf(roundOf(session.game));
    await session.choose(balls[0]);
    await session.choose([0, 1, 2, 3].find((p) => !balls.includes(p))!);
    expect(session.says).toEqual(["bolita.foundSome", { n: 1, of: 2 }]);
    expect(session.game).toMatchObject({ found: 1, missed: 1 });
  });

  it("names each surprise as it comes, offers the cups left, and puts them back after", async () => {
    const { session, show, of } = started({ options: PARTY, round: 1, deck: ["patada"] });
    const run = show.run.bind(show);
    show.run = async (round, onMoment) => {
      await run(round);
      for (const { moment } of round.steps) if (moment) onMoment?.(moment);
    };
    await session.shuffle();
    expect(session.happened).toEqual(["patada"]);
    expect(session.choices).toBe(3);
    await session.choose(3); // that cup is gone
    expect(session.phase).toBe("pick");
    await session.choose(rightPlace(session));
    await session.replay();
    await session.shuffle();
    const [first, second] = of("tidy").map((c) => c[1] as Round["steps"]);
    expect(first).toEqual([]);
    expect(second.map((s) => s.moment?.kind)).toEqual(["join"]);
  });

  it("is chosen in the menu, which says what can happen", async () => {
    render(BolitaHome);
    await fireEvent.click(screen.getByRole("button", { name: /Vasos y velocidad/ }));
    await tick();
    expect(screen.queryByText("¡Patada!")).toBeNull();
    await fireEvent.click(screen.getByRole("switch", { name: "Modo Fiesta" }));
    expect(screen.getByText("¡Patada!")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Jugar" }));
    expect(gameSave.load()).toMatchObject({ options: { party: true }, round: 0 });
    expect(gameSave.load()?.deck).toHaveLength(6);
  });
});

describe("the home", () => {
  it("plays with the last options, or goes on with the game left halfway", () => {
    recordsSave.save({ [recordKey(OPTIONS)]: 9 });
    const { unmount } = render(BolitaHome);
    const play = screen.getByRole("link", { name: /Jugar/ });
    expect(play.textContent).toContain("4 vasos, velocidad normal");
    expect(play.getAttribute("href")).toBe("/bolita/play");
    expect(screen.getByTestId("records").textContent).toContain("9");
    unmount();
    gameSave.save({ ...newGame({ ...OPTIONS, cups: 6 }, 1), found: 2, at: 0 });
    render(BolitaHome);
    expect(screen.getByRole("link", { name: /Seguir la partida/ }).textContent).toContain(
      "6 vasos, velocidad normal. Encontradas: 2",
    );
  });

  it("starts a game with the options chosen", async () => {
    render(BolitaHome);
    await fireEvent.click(screen.getByRole("button", { name: /Vasos y velocidad/ }));
    await tick();
    await fireEvent.click(screen.getByRole("radio", { name: "3" }));
    await fireEvent.click(screen.getByRole("button", { name: "Jugar" }));
    expect(gameSave.load()?.options.cups).toBe(3);
    expect(goto).toHaveBeenCalledWith("/bolita/play", { replaceState: true });
  });
});
