import { render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import ChampionWhisper, { WHISPER_MS } from "./ChampionWhisper.svelte";

const name = { es: "Campeón", en: "Champion" };
const line = { es: "Pss... esto da para más.", en: "Psst... this is worth more." };
const other = { es: "Mmm... 29 de envido es bastante.", en: "Hmm... 29 of envido is plenty." };

describe("ChampionWhisper", () => {
  afterEach(() => vi.useRealTimers());

  it("whispers its line with no buttons, then is gone after a moment", async () => {
    vi.useFakeTimers();
    render(ChampionWhisper, { line, name, marker: "corona" });
    expect(screen.getByTestId("champion-whisper").textContent).toMatch(/da para más|worth more/);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(WHISPER_MS + 1000);
    expect(screen.queryByTestId("champion-whisper")).toBeNull();
  });

  it("whispers again with the next line", async () => {
    vi.useFakeTimers();
    const view = render(ChampionWhisper, { line, name, marker: "corona" });
    await vi.advanceTimersByTimeAsync(WHISPER_MS + 1000);
    await view.rerender({ line: other, name, marker: "corona" });
    expect(screen.getByTestId("champion-whisper").textContent).toMatch(/29/);
  });

  it("is not there without a line", () => {
    render(ChampionWhisper, { line: null, name, marker: "corona" });
    expect(screen.queryByTestId("champion-whisper")).toBeNull();
  });
});
