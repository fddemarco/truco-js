import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import { shallowPage } from "$lib/components/shallowPage.fixture.svelte";
import { openSheet } from "$lib/setup/sheets";
import { flags, type Flags } from "$lib/flags";
import Achievements from "./Achievements.svelte";
import { emptyPurse, purse } from "$lib/shop/purse.svelte";
import { setCounts } from "./book.svelte";

vi.mock("$app/state", () => ({ page: shallowPage }));
vi.mock("$lib/setup/sheets", () => ({ openSheet: vi.fn(), closeSheets: vi.fn() }));

afterEach(() => {
  setCounts({});
  shallowPage.state = {};
});
const tile = (id: string) => within(screen.getByTestId(`achievement-${id}`));

const sheet = () => screen.getByTestId("achievement-sheet").textContent;

it("says the name and the level of each achievement, and the rest on a tap", async () => {
  setCounts({ "truco.winner": 12, "truco.heads_up": 2, "truco.thrashing": 1 });
  render(Achievements, { game: "truco" });
  tile("winner").getByText("Piedra");
  tile("heads_up").getByText("Plata");
  tile("thrashing").getByText("Lograda");
  expect(tile("silent").queryByText("Lograda")).toBeNull();
  expect(screen.queryByText("Partidos ganados")).toBeNull();

  await fireEvent.click(tile("winner").getByRole("button", { name: /Ganador/ }));
  expect(openSheet).toHaveBeenCalledWith("winner");
  shallowPage.state = { sheet: "winner" };
  await tick();
  expect(sheet()).toContain("Partidos ganados");
  expect(sheet()).toContain("12 de 25 para Bronce");
  shallowPage.state = { sheet: "heads_up" };
  await tick();
  expect(sheet()).toContain("Sigue: Campeón nacional");
});

it("pays what an achievement has won when it is collected", async () => {
  const switches = flags as Flags;
  const before = switches.shop;
  try {
    switches.shop = true;
    emptyPurse();
    setCounts({ "truco.winner": 1 });
    render(Achievements, { game: "truco" });
    const had = purse.matchsticks;
    await fireEvent.click(tile("winner").getByRole("button", { name: /^Cobrar/ }));
    expect(purse.matchsticks).toBe(had + 20);
    expect(tile("winner").queryByRole("button", { name: /^Cobrar/ })).toBeNull();
  } finally {
    switches.shop = before;
    emptyPurse();
  }
});
