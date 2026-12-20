import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";
import { profile, updateProfile } from "$lib/profile.svelte";
import ControlScheme from "./ControlScheme.svelte";

describe("ControlScheme", () => {
  afterEach(() => updateProfile({ confirm: "hold" }));

  it("switches confirmation from holding to one touch and back", async () => {
    render(ControlScheme, { part: "scheme" });
    const tap = screen.getByRole("radio", { name: /Un toque/ });
    expect(tap.getAttribute("aria-checked")).toBe("false");
    await fireEvent.click(tap);
    expect(profile.confirm).toBe("tap");
    expect(tap.getAttribute("aria-checked")).toBe("true");
    await fireEvent.click(screen.getByRole("radio", { name: /Mantener para confirmar/ }));
    expect(profile.confirm).toBe("hold");
  });
});
