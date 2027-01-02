import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, expect, test, vi } from "vitest";
import { LOOKS, profile, updateProfile } from "$lib/profile.svelte";
import LookSettings from "./LookSettings.svelte";

const at = vi.hoisted(() => ({ path: "/settings" }));
vi.mock("$app/state", () => ({
  page: {
    get url() {
      return new URL(`http://localhost${at.path}`);
    },
  },
}));

const offered = () => screen.getAllByRole("radio").map((b) => b.dataset.testid?.slice(5));

beforeEach(() => updateProfile({ look: "classic" }));

test("a style is chosen at once", async () => {
  at.path = "/settings";
  render(LookSettings);
  expect(offered()).toEqual([...LOOKS]);
  await fireEvent.click(screen.getByTestId("look-neon"));
  expect(profile.look).toBe("neon");
  expect(screen.getByTestId("look-neon").getAttribute("aria-checked")).toBe("true");
});

test("a game without cards offers every style but arcade, and marks the one on screen", () => {
  at.path = "/checkers";
  updateProfile({ look: "arcade" });
  render(LookSettings);
  expect(offered()).toEqual(LOOKS.filter((l) => l !== "arcade"));
  expect(screen.getByTestId("look-classic").getAttribute("aria-checked")).toBe("true");
});
