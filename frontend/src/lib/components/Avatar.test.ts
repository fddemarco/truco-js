import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import Avatar from "./Avatar.svelte";

const img = (label: string) => screen.getByRole("img", { name: label }).querySelector("img");

describe("Avatar", () => {
  afterEach(() => vi.restoreAllMocks());

  it("renders the seat's character with its label", () => {
    render(Avatar, { character: 2, label: "Jugador 3" });
    expect(img("Jugador 3")?.getAttribute("src")).toBe("/avatars/rock/base.webp");
  });

  it("shows a signal and clears it when the prop goes away", async () => {
    const { rerender } = render(Avatar, {
      character: 0,
      label: "Jugador 1",
      signal: "signal_12",
      spot: "nose",
    });
    expect(img("Jugador 1")?.getAttribute("src")).toBe("/avatars/shark/signal_12.webp");
    await rerender({ character: 0, label: "Jugador 1", signal: undefined, spot: undefined });
    expect(img("Jugador 1")?.getAttribute("src")).toBe("/avatars/shark/base.webp");
  });

  it("shows the neutral face when a signal image fails to load", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(Avatar, { character: 3, label: "Jugador 4", signal: "signal_05", spot: "lower_lip" });

    await fireEvent.error(img("Jugador 4")!);

    expect(img("Jugador 4")?.getAttribute("src")).toBe("/avatars/rookie/base.webp");
  });

  it("falls back to the initial and logs when the image fails to load", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    render(Avatar, { character: 1, label: "ana" });

    await fireEvent.error(img("ana")!);

    const avatar = screen.getByRole("img", { name: "ana" });
    expect(avatar.querySelector("img")).toBeNull();
    expect(avatar.textContent?.trim()).toBe("A");
    expect(log).toHaveBeenCalledWith("Could not load avatar image /avatars/maniac/base.webp");
  });

  // These use characters no other test renders: decoded images are cached for the page.
  it("keeps the current face until the signal image is decoded, so it never flashes blank", async () => {
    let decoded!: () => void;
    vi.stubGlobal(
      "Image",
      class extends Image {
        decode = () =>
          this.src.endsWith("/calculator/signal_04.webp")
            ? new Promise<void>((resolve) => (decoded = resolve))
            : Promise.resolve();
      },
    );
    const { rerender } = render(Avatar, { character: 4, label: "Jugador 5" });

    await rerender({
      character: 4,
      label: "Jugador 5",
      signal: "signal_04",
      spot: "left_mouth_corner",
    });
    expect(img("Jugador 5")?.getAttribute("src")).toBe("/avatars/calculator/base.webp");

    decoded();
    await vi.waitFor(() =>
      expect(img("Jugador 5")?.getAttribute("src")).toBe("/avatars/calculator/signal_04.webp"),
    );
    vi.unstubAllGlobals();
  });

  it("stays on the neutral face and logs when a signal image cannot be decoded", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "Image",
      class extends Image {
        decode = () =>
          this.src.endsWith("/braggart/signal_06.webp")
            ? Promise.reject(new Error("bad"))
            : Promise.resolve();
      },
    );
    const { rerender } = render(Avatar, { character: 5, label: "Jugador 6" });
    await rerender({ character: 5, label: "Jugador 6", signal: "signal_06", spot: "lips" });

    await vi.waitFor(() =>
      expect(log).toHaveBeenCalledWith(
        "Could not load avatar image /avatars/braggart/signal_06.webp",
      ),
    );
    expect(img("Jugador 6")?.getAttribute("src")).toBe("/avatars/braggart/base.webp");
    vi.unstubAllGlobals();
  });
});
