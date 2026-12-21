import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it } from "vitest";
import { profile, updateProfile } from "$lib/profile.svelte";
import CardSizeSettings from "./CardSizeSettings.svelte";

describe("CardSizeSettings", () => {
  beforeEach(() => updateProfile({ cardScale: 1 }));

  it("picks a preset and marks it", async () => {
    render(CardSizeSettings);
    expect(screen.getByRole("radio", { name: /Grande/ }).getAttribute("aria-checked")).toBe("true");
    await fireEvent.click(screen.getByRole("radio", { name: /Pequeño/ }));
    expect(profile.cardScale).toBe(0.5);
    expect(screen.getByRole("radio", { name: /Pequeño/ }).getAttribute("aria-checked")).toBe(
      "true",
    );
  });

  it("sets any size in 5% steps with the slider, between the presets too", async () => {
    render(CardSizeSettings);
    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("step")).toBe("5");
    await fireEvent.input(slider, { target: { value: "65" } });
    expect(profile.cardScale).toBe(0.65);
    expect(screen.getByText(/65%/)).toBeTruthy();
    for (const radio of screen.getAllByRole("radio"))
      expect(radio.getAttribute("aria-checked")).toBe("false");
  });
});
