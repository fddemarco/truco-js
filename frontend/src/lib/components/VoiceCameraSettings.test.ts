import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import VoiceCameraSettings from "./VoiceCameraSettings.svelte";

afterEach(() => updateProfile({ ...DEFAULT_PROFILE }));

describe("VoiceCameraSettings", () => {
  it("opts into voice and camera, both off by default, with the camera's options once on", async () => {
    render(VoiceCameraSettings);
    const [voice, camera] = screen.getAllByRole("checkbox") as HTMLInputElement[];
    expect(voice.checked).toBe(false);
    expect(camera.checked).toBe(false);
    expect(screen.queryByText("Toda la partida")).toBeNull();

    await fireEvent.click(camera);
    expect(profile.camera).toBe(true);
    await fireEvent.click(screen.getByLabelText("Toda la partida"));
    expect(profile.cameraWhen).toBe("game");
    await fireEvent.click(voice);
    expect(profile.voice).toBe(true);
  });

  it("binds an easier face to a hard seña, and back to the official one", async () => {
    updateProfile({ camera: true });
    render(VoiceCameraSettings);
    const [first] = screen.getAllByRole("combobox") as HTMLSelectElement[];
    await fireEvent.change(first, { target: { value: "cachetes" } });
    expect(profile.cameraGestures).toEqual({ sena_05: "cachetes" });
    await fireEvent.change(first, { target: { value: "sena_05" } });
    expect(profile.cameraGestures).toEqual({});
  });
});
