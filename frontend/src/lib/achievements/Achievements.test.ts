import { render, screen, within } from "@testing-library/svelte";
import { afterEach, expect, it } from "vitest";
import { flags, type Flags } from "$lib/flags";
import Achievements from "./Achievements.svelte";
import { setCounts } from "./book.svelte";

afterEach(() => setCounts({}));
const tile = (id: string) => within(screen.getByTestId(`achievement-${id}`));

it("says the level of each achievement and how far the next is", () => {
  setCounts({ "truco.ganador": 12, "truco.mano_a_mano": 2, "truco.paliza": 1 });
  render(Achievements, { game: "truco" });
  tile("ganador").getByText("Piedra");
  tile("ganador").getByText("12 de 25 para Bronce");
  tile("mano_a_mano").getByText("Plata");
  tile("mano_a_mano").getByText("Sigue: Campeón nacional");
  tile("paliza").getByText("Lograda");
  expect(tile("mudo").queryByText("Lograda")).toBeNull();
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
