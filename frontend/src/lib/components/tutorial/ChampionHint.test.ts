import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import type { GameAction } from "$lib/api/client";
import ChampionHint from "./ChampionHint.svelte";

const name = { es: "Campeón", en: "Champion" };
const card: GameAction = {
  kind: "jugar",
  card: { number: 1, suit: "espada" },
  number: null,
  sena: null,
  power: null,
  target: null,
  suit: null,
};
const truco: GameAction = {
  kind: "truco",
  card: null,
  number: null,
  sena: null,
  power: null,
  target: null,
  suit: null,
};

describe("ChampionHint", () => {
  it("shows the card the champion would play, and plays it on request", async () => {
    const onAct = vi.fn();
    render(ChampionHint, { action: card, name, marker: "corona", elo: 1600, onAct });
    const hint = screen.getByTestId("champion-hint");
    expect(hint.textContent).toMatch(/1 de espada/i);
    expect(screen.getByRole("img", { name: /1 de espada/i })).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: /hacerlo|do it/i }));
    expect(onAct).toHaveBeenCalledWith(card);
  });

  it("names a canto, folds down to the champion's badge and opens again", async () => {
    render(ChampionHint, { action: truco, name, marker: "corona", elo: 1600 });
    expect(screen.getByTestId("champion-hint").textContent).toMatch(/truco/i);
    await fireEvent.click(screen.getByRole("button", { name: /ocultar|hide/i }));
    expect(screen.queryByText(/truco/i)).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: /mostrar|show/i }));
    expect(screen.getByTestId("champion-hint").textContent).toMatch(/truco/i);
  });

  it("is not there without a move to suggest", () => {
    render(ChampionHint, { action: null, name, marker: "corona", elo: 1600 });
    expect(screen.queryByTestId("champion-hint")).toBeNull();
  });
});
