import { render, screen } from "@testing-library/svelte";
import { afterEach, expect, it, vi } from "vitest";
import { saveLocalGame } from "$lib/local/localTable";
import { savePlaying } from "$lib/table/storage";
import PlayButtons from "./PlayButtons.svelte";

vi.mock("$app/navigation", () => ({ goto: vi.fn() }));
afterEach(() => localStorage.clear());

it("offers the game left halfway before anything else", () => {
  const game = { id: "truco", load: vi.fn() } as never;
  const first = { title: "Historia", hint: "De la liga al Mundial", href: "/truco/story" };
  const { unmount } = render(PlayButtons, { game, first });
  expect(screen.getAllByRole("link")[0].textContent).toContain("Historia");
  unmount();
  saveLocalGame("local.a", "x");
  savePlaying("local.a", "truco");
  render(PlayButtons, { game, first });
  const [left, next] = screen.getAllByRole("link");
  expect(left.textContent).toContain("Seguir la partida");
  expect(left.getAttribute("href")).toBe("/play/local.a");
  expect(next.textContent).toContain("Historia");
});
