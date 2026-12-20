import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import type { CardModel } from "$lib/api/client";
import SwipeHand from "./SwipeHand.svelte";

const cards: CardModel[] = [
  { number: 1, suit: "espada" },
  { number: 4, suit: "oro" },
  { number: 7, suit: "copa" },
];

function setup(playable = (c: CardModel) => c.number !== 4) {
  const onPlay = vi.fn();
  render(SwipeHand, { cards, width: 80, playable, onPlay, label: "Mano" });
  const hand = screen.getByTestId("swipe-hand");
  const card = (name: string) => screen.getByRole("option", { name });
  const tap = async (el: HTMLElement, x = 0) => {
    await fireEvent.pointerDown(el, { pointerId: 1, clientX: x });
    await fireEvent.pointerUp(el, { pointerId: 1, clientX: x });
  };
  return { onPlay, hand, card, tap };
}

describe("SwipeHand", () => {
  it("keeps its room with no cards left, so the table doesn't grow at the end of a mano", () => {
    render(SwipeHand, { cards: [], width: 80, label: "Mano" });
    expect(screen.queryByTestId("swipe-hand")).toBeNull();
    const room = screen.getByTestId("empty-hand").firstElementChild as HTMLElement;
    expect(room.style.getPropertyValue("--w")).toBe("80px");
    expect(room.style.height).toBe("calc(1.95 * var(--w))");
  });

  it("picks the first playable card, and plays it on a double tap", async () => {
    const { onPlay, card, tap } = setup();
    expect(card("1 de espadas").getAttribute("aria-selected")).toBe("true");
    await tap(card("1 de espadas"));
    expect(onPlay).not.toHaveBeenCalled();
    await tap(card("1 de espadas"));
    expect(onPlay).toHaveBeenCalledWith(cards[0]);
  });

  it("a tap on another card only picks it", async () => {
    const { onPlay, card, tap } = setup();
    await tap(card("7 de copas"));
    expect(card("7 de copas").getAttribute("aria-selected")).toBe("true");
    expect(onPlay).not.toHaveBeenCalled();
    await tap(card("7 de copas"));
    expect(onPlay).toHaveBeenCalledWith(cards[2]);
  });

  it("swiping across the hand moves the pick, and a swipe never plays", async () => {
    const { onPlay, hand, card } = setup();
    await fireEvent.pointerDown(card("1 de espadas"), { pointerId: 1, clientX: 0 });
    await fireEvent.pointerMove(hand, { pointerId: 1, clientX: 80 });
    await fireEvent.pointerUp(hand, { pointerId: 1, clientX: 80 });
    expect(card("7 de copas").getAttribute("aria-selected")).toBe("true");
    await fireEvent.pointerDown(hand, { pointerId: 1, clientX: 80 });
    await fireEvent.pointerMove(hand, { pointerId: 1, clientX: 40 });
    await fireEvent.pointerUp(hand, { pointerId: 1, clientX: 40 });
    expect(card("4 de oros").getAttribute("aria-selected")).toBe("true");
    expect(onPlay).not.toHaveBeenCalled();
  });

  it("never plays a card that can't be played", async () => {
    const { onPlay, card, tap } = setup();
    await tap(card("4 de oros"));
    await tap(card("4 de oros"));
    await tap(card("4 de oros"));
    expect(onPlay).not.toHaveBeenCalled();
  });

  it("works from the keyboard: arrows pick, Enter plays", async () => {
    const { onPlay, hand, card } = setup();
    await fireEvent.keyDown(hand, { key: "ArrowRight" });
    await fireEvent.keyDown(hand, { key: "ArrowRight" });
    expect(card("7 de copas").getAttribute("aria-selected")).toBe("true");
    await fireEvent.keyDown(hand, { key: "Enter" });
    expect(onPlay).toHaveBeenCalledWith(cards[2]);
  });
});
