import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import type { GameView, PlayerSummary } from "$lib/api/client";
import GameOver from "./GameOver.svelte";

function summary(seat: number, changes: Partial<PlayerSummary> = {}): PlayerSummary {
  const cards = [
    { number: 3, suit: "oro" },
    { number: 7, suit: "copa" },
    { number: 6, suit: "copa" },
  ];
  return {
    seat,
    strength: 18,
    best_hand: { value: 17, mano: 2, cards },
    best_tanto: { value: 33, mano: 2, cards },
    rondas: 4,
    envidos: 1,
    truco_cantos: 2,
    envido_cantos: 3,
    bluffs: 0,
    quieros: 5,
    no_quieros: 1,
    mazos: 2,
    ...changes,
  } as PlayerSummary;
}

const view = {
  id: "abc",
  game: "truco",
  team_names: ["Los Pumas", "Los Teros"],
  score: [30, 22],
  me: 0,
  seats: [0, 1, 2, 3].map((seat) => ({ seat, team: seat % 2 })),
  player_stats: [
    summary(0, { strength: 20, bluffs: 3 }),
    summary(1),
    summary(2),
    summary(3, { rondas: 9 }),
  ],
  result: { kind: "deportivo", winner: 0 },
  stats: [
    { key: "manos", seat: null, value: 12, mano: null, cards: [] },
    {
      key: "strongest_hand",
      seat: 3,
      value: 37,
      mano: 4,
      cards: [
        { number: 1, suit: "espada" },
        { number: 1, suit: "basto" },
        { number: 7, suit: "espada" },
      ],
    },
    { key: "liar", seat: 0, value: 3, mano: null, cards: [] },
    { key: "something_new", seat: 1, value: 1, mano: null, cards: [] },
  ],
} as unknown as GameView;

function setup(myTeam: number | null, changes: Partial<GameView> = {}) {
  render(GameOver, {
    view: { ...view, ...changes },
    myTeam,
    nameOf: (s: number) => (s === 0 ? "Vos" : `P${s}`),
  });
}

describe("GameOver", () => {
  it("celebrates a win, with the final score and the facts as medallions", () => {
    setup(0);
    expect(screen.getByTestId("game-over").dataset.outcome).toBe("win");
    expect(screen.getByRole("heading", { name: "¡Ganamos!" })).toBeTruthy();
    expect(screen.getByTestId("final-score").textContent).toMatch(/Los Pumas 30.*22 Los Teros/s);
    expect(screen.getByTestId("manos").textContent).toContain("12 manos");
    // a short title, who and the number or the cards; an unknown fact is left out
    const facts = within(screen.getByTestId("facts")).getAllByRole("listitem");
    expect(facts).toHaveLength(2);
    const liar = screen.getByTestId("fact-liar");
    expect(liar.textContent).toContain("Mentiroso");
    expect(liar.textContent).toContain("Vos");
    expect(liar.textContent).toContain("3");
    const hand = screen.getByTestId("fact-strongest_hand");
    expect(hand.querySelectorAll("img[alt='1 de espadas']")).toHaveLength(1);
  });

  it("keeps each fact's sentence as its tooltip", () => {
    setup(0);
    const liar = screen.getByTestId("fact-liar");
    const tip = document.getElementById(liar.getAttribute("aria-describedby")!);
    expect(tip?.getAttribute("role")).toBe("tooltip");
    expect(tip?.textContent).toBe("El más mentiroso: Vos (faroles: 3).");
    expect(screen.getByTestId("fact-strongest_hand").textContent).toContain(
      "P3 en la mano 4, con 1 de espadas, 1 de bastos, 7 de espadas",
    );
  });

  it("mourns a loss", () => {
    setup(1);
    expect(screen.getByTestId("game-over").dataset.outcome).toBe("lose");
    expect(screen.getByRole("heading", { name: "Perdimos" })).toBeTruthy();
  });

  it("names the winner for a spectator", () => {
    setup(null);
    expect(screen.getByTestId("game-over").dataset.outcome).toBe("neutral");
    expect(screen.getByRole("heading", { name: "Ganó Los Pumas" })).toBeTruthy();
  });

  it("offers a new game or home, and no way back to the table", () => {
    setup(0);
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe("/truco");
    expect(screen.getByRole("link", { name: "Inicio" }).getAttribute("href")).toBe("/truco");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("opens on the general summary, with a tab for every player, own team first", () => {
    setup(0);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((el) => el.textContent?.trim())).toEqual(["General", "Vos", "P2", "P1", "P3"]);
    expect(tabs.map((el) => el.getAttribute("aria-selected"))).toEqual([
      "true",
      "false",
      "false",
      "false",
      "false",
    ]);
    // the other summaries are in the page, switched off, so the panel keeps its size
    const panels = document.querySelectorAll("[role=tabpanel]");
    expect(panels).toHaveLength(5);
    expect([...panels].filter((p) => !p.hasAttribute("data-off"))).toHaveLength(1);
    expect(screen.getByRole("tabpanel", { name: "General" })).toBeTruthy();
  });

  it("shows any player's own numbers, a rival's too, with the facts they lead", async () => {
    setup(0);
    await fireEvent.click(screen.getByRole("tab", { name: "P3" }));
    const panel = screen.getByRole("tabpanel", { name: "P3" });
    expect(panel.textContent).toContain("Los Teros");
    expect(within(panel).getByTestId("player-3-rondas").textContent).toContain("9");
    const luck = within(panel).getByTestId("player-3-luckiest");
    expect(luck.textContent).toContain("18");
    expect(luck.textContent).toContain("mesa: 18.5"); // (20 + 18 × 3) / 4
    expect(within(panel).getByTestId("player-3-loudest").textContent).toContain(
      "2 truco · 3 envido",
    );
    expect(within(panel).getByTestId("player-3-prudent").textContent).toContain(
      "1 no quiero · 2 mazo",
    );
    expect(within(panel).getAllByTestId("award")).toHaveLength(1);
    expect(within(panel).getByTestId("award").textContent).toContain("Mejor mano");
  });

  it("gives a spectator every tab", () => {
    setup(null, { me: null });
    expect(screen.getAllByRole("tab").map((el) => el.textContent?.trim())).toEqual([
      "General",
      "Vos",
      "P2",
      "P1",
      "P3",
    ]);
  });

  it("moves between tabs with the arrows, round the ends", async () => {
    setup(0);
    const general = screen.getByRole("tab", { name: "General" });
    await fireEvent.keyDown(general, { key: "ArrowLeft" });
    const last = screen.getByRole("tab", { name: "P3" });
    expect(last.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(last);
    await fireEvent.keyDown(last, { key: "ArrowRight" });
    expect(general.getAttribute("aria-selected")).toBe("true");
  });

  it("has no tabs without the players' summaries", () => {
    setup(0, { player_stats: [] });
    expect(screen.queryByRole("tab")).toBeNull();
    expect(screen.getByTestId("facts")).toBeTruthy();
  });

  it("sets up another local game after one", () => {
    setup(0, { id: "local.abc" });
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe(
      "/truco/local",
    );
  });
});
