import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Hand from "./Hand.svelte";

const cards = [
  { number: 1, suit: "sword" },
  { number: 4, suit: "coin" },
  { number: 7, suit: "cup" },
];

describe("Hand", () => {
  it("keeps its height with no cards left, so the table doesn't grow at the end of a hand", () => {
    const { unmount } = render(Hand, { cards: 3, width: 40 });
    const full = screen.getByTestId("hand").style.height;
    unmount();
    render(Hand, { cards: 0, width: 40 });
    expect(screen.queryByTestId("hand")).toBeNull();
    expect(screen.getByTestId("empty-hand").style.height).toBe(full);
  });

  it("keeps a player's hand closed on hover: only played cards spread out", async () => {
    render(Hand, { cards: 3, width: 40 });
    const hand = screen.getByTestId("hand");
    const closed = parseFloat(hand.style.width);
    await fireEvent.mouseEnter(hand);
    expect(hand.dataset.open).toBe("false");
    expect(parseFloat(hand.style.width)).toBe(closed);
  });
});
