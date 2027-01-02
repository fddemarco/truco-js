import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_TIMING } from "$lib/animation";
import { profile, updateProfile } from "$lib/profile.svelte";
import SpeedSettings from "./SpeedSettings.svelte";

describe("SpeedSettings", () => {
  beforeEach(() => updateProfile({ timing: { ...DEFAULT_TIMING } }));

  it("has a named section with its own slider for each speed it is given", () => {
    render(SpeedSettings, { of: ["animations", "callMs", "signalMs"] });
    for (const name of ["Animaciones", "Cantos", "Señas"]) {
      expect(screen.getByRole("region", { name })).toBeTruthy();
      expect(screen.getByRole("slider", { name })).toBeTruthy();
    }
    expect(screen.getByRole("slider", { name: "Animaciones" }).getAttribute("aria-valuetext")).toBe(
      "2×",
    );
  });

  it("moves each slider alone, and shows only its own", async () => {
    render(SpeedSettings, { of: ["callMs", "signalMs"] });
    expect(screen.queryByRole("slider", { name: "Animaciones" })).toBeNull();
    await fireEvent.input(screen.getByRole("slider", { name: "Cantos" }), {
      target: { value: "1200" },
    });
    expect(profile.timing).toEqual({ ...DEFAULT_TIMING, callMs: 1200 });
    expect(screen.getByText("2,18×")).toBeTruthy();
    await fireEvent.input(screen.getByRole("slider", { name: "Señas" }), {
      target: { value: "300" },
    });
    expect(profile.timing).toEqual({ ...DEFAULT_TIMING, callMs: 1200, signalMs: 300 });
  });
});
