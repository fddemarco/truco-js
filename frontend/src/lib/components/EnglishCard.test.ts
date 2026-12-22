import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import EnglishCard from "./EnglishCard.svelte";

const src = (name: string) => screen.getByRole("img", { name }).getAttribute("src");

describe("EnglishCard", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows the card face with its name", () => {
    render(EnglishCard, { number: 13, suit: "heart" });
    expect(src("K de corazones")).toBe("/cards/english/13-heart.webp");
  });

  it("shows a joker", () => {
    render(EnglishCard, { joker: "black" });
    expect(src("Joker")).toBe("/cards/english/joker-black.webp");
  });

  it("hides any face when face down, a joker's too", async () => {
    const { rerender } = render(EnglishCard, { number: 1, suit: "spade", faceDown: true });
    expect(src("Dorso")).toBe("/cards/english/back.webp");
    await rerender({ joker: "red", faceDown: true });
    expect(src("Dorso")).toBe("/cards/english/back.webp");
  });

  it("falls back to the card's name when the image fails to load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(EnglishCard, { number: 10, suit: "club" });
    await fireEvent.error(screen.getByRole("img"));
    expect(screen.getByRole("img", { name: "10 de tréboles" }).tagName).toBe("DIV");
  });
});
