import { render, screen, within } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("$lib/flags", async (original) => {
  const real = await original<typeof import("$lib/flags")>();
  return { ...real, flags: { ...real.flags, story: true } };
});
const { params } = vi.hoisted(() => ({ params: { level: "seminario-juego" } }));
vi.mock("$app/state", () => ({ page: { params, url: new URL("http://x/truco/learn") } }));
vi.mock("$app/navigation", () => ({ goto: vi.fn() }));

import { setStory } from "$lib/story/story.svelte";
import { TIER_IDS } from "$lib/story/tiers";
import LearnPage from "../../routes/truco/learn/+page.svelte";
import LevelPage from "../../routes/truco/learn/[level]/+page.svelte";
import { LEVELS } from "./levels";
import { completeLevel, nextLevel, resetProgress } from "./progress.svelte";

const all = [...TIER_IDS];
const seminar = () =>
  within(document.querySelector<HTMLElement>('[data-group="seminar"]')!).queryAllByRole("link");

describe("the seminar", () => {
  beforeEach(() => {
    setStory({});
    resetProgress();
  });

  it("is locked until Roca is beaten, and doesn't give him away", () => {
    setStory({ won: all, beaten: all });
    render(LearnPage);
    expect(seminar()).toEqual([]);
    expect(screen.getByTestId("locked").textContent).toContain("al terminar el modo historia");
    expect(screen.getByTestId("locked").textContent).not.toMatch(/Roca|último/);
  });

  it("opens with the end of the story", () => {
    setStory({ won: all, beaten: all, final: true });
    render(LearnPage);
    expect(screen.queryByTestId("locked")).toBeNull();
    expect(seminar()).toHaveLength(9);
  });

  it("can't be entered by its link before", async () => {
    const page = render(LevelPage);
    expect(screen.queryByTestId("lesson-step")).toBeNull();
    expect(page.container.textContent).toContain("al terminar el modo historia");
    page.unmount();
    setStory({ final: true });
    render(LevelPage);
    expect(screen.getByTestId("lesson-step")).toBeTruthy();
  });

  it("is suggested next only once it is open", () => {
    for (const level of LEVELS) if (level.tier !== "seminar") completeLevel(level.id, 1, 1);
    expect(nextLevel()).toBeUndefined();
    setStory({ final: true });
    expect(nextLevel()?.id).toBe("seminario-juego");
  });
});
