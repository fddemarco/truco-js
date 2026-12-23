import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import { CHINCHON_PARTY } from "$lib/chinchon/party";
import PartyReveal from "./PartyReveal.svelte";

const sideName = (s: number) => ["Ana", "Beto"][s];

describe("the Modo Fiesta reveal", () => {
  it("shows a modifier that turns up while the table is open, not the old ones", async () => {
    const old = [{ id: "corte_libre", side: null }];
    const { rerender } = render(PartyReveal, {
      props: { revealed: old, sideName, catalogue: CHINCHON_PARTY },
    });
    expect(screen.queryByTestId("party-reveal")).toBeNull();
    await rerender({
      revealed: [...old, { id: "borron", side: 1 }],
      sideName,
      catalogue: CHINCHON_PARTY,
      note: "Dura 3 manos",
    });
    const shown = screen.getByTestId("party-reveal");
    expect(shown.textContent).toContain("Borrón");
    expect(shown.textContent).toContain("Beto");
    expect(shown.textContent).toContain("un jugador");
    expect(shown.textContent).toContain("Dura 3 manos");
  });
});
