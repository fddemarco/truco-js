import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameAction, GameView } from "$lib/api/client";
import { DEFAULT_PROFILE, updateProfile } from "$lib/profile.svelte";
import TableInputs from "./TableInputs.svelte";

// The camera and the voice model are stood in for: nothing is opened in tests.
const camera = vi.hoisted(() => ({ load: vi.fn(), start: vi.fn(), stop: vi.fn(), close: vi.fn() }));
vi.mock("$lib/senas/landmarker", () => ({
  FaceCamera: class {
    delegate = "CPU";
    load = camera.load;
    start = camera.start;
    stop = camera.stop;
    close = camera.close;
  },
}));
vi.mock("$lib/voice/vosk", () => ({
  PushToTalk: class {
    onPartial = () => {};
    load = vi.fn(async () => {});
    press = vi.fn(async () => {});
    release = vi.fn(async () => ({ text: "", latencyMs: 0 }));
    close = vi.fn();
  },
}));

const action = (kind: GameAction["kind"]): GameAction => ({
  kind,
  card: null,
  number: null,
  sena: null,
  power: null,
  target: null,
  suit: null,
});
const view = (over: Partial<GameView> = {}) =>
  ({
    me: 0,
    to_act: 1,
    result: null,
    seats: [{}, {}, {}, {}],
    actions: [],
    ...over,
  }) as unknown as GameView;

function setup(v: GameView) {
  return render(TableInputs, {
    view: v,
    busy: false,
    timed: false,
    onAct: vi.fn(),
    onSena: vi.fn(),
    onMaking: vi.fn(),
  });
}

beforeEach(() => vi.clearAllMocks());
afterEach(() => updateProfile({ ...DEFAULT_PROFILE }));

describe("TableInputs", () => {
  it("shows nothing until voice or camera is opted into", () => {
    setup(view());
    expect(screen.queryByTestId("table-inputs")).toBeNull();
  });

  it("starts with the camera off even when opted in, and waits for the player's turn", async () => {
    updateProfile({ camera: true });
    const { rerender } = setup(view({ to_act: 1 }));
    const toggle = screen.getByTestId("camera-toggle");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    await tick();
    expect(camera.load).not.toHaveBeenCalled();

    await fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Esperando tu turno")).toBeTruthy();
    await tick();
    expect(camera.start).not.toHaveBeenCalled();

    await rerender({ view: view({ to_act: 0 }) });
    await vi.waitFor(() => expect(camera.start).toHaveBeenCalledOnce());
  });

  it("reads no seña while the player talks to the microphone", async () => {
    updateProfile({ camera: true, voice: true });
    const onSena = vi.fn();
    render(TableInputs, {
      view: view({ mode: "interactive", to_act: 0, actions: [action("truco")] }),
      busy: false,
      timed: true,
      onAct: vi.fn(),
      onSena,
      onMaking: vi.fn(),
    });
    await fireEvent.click(screen.getByTestId("camera-toggle"));
    await vi.waitFor(() => expect(camera.start).toHaveBeenCalledOnce());
    const read = camera.start.mock.calls[0][1];
    let at = 0;
    const show = (bs: Record<string, number>, ms: number) => {
      for (const end = at + ms; at < end; at += 66)
        read({ frame: { t: at, bs }, view: { w: 1, h: 1 }, inferMs: 1, at });
    };
    show({}, 3000);
    const mic = screen.getByTestId("voice-button") as HTMLButtonElement;
    await vi.waitFor(() => expect(mic.disabled).toBe(false));
    await fireEvent.pointerDown(mic);
    show({ jawOpen: 0.6 }, 1000);
    await fireEvent.pointerUp(mic);
    show({}, 1000);
    expect(onSena).not.toHaveBeenCalled();
    show({ jawOpen: 0.6 }, 1000);
    show({}, 1000);
    expect(onSena).toHaveBeenCalledOnce();
    expect(onSena.mock.calls[0][0]).toBe("sena_07");
  });

  it("has no camera in pica-pica, which has no señas", () => {
    updateProfile({ camera: true });
    setup(view({ seats: [{}, {}] as GameView["seats"] }));
    expect(screen.queryByTestId("camera-toggle")).toBeNull();
  });

  it("offers the microphone only when a canto can be said", async () => {
    updateProfile({ voice: true });
    const { rerender } = setup(view({ actions: [] }));
    const mic = screen.getByTestId("voice-button") as HTMLButtonElement;
    await vi.waitFor(() => expect(mic.textContent).toContain("Mantené y hablá"));
    expect(mic.disabled).toBe(true);
    await rerender({ view: view({ actions: [action("truco")] }) });
    expect(mic.disabled).toBe(false);
  });
});
