import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import ChampionWhisper from "./ChampionWhisper.svelte";

const name = { es: "Campeón", en: "Champion" };
const line = { es: "Pss... esto da para más.", en: "Psst... this is worth more." };

describe("ChampionWhisper", () => {
  it("whispers its line with no buttons to play, and its badge hushes it", async () => {
    render(ChampionWhisper, { line, name, marker: "corona" });
    const box = screen.getByTestId("champion-whisper");
    expect(box.textContent).toMatch(/esto da para más|worth more/);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    await fireEvent.click(screen.getByRole("button"));
    expect(box.textContent).not.toMatch(/esto da para más|worth more/);
    await fireEvent.click(screen.getByRole("button"));
    expect(box.textContent).toMatch(/esto da para más|worth more/);
  });

  it("is not there without a line", () => {
    render(ChampionWhisper, { line: null, name, marker: "corona" });
    expect(screen.queryByTestId("champion-whisper")).toBeNull();
  });
});
