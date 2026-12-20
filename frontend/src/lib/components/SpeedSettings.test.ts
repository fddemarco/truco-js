import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_TIMING } from "$lib/animation";
import { profile, updateProfile } from "$lib/profile.svelte";
import SpeedSettings from "./SpeedSettings.svelte";

describe("SpeedSettings", () => {
  beforeEach(() => updateProfile({ timing: { ...DEFAULT_TIMING } }));

  it("has a named section with its own slider for animations, cantos and señas", () => {
    render(SpeedSettings);
    for (const name of ["Animaciones", "Cantos", "Señas"]) {
      expect(screen.getByRole("region", { name })).toBeTruthy();
      expect(screen.getByRole("slider", { name })).toBeTruthy();
    }
    expect(screen.getByRole("slider", { name: "Animaciones" }).getAttribute("aria-valuetext")).toBe(
      "2×",
    );
  });

  it("moves each slider alone, and resets them all", async () => {
    render(SpeedSettings);
    const reset = screen.getByRole("button", { name: "Restablecer todo" }) as HTMLButtonElement;
    expect(reset.disabled).toBe(true);
    await fireEvent.input(screen.getByRole("slider", { name: "Cantos" }), {
      target: { value: "1200" },
    });
    expect(profile.timing).toEqual({ ...DEFAULT_TIMING, cantoMs: 1200 });
    expect(screen.getByText("1,2 s")).toBeTruthy();
    await fireEvent.input(screen.getByRole("slider", { name: "Señas" }), {
      target: { value: "300" },
    });
    expect(profile.timing).toEqual({ ...DEFAULT_TIMING, cantoMs: 1200, senaMs: 300 });
    expect(reset.disabled).toBe(false);
    await fireEvent.click(reset);
    expect(profile.timing).toEqual(DEFAULT_TIMING);
  });
});
