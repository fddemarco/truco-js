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

  it("answers a contraflor in the flor's own words", () => {
    const actions = [a("quiero"), a("no_quiero"), a("contraflor_al_resto")];
    render(ActionPanel, { actions, onAct: vi.fn(), florPending: true });
    expect(screen.getByTestId("slot-call").textContent).toContain("Con flor quiero");
    expect(screen.getByTestId("slot-fold").textContent).toContain("Con flor me achico");
    expect(screen.getByRole("button", { name: "Contraflor al resto" })).toBeTruthy();
  });

  it("is the envido's row the rest of the time", () => {
    render(ActionPanel, { actions: [a("envido")], onAct: vi.fn() });
    expect(screen.getByRole("button", { name: "Envido" })).toBeTruthy();
    expect(screen.queryByText("Contraflor")).toBeNull();
  });
});
