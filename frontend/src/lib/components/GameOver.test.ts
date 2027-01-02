import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView, PlayerSummary } from "$lib/api/client";
import GameOver from "./GameOver.svelte";

function summary(seat: number, changes: Partial<PlayerSummary> = {}): PlayerSummary {
  const cards = [
    { number: 3, suit: "coin" },
    { number: 7, suit: "cup" },
    { number: 6, suit: "cup" },
  ];
  return {
    seat,
    strength: 18,
    best_hand: { value: 17, hand_no: 2, cards },
    best_tally: { value: 33, hand_no: 2, cards },
    rounds: 4,
    envidos: 1,
    truco_calls: 2,
    envido_calls: 3,
    bluffs: 0,
    quieros: 5,
    no_quieros: 1,
    decks: 2,
    points: 7,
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
    summary(3, { rounds: 9 }),
  ],
  result: { kind: "on_points", winner: 0 },
  stats: [
    {
      key: "strongest_hand",
      seat: 3,
      value: 37,
      hand_no: 4,
      cards: [
        { number: 1, suit: "sword" },
        { number: 1, suit: "club" },
        { number: 7, suit: "sword" },
      ],
    },
    {
      key: "best_tally",
      seat: 1,
      value: 33,
      hand_no: 2,
      cards: [
        { number: 3, suit: "coin" },
        { number: 7, suit: "cup" },
        { number: 6, suit: "cup" },
      ],
    },
    { key: "liar", seat: 0, value: 3, hand_no: null, cards: [] },
    { key: "something_new", seat: 1, value: 1, hand_no: null, cards: [] },
  ],
} as unknown as GameView;

function setup(myTeam: number | null, changes: Partial<GameView> = {}) {
  render(GameOver, {
    view: { ...view, ...changes },
    myTeam,
    nameOf: (s: number) => `P${s}`,
  });
}

// SvelteKit's shallow routing, with a history of its own.
const nav = vi.hoisted(() => ({
  page: { state: {} as App.PageState },
  past: [] as App.PageState[],
}));
vi.mock("$app/state", async () => {
  const { shallowPage } = await import("./shallowPage.fixture.svelte");
  nav.page = shallowPage;
  return { page: shallowPage };
});
vi.mock("$app/navigation", () => ({
  pushState: (_: string, state: App.PageState) => {
    nav.past.push(nav.page.state);
    nav.page.state = state;
  },
}));

async function goBack(by = -1) {
  history.go(by);
  await tick();
  await tick();
}

beforeEach(() => {
  nav.page.state = {};
  nav.past.length = 0;
  vi.spyOn(history, "go").mockImplementation((by = 0) => {
    for (let i = by; i < 0; i++) nav.page.state = nav.past.pop()!;
  });
});
afterEach(() => vi.restoreAllMocks());

