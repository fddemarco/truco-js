import { render, screen, within } from "@testing-library/svelte";
import { afterEach, expect, it } from "vitest";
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
