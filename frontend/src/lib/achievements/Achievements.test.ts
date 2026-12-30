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
  setCounts({ "truco.ganador": 12, "truco.mano_a_mano": 2, "truco.paliza": 1 });
  render(Achievements, { game: "truco" });
  tile("ganador").getByText("Piedra");
  tile("mano_a_mano").getByText("Plata");
  tile("paliza").getByText("Lograda");
  expect(tile("mudo").queryByText("Lograda")).toBeNull();
  expect(screen.queryByText("Partidos ganados")).toBeNull();

  await fireEvent.click(tile("ganador").getByRole("button", { name: /Ganador/ }));
  expect(openSheet).toHaveBeenCalledWith("ganador");
  shallowPage.state = { sheet: "ganador" };
  await tick();
  expect(sheet()).toContain("Partidos ganados");
  expect(sheet()).toContain("12 de 25 para Bronce");
  shallowPage.state = { sheet: "mano_a_mano" };
  await tick();
  expect(sheet()).toContain("Sigue: Campeón nacional");
});

it("pays what an achievement has won when it is collected", async () => {
  const switches = flags as Flags;
  const before = switches.shop;
  try {
    switches.shop = true;
    emptyPurse();
    setCounts({ "truco.ganador": 1 });
    render(Achievements, { game: "truco" });
    const had = purse.fosforos;
    await fireEvent.click(tile("ganador").getByRole("button", { name: /^Cobrar/ }));
    expect(purse.fosforos).toBe(had + 20);
    expect(tile("ganador").queryByRole("button", { name: /^Cobrar/ })).toBeNull();
  } finally {
    switches.shop = before;
    emptyPurse();
  }
});

it("shows the one of a feature only where the feature is on", () => {
  const switches = flags as Flags;
  const before = switches.party;
  try {
    for (const on of [false, true]) {
      switches.party = on;
      const { unmount } = render(Achievements, { game: "truco" });
      expect(!!screen.queryByTestId("achievement-fiestero")).toBe(on);
      unmount();
    }
  } finally {
    switches.party = before;
  }
});