describe("GameOver", () => {
  it("celebrates a win, with the final score and the facts as medallions", () => {
    setup(0);
    expect(screen.getByTestId("game-over").dataset.outcome).toBe("win");
    expect(screen.getByRole("heading", { name: "¡Ganamos!" })).toBeTruthy();
    expect(screen.getByTestId("final-score").textContent).toMatch(/Los Pumas 30.*22 Los Teros/s);
    // a short title, who and the number or the cards; an unknown fact is left out
    const facts = within(screen.getByTestId("facts")).getAllByRole("listitem");
    expect(facts).toHaveLength(3);
    const liar = screen.getByTestId("fact-liar");
    expect(liar.textContent).toContain("Mentiroso");
    expect(within(liar).getByRole("img", { name: "P0" })).toBeTruthy(); // the face, no name
    expect(liar.textContent).toContain("3");
    const hand = screen.getByTestId("fact-strongest_hand");
    expect(hand.querySelectorAll("img[alt='1 de espadas']")).toHaveLength(1);
  });

  it("shows the cards of the best hand and those that make the best tally, in every summary", () => {
    setup(0);
    const cards = (id: string) =>
      [...screen.getByTestId(id).querySelectorAll("img[alt*=' de ']")].map((el) =>
        el.getAttribute("alt"),
      );
    expect(cards("fact-strongest_hand")).toEqual(["1 de espadas", "1 de bastos", "7 de espadas"]);
    expect(cards("fact-best_tally")).toEqual(["7 de copas", "6 de copas"]);
    // without a number: it is only in the tooltip's sentence
    const number = (id: string) => screen.getByTestId(id).querySelector(".font-mono");
    expect(number("fact-liar")?.textContent).toBe("3");
    for (const id of ["fact-strongest_hand", "fact-best_tally", "player-3-best_tally"])
      expect(number(id)).toBeNull();
    expect(cards("player-3-strongest_hand")).toHaveLength(3);
    expect(cards("team-1-best_tally")).toHaveLength(2);
    expect(cards("player-3-best_tally")).toEqual(["7 de copas", "6 de copas"]);
  });

  it("keeps each fact's sentence as its tooltip", () => {
    setup(0);
    const liar = screen.getByTestId("fact-liar");
    const tip = document.getElementById(liar.getAttribute("aria-describedby")!);
    expect(tip?.getAttribute("role")).toBe("tooltip");
    expect(tip?.textContent).toBe("El más mentiroso: P0 (faroles: 3).");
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

  it("opens on the general summary, with a tab for each team, the viewer's first", () => {
    setup(1, { me: 1 });
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((el) => el.textContent?.trim())).toEqual(["General", "Los Teros", "Los Pumas"]);
    expect(tabs.map((el) => el.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
    // the others are in the page, switched off, so the panel keeps its size
    const panels = document.querySelectorAll("[role=tabpanel]");
    expect(panels).toHaveLength(3);
    expect(document.querySelectorAll("[data-summary]")).toHaveLength(7);
    expect([...panels].filter((p) => !p.hasAttribute("data-off"))).toHaveLength(1);
    expect(screen.getByRole("tabpanel", { name: "General" })).toBeTruthy();
  });

  /** The summary in sight: neither it nor what it is in is switched off. */
  const shown = () =>
    [...document.querySelectorAll<HTMLElement>("[data-summary]")]
      .filter((el) => !el.closest("[data-off]"))
      .map((el) => el.dataset.summary)
      .join();
  const card = (name: string) => screen.getByRole("button", { name });

  it("shows a team's numbers and a row of its players, each with theirs", async () => {
    setup(0);
    await fireEvent.click(screen.getByRole("tab", { name: "Los Teros" }));
    expect(shown()).toBe("team-1");
    expect(screen.getByTestId("team-1-rounds").textContent).toContain("13"); // 4 + 9
    expect(screen.getByTestId("team-1-mvp").textContent).toContain("14");
    await fireEvent.click(card("P3"));
    expect(shown()).toBe("player-3");
    expect(screen.getByTestId("player-3-rounds").textContent).toContain("9");
    expect(screen.getByTestId("player-3-loudest").querySelector(".font-mono")?.textContent).toBe(
      "5",
    );
    // the tab stays on the team
    expect(screen.getByRole("tab", { selected: true }).textContent).toContain("Los Teros");
  });

  it("climbs one level at a time when going back", async () => {
    setup(0);
    await fireEvent.click(screen.getByRole("tab", { name: "Los Pumas" }));
    await fireEvent.click(card("P2"));
    expect(shown()).toBe("player-2");
    await goBack();
    expect(shown()).toBe("team-0");
    await goBack();
    expect(shown()).toBe("general");
  });

  it("goes back to the team with the same player or its tab, and to the general one with its tab", async () => {
    setup(0);
    await fireEvent.click(screen.getByRole("tab", { name: "Los Pumas" }));
    await fireEvent.click(card("P2"));
    await fireEvent.click(card("P2"));
    expect(shown()).toBe("team-0");
    await fireEvent.click(card("P0"));
    await fireEvent.click(card("P2")); // from one to the other, on the same level
    await fireEvent.click(screen.getByRole("tab", { name: "Los Pumas" }));
    expect(shown()).toBe("team-0");
    await fireEvent.click(card("P0"));
    await fireEvent.click(screen.getByRole("tab", { name: "General" }));
    expect(shown()).toBe("general");
    expect(nav.page.state.summaryDepth).toBeUndefined(); // nothing left to go back through
  });

  it("tells luck against the table, with its sign and its symbol", () => {
    setup(0, {
      stats: [{ key: "luckiest", seat: 0, value: 20, hand_no: null, cards: [] }],
    } as Partial<GameView>);
    expect(screen.getByTestId("fact-luckiest").textContent).toContain("+1.5"); // 18.5 the table's
    const lucky = screen.getByTestId("player-0-luckiest");
    expect(lucky.textContent).toContain("Suertudo");
    expect(lucky.textContent).toContain("+1.5");
    const unlucky = screen.getByTestId("player-1-unluckiest");
    expect(unlucky.textContent).toContain("Mala racha");
    expect(unlucky.textContent).toContain("−0.5");
  });

  it("calls nobody lucky when the cards were about the same for all", () => {
    const strengths = [18.6, 18.3, 18.5, 18.6];
    setup(0, {
      player_stats: view.player_stats.map((p, i) => ({ ...p, strength: strengths[i] })),
      stats: [
        { key: "luckiest", seat: 0, value: 18.6, hand_no: null, cards: [] },
        { key: "unluckiest", seat: 1, value: 18.3, hand_no: null, cards: [] },
      ],
    } as Partial<GameView>);
    expect(screen.queryByTestId("fact-luckiest")).toBeNull();
    expect(screen.queryByTestId("fact-unluckiest")).toBeNull();
    expect(screen.getByTestId("player-0-even_luck").textContent).toContain("Ni fu ni fa");
  });

  it("shows the only player of a team straight away in a 1 v 1", async () => {
    setup(0, {
      seats: view.seats.slice(0, 2),
      player_stats: view.player_stats.slice(0, 2),
      stats: [],
    });
    await fireEvent.click(screen.getByRole("tab", { name: "Los Pumas" }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(shown()).toBe("team-0");
    expect(within(screen.getByRole("tabpanel")).getByText("P0")).toBeTruthy();
  });

  it("moves between tabs with the arrows, round the ends", async () => {
    setup(0);
    const general = screen.getByRole("tab", { name: "General" });
    await fireEvent.keyDown(general, { key: "ArrowLeft" });
    const last = screen.getByRole("tab", { name: "Los Teros" });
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
