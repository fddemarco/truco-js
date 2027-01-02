import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Reading } from "$lib/signals/landmarker";
import { cues } from "$lib/signals/trial";
import CameraTest from "./CameraTest.svelte";

// The camera is stood in for: nothing is opened in tests.
const camera = vi.hoisted(() => ({
  load: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
  close: vi.fn(),
}));
vi.mock("$lib/signals/landmarker", () => ({
  FaceCamera: class {
    load = camera.load;
    start = camera.start;
    stop = camera.stop;
    close = camera.close;
  },
}));

beforeEach(() => {
  vi.useFakeTimers();
  for (const f of Object.values(camera)) f.mockReset().mockResolvedValue(undefined);
});
afterEach(() => vi.useRealTimers());

/** Runs the whole test with a player who winks when asked to, and does nothing else. */
async function run() {
  await fireEvent.click(screen.getByRole("button", { name: "Start" }));
  await vi.advanceTimersByTimeAsync(0);
  await vi.waitFor(() => expect(camera.start).toHaveBeenCalledOnce());
  const read = camera.start.mock.calls[0][1] as (r: Reading) => void;
  await vi.advanceTimersByTimeAsync(0);
  const script = cues();
  const from = performance.now();
  while (performance.now() - from < script.at(-1)!.to + 100) {
    const t = performance.now() - from;
    const wink = script.some((c) => c.ask === "signal_02" && t >= c.from && t < c.to);
    const bs = { eyeBlinkRight: wink ? 0.9 : 0, eyeBlinkLeft: 0, jawOpen: 0 };
    const at = performance.now();
    read({ frame: { t: at, bs }, view: { w: 1, h: 1 }, inferMs: 1, at });
    await vi.advanceTimersByTimeAsync(66);
  }
}

describe("the camera's guided test", () => {
  it("asks for the signals, stops the camera and says how many it read", async () => {
    render(CameraTest, { onClose: vi.fn() });
    expect(screen.getByText(/keeps no photos or video/)).toBeTruthy();
    await run();
    expect(camera.stop).toHaveBeenCalled();
    const totals = screen.getByTestId("trial-totals");
    expect(within(totals).getAllByText("3 of 24").length).toBeGreaterThan(0);
    const row = within(screen.getByTestId("trial-signals")).getByText("Ancho de bastos");
    expect(row.closest("tr")!.textContent).toContain("3 of 3");
    expect(screen.getByRole("button", { name: "Save the numbers" })).toBeTruthy();
  });

  it("says when the camera can't be opened", async () => {
    camera.start.mockRejectedValue(new Error("denied"));
    render(CameraTest, { onClose: vi.fn() });
    await fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toContain("denied"));
    expect(screen.getByRole("button", { name: "Start" })).toBeTruthy();
  });

  it("refuses a file that isn't one of its own", async () => {
    render(CameraTest, { onClose: vi.fn() });
    const file = { text: async () => "{}" } as File;
    await fireEvent.change(screen.getByLabelText("Open a file"), {
      target: { files: [file] },
    });
    await vi.waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe("That file isn't from this test."),
    );
  });

  it("closes the camera with the menu", async () => {
    const { unmount } = render(CameraTest, { onClose: vi.fn() });
    await run();
    unmount();
    expect(camera.close).toHaveBeenCalled();
  });
});
