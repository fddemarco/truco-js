import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHARACTERS } from "$lib/avatar/avatar";
import AwayPlayers from "./AwayPlayers.svelte";
import { canExit, endOutcome, running, secondsLeft } from "./exit";
import ExitDialog from "./ExitDialog.svelte";
import MatchEnded from "./MatchEnded.svelte";
import type { EndView, TableSeatView, TableView } from "./types";

const seat = (i: number, over: Partial<TableSeatView> = {}): TableSeatView => ({
  seat: i,
  name: `P${i}`,
  character: CHARACTERS[i],
  marker: null,
  kind: "human",
  joined: true,
  online: true,
  ...over,
});
const view = (over: Partial<TableView> = {}): TableView => ({
  id: "g",
  game: "escoba",
  version: 1,
  server_ms: 0,
  started: true,
  seats: [seat(0), seat(1)],
  me: 0,
  step: 0,
  ...over,
});
const ended = (over: Partial<EndView> = {}): EndView => ({
  reason: "forfeit",
  seat: 1,
  winners: [0],
  ...over,
});

describe("canExit", () => {
  it("lets a player forfeit and the host end a game others play, while it runs", () => {
    expect(canExit("forfeit", view(), 0, [0], false)).toBe(true);
    expect(canExit("end", view(), 0, [0], false)).toBe(false);
    expect(canExit("end", view(), 0, [0], true)).toBe(true);
    for (const over of [{ started: false }, { ended: ended() }, { result: {} }, { finished: true }])
      expect(canExit("forfeit", view(over), 0, [0], true)).toBe(false);
    expect(running(null)).toBe(false);
  });

  it("offers one person against bots only the forfeit, and a spectator nothing", () => {
    const solo = view({ seats: [seat(0), seat(1, { kind: "bot" })] });
    expect(canExit("forfeit", solo, 0, [0], true)).toBe(true);
    expect(canExit("end", solo, 0, [0], true)).toBe(false);
    expect(canExit("forfeit", view(), null, [], false)).toBe(false);
  });

  it("offers a device its players share only the end", () => {
    expect(canExit("forfeit", view(), 0, [0, 1], true)).toBe(false);
    expect(canExit("end", view(), 0, [0, 1], true)).toBe(true);
  });
});

describe("the end screen", () => {
  it("says who won from this device's side", () => {
    expect(endOutcome(view({ ended: ended() }), [0])).toBe("win");
    expect(endOutcome(view({ ended: ended() }), [1])).toBe("lose");
    expect(endOutcome(view({ ended: ended() }), [0, 1])).toBeNull();
    expect(endOutcome(view({ ended: ended() }), [])).toBeNull();
    expect(endOutcome(view({ ended: ended({ winners: [] }) }), [0])).toBeNull();
  });

  it("tells the winner who left, and where to go next", () => {
    render(MatchEnded, { view: view({ ended: ended({ reason: "away" }) }), mySeats: [0] });
    expect(screen.getByRole("dialog", { name: "¡Ganaste!" }).textContent).toContain(
      "P1 se fue y no volvió a tiempo.",
    );
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe(
      "/escoba/play",
    );
  });

  it("tells the one who gave up, a spectator, and a table the host ended", () => {
    const text = (v: TableView, mySeats: number[]) => {
      const { unmount } = render(MatchEnded, { view: v, mySeats });
      const out = screen.getByTestId("match-ended").textContent;
      unmount();
      return out;
    };
    expect(text(view({ ended: ended() }), [1])).toContain("Te rendiste.");
    expect(text(view({ ended: ended() }), [])).toContain("Ganan: P0");
    const host = text(view({ ended: ended({ reason: "host", seat: null, winners: [] }) }), [0]);
    expect(host).toContain("La terminó quien creó la partida.");
    expect(host).toContain("Nadie gana");
  });
});

describe("AwayPlayers", () => {
  afterEach(() => vi.useRealTimers());

  it("counts down on the server's clock, and lets the host free the seat", async () => {
    vi.useFakeTimers();
    const now = Date.now();
    expect(secondsLeft(now - 1, now, 0)).toBe(0);
    const onReset = vi.fn();
    const gone = seat(1, { online: false, forfeit_at: now + 40_000 });
    // The server's clock is 10 s ahead of this device's.
    render(AwayPlayers, { seats: [gone], offset: 10_000, isHost: true, onReset });
    expect(screen.getByRole("status").textContent).toMatch(/P1 se fue.*30 s/s);
    await vi.advanceTimersByTimeAsync(5000);
    expect(screen.getByRole("status").textContent).toContain("25 s");
    await fireEvent.click(screen.getByRole("button", { name: "Liberar asiento" }));
    expect(onReset).toHaveBeenCalledWith(1);
  });

  it("shows the other players no button, and nothing with everyone here", () => {
    const props = { offset: 0, isHost: false, onReset: vi.fn() };
    const { unmount } = render(AwayPlayers, { ...props, seats: [seat(1, { online: false })] });
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    render(AwayPlayers, { ...props, seats: [] });
    expect(screen.queryByTestId("away")).toBeNull();
  });
});

describe("ExitDialog", () => {
  it("asks first, and keeps the table's keys out while it does", async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const tableKeys = vi.fn();
    window.addEventListener("keydown", tableKeys);
    render(ExitDialog, { kind: "forfeit", onConfirm, onClose });
    const stay = screen.getByRole("button", { name: "Seguir jugando" });
    expect(document.activeElement).toBe(stay);
    await fireEvent.keyDown(stay, { key: "s" });
    expect(tableKeys).not.toHaveBeenCalled();
    await fireEvent.keyDown(stay, { key: "Escape" });
    await fireEvent.click(stay);
    await fireEvent.click(screen.getByRole("alertdialog"));
    expect(onClose).toHaveBeenCalledTimes(3);
    expect(onConfirm).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole("button", { name: "Rendirse" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    window.removeEventListener("keydown", tableKeys);
  });
});
