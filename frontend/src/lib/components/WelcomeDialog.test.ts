import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { goto, page } = vi.hoisted(() => ({
  goto: vi.fn(),
  page: { url: new URL("http://localhost/") },
}));
vi.mock("$app/navigation", () => ({ goto }));
vi.mock("$app/state", () => ({ page }));

import { flags, type Flags } from "$lib/flags";
import { profile } from "$lib/profile.svelte";
import WelcomeDialog from "./WelcomeDialog.svelte";

describe("WelcomeDialog", () => {
  beforeEach(() => goto.mockClear());

  it("needs a name, then saves it with the chosen character", async () => {
    render(WelcomeDialog);
    const start = screen.getByRole("button", { name: "Sentarme" }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);
    await fireEvent.input(screen.getByRole("textbox"), { target: { value: "  Ana " } });
    await fireEvent.click(screen.getByRole("button", { name: /Fanfarrón/ }));
    await fireEvent.click(start);
    expect(profile).toMatchObject({ name: "Ana", character: "fanfarron" });
    expect(goto).not.toHaveBeenCalled(); // no story here
  });

  it("goes on to the story where there is one, but not away from a link", async () => {
    (flags as Flags).story = true;
    try {
      for (const [path, times] of [
        ["/play/abc", 0],
        ["/", 1],
      ] as const) {
        page.url = new URL(path, "http://localhost");
        const { unmount } = render(WelcomeDialog);
        // What is won in the story isn't shown yet: only the button is after the ten avatars.
        expect(screen.queryByText("Por ganar en la Historia")).toBeNull();
        await fireEvent.input(screen.getByRole("textbox"), { target: { value: "Ana" } });
        await fireEvent.click(screen.getByRole("button", { name: "Sentarme" }));
        expect(goto).toHaveBeenCalledTimes(times);
        unmount();
      }
      expect(goto).toHaveBeenCalledWith("/truco/story");
    } finally {
      (flags as Flags).story = false;
    }
  });
});
