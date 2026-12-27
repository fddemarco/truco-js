import { fireEvent, render, screen, within } from "@testing-library/svelte";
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

describe("the panel in interactive mode", () => {
  const usual = [a("truco"), a("me_voy_al_mazo"), a("nos_vamos_al_mazo"), a("mostrar"), a("tapar")];
  const interactive = { more: true, partners: true };

  it("tucks the rarer moves in Más, each with what it does", async () => {
    const onAct = vi.fn();
    render(ActionPanel, { actions: usual, onAct, ...interactive });
    const menu = screen.getByTestId("more-menu");
    expect(menu.dataset.off).toBe("true");
    expect(within(screen.getByTestId("slot-extras")).getAllByRole("button")).toHaveLength(1);
    await fireEvent.click(screen.getByTestId("more"));
    expect(menu.dataset.off).toBeUndefined();
    const tapar = within(menu).getByRole("menuitem", { name: /^Tapar/ });
    expect(tapar.textContent).toContain("Dejás la mano");
    await fireEvent.click(tapar);
    expect(onAct).toHaveBeenCalledExactlyOnceWith(a("tapar"));
    expect(menu.dataset.off).toBe("true"); // it closes behind the move
  });

  it("closes Más with Escape, a touch elsewhere, or nothing left in it", async () => {
    const { rerender } = render(ActionPanel, { actions: usual, onAct: vi.fn(), ...interactive });
    const menu = screen.getByTestId("more-menu");
    const more = screen.getByTestId<HTMLButtonElement>("more");
    await fireEvent.click(more);
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(menu.dataset.off).toBe("true");
    await fireEvent.click(more);
    await fireEvent.pointerDown(document.body);
    expect(menu.dataset.off).toBe("true");
    await fireEvent.click(more);
    await rerender({ actions: [] });
    expect(menu.dataset.off).toBe("true");
    expect(more.disabled).toBe(true);
  });

  it("shows what answers something only while it can, and why", async () => {
    const onAct = vi.fn();
    const { rerender } = render(ActionPanel, { actions: usual, onAct, ...interactive });
    expect(screen.queryByRole("button", { name: "Objetar" })).toBeNull();
    await rerender({ actions: [...usual, a("objetar"), a("reclamar")] });
    const objetar = screen.getByRole("button", { name: "Objetar" });
    expect(objetar.textContent).toContain("No correspondía");
    await fireEvent.click(objetar);
    expect(onAct).toHaveBeenCalledWith(a("objetar"));
    expect(screen.getByRole("button", { name: "Reclamar" })).toBeTruthy();
  });

  it("draws the slots as outlines while the viewer waits, still able to sing", async () => {
    const onAct = vi.fn();
    const props = { actions: usual, onAct, ...interactive };
    const { rerender } = render(ActionPanel, { ...props, waiting: true });
    const truco = screen.getByTestId("slot-raise");
    expect(truco.className).toContain("ring-amber-400");
    expect(truco.className).not.toContain("from-amber");
    await fireEvent.click(truco);
    expect(onAct).toHaveBeenCalledWith(a("truco"));
    await rerender({ waiting: false });
    expect(truco.className).toContain("from-amber");
  });

  it("keeps the strict mode's row as it was, with no menu", () => {
    render(ActionPanel, { actions: [a("no_quiero"), a("me_voy_al_mazo")], onAct: vi.fn() });
    expect(screen.queryByTestId("more")).toBeNull();
    expect(screen.getByRole("button", { name: "Me voy al mazo" })).toBeTruthy();
  });
});
