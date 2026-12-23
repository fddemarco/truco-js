import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHINCHON_PARTY } from "$lib/chinchon/party";
import TablePartyStrip from "./TablePartyStrip.svelte";

const PANEL = 288;
const STRIP = 120;

/** jsdom lays nothing out: the strip's place and the panel's width are given here. */
async function openAt(left: number): Promise<{ left: number; right: number }> {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(PANEL);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(left, 10, STRIP, 26),
  );
  render(TablePartyStrip, {
    party: {
      intensity: "normal",
      slots: 5,
      revealed: [{ id: "corte_libre", side: null, at: 1 }],
      progress: 1,
      next_at: 2,
      stage: null,
      stage_hands: null,
      permanents: [],
    },
    catalogue: CHINCHON_PARTY,
    sideName: String,
    nextText: String,
  });
  await fireEvent.click(screen.getByRole("button"));
  const nudge = parseFloat(screen.getByTestId("party-panel").style.marginLeft);
  const at = left + STRIP / 2 - PANEL / 2 + nudge;
  return { left: at, right: at + PANEL };
}

afterEach(() => vi.restoreAllMocks());

describe("Modo Fiesta's list at a card game's table", () => {
  it("hangs centred under the strip when there is room", async () => {
    expect((await openAt(400)).left).toBe(400 + STRIP / 2 - PANEL / 2);
  });

  it("stays inside the window at the right end", async () => {
    expect((await openAt(window.innerWidth - STRIP - 10)).right).toBeLessThan(window.innerWidth);
  });

  it("stays inside the window at the left end", async () => {
    expect((await openAt(4)).left).toBeGreaterThan(0);
  });
});
