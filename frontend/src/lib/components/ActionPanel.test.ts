import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import type { ActionKind, GameAction } from "$lib/api/client";
import { actionForKey, PRESET_BINDINGS } from "$lib/keys";
import ActionPanel from "./ActionPanel.svelte";

const a = (kind: ActionKind): GameAction => ({
  kind,
  card: null,
  number: null,
  sena: null,
  power: null,
  target: null,
  suit: null,
});

describe("the panel at a table with flor", () => {
  it("offers the flor in the envido's place, with its key", async () => {
    const onAct = vi.fn();
    render(ActionPanel, { actions: [a("flor")], onAct });
    expect(screen.getByTestId("slot-envido-1").textContent).toContain("Contraflor"); // greyed
    await fireEvent.click(screen.getByRole("button", { name: "Flor" }));
    expect(onAct).toHaveBeenCalledWith(a("flor"));
    expect(actionForKey("KeyT", [a("flor")], [], PRESET_BINDINGS.qwerty)).toEqual(a("flor"));
  });

  it("answers a contraflor with the same Quiero and No quiero", () => {
    const actions = [a("quiero"), a("no_quiero"), a("contraflor_al_resto")];
    render(ActionPanel, { actions, onAct: vi.fn(), florPending: true });
    expect(screen.getByTestId("slot-call").textContent).toMatch(/^Quiero/);
    expect(screen.getByTestId("slot-fold").textContent).toMatch(/^No quiero/);
    expect(screen.getByRole("button", { name: "Contraflor al resto" })).toBeTruthy();
  });

  it("is the envido's row the rest of the time", () => {
    render(ActionPanel, { actions: [a("envido")], onAct: vi.fn() });
    expect(screen.getByRole("button", { name: "Envido" })).toBeTruthy();
    expect(screen.queryByText("Contraflor")).toBeNull();
  });
});

describe("the arrow of the interactive mode", () => {
  const usual = [a("truco"), a("me_voy_al_mazo"), a("nos_vamos_al_mazo"), a("mostrar"), a("tapar")];

  it("shows and hides the rarer moves, like the other buttons", async () => {
    render(ActionPanel, { actions: usual, onAct: vi.fn(), expands: true });
    const more = screen.getByTestId("more");
    expect(screen.queryByRole("button", { name: "Tapar" })).toBeNull();
    await fireEvent.click(more);
    expect(more.getAttribute("aria-expanded")).toBe("true");
    const tapar = screen.getByRole("button", { name: "Tapar" });
    const size = /h-1\d/.exec(screen.getByTestId("slot-raise").className)![0];
    expect(tapar.className).toContain(size);
    // A layer of its own over the cards: it takes no room in the panel.
    expect(screen.getByTestId("more-moves").className).toContain("absolute");
    expect(screen.getByTestId("more-moves").contains(tapar)).toBe(true);
    await fireEvent.click(more);
    expect(screen.queryByRole("button", { name: "Tapar" })).toBeNull();
  });

  it("closes after a move, a touch outside, Escape, and when nothing is left in it", async () => {
    const onAct = vi.fn();
    const { rerender } = render(ActionPanel, { actions: usual, onAct, expands: true });
    const more = screen.getByTestId<HTMLButtonElement>("more");
    await fireEvent.click(more);
    await fireEvent.click(screen.getByRole("button", { name: "Tapar" }));
    expect(onAct).toHaveBeenCalledExactlyOnceWith(a("tapar"));
    expect(more.getAttribute("aria-expanded")).toBe("false");
    await fireEvent.click(more);
    await fireEvent.click(screen.getByTestId("more-backdrop"));
    expect(more.getAttribute("aria-expanded")).toBe("false");
    await fireEvent.click(more);
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(more.getAttribute("aria-expanded")).toBe("false");
    await fireEvent.click(more);
    await rerender({ actions: [] });
    expect(more.getAttribute("aria-expanded")).toBe("false");
    expect(more.disabled).toBe(true);
  });

  it("keeps Reclamar and Objetar in sight, and strict mode without an arrow", async () => {
    const actions = [...usual, a("objetar"), a("reclamar")];
    const { rerender } = render(ActionPanel, { actions, onAct: vi.fn(), expands: true });
    expect(screen.getByRole("button", { name: "Objetar" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reclamar" })).toBeTruthy();
    await rerender({ actions: [a("no_quiero"), a("me_voy_al_mazo")], expands: false });
    expect(screen.queryByTestId("more")).toBeNull();
    expect(screen.getByRole("button", { name: "Me voy al mazo" })).toBeTruthy();
  });
});

describe("the raise slot", () => {
  it("names the raise without its quiero, which doesn't fit in the button", async () => {
    const onAct = vi.fn();
    const { rerender } = render(ActionPanel, { actions: [a("retruco")], onAct });
    await fireEvent.click(screen.getByRole("button", { name: "Retruco" }));
    expect(onAct).toHaveBeenCalledWith(a("retruco"));
    await rerender({ actions: [], trucoLevel: 2 }); // greyed out, the same words
    expect(screen.getByTestId("slot-raise").textContent?.trim()).toBe("Vale cuatro");
  });
});
