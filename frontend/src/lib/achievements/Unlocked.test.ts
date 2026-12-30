import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ACHIEVEMENTS } from "./award";
import { unlocked } from "./notices.svelte";
import Unlocked from "./Unlocked.svelte";

const won = ACHIEVEMENTS.truco.list
  .slice(0, 2)
  .map((achievement) => ({ game: "truco", achievement, level: achievement.levels[0] }));
const shown = () => screen.queryByTestId("unlocked");

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  unlocked.waiting = [];
  unlocked.held = false;
});

it("says each one in turn, and leaves by itself", async () => {
  render(Unlocked);
  expect(shown()).toBeNull();
  unlocked.add(won);
  await tick();
  for (const { achievement } of won) {
    expect(shown()!.textContent).toContain(achievement.name.es);
    expect(shown()!.getAttribute("href")).toBe(`/truco/achievements#achievement-${achievement.id}`);
    await vi.advanceTimersByTimeAsync(3000);
  }
  expect(shown()).toBeNull();
});

it("goes to the page of all of them, which says the rest", async () => {
  render(Unlocked);
  unlocked.add(won);
  await tick();
  shown()!.addEventListener("click", (e) => e.preventDefault());
  await fireEvent.click(shown()!);
  expect(shown()).toBeNull();
});

it("waits while something else has the whole window", async () => {
  unlocked.held = true;
  unlocked.add(won);
  render(Unlocked);
  await vi.advanceTimersByTimeAsync(9000);
  expect(shown()).toBeNull();
  unlocked.held = false;
  await tick();
  expect(shown()!.textContent).toContain(won[0].achievement.name.es);
});
