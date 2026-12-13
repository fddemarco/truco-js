import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";
import { profile, updateProfile } from "$lib/profile.svelte";
import ControlScheme from "./ControlScheme.svelte";

describe("ControlScheme", () => {
  afterEach(() => updateProfile({ controls: "keyboard" }));

  it("switches the desktop scheme to mouse first and back", async () => {
    render(ControlScheme, { part: "scheme" });
    const mouse = screen.getByRole("radio", { name: /Mouse primero/ });
    expect(mouse.getAttribute("aria-checked")).toBe("false");
    await fireEvent.click(mouse);
    expect(profile.controls).toBe("mouse");
    expect(mouse.getAttribute("aria-checked")).toBe("true");
    await fireEvent.click(screen.getByRole("radio", { name: /Teclado primero/ }));
    expect(profile.controls).toBe("keyboard");
  });
});
