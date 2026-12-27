import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import VoiceCameraSettings from "./VoiceCameraSettings.svelte";

afterEach(() => updateProfile({ ...DEFAULT_PROFILE }));

describe("VoiceCameraSettings", () => {
  it("opts into voice and camera, both off by default, with the camera's options once on", async () => {
    render(VoiceCameraSettings);
    const [voice, camera] = screen.getAllByRole("switch") as HTMLInputElement[];
    expect(voice.checked).toBe(false);
    expect(camera.checked).toBe(false);
    expect(screen.queryByRole("combobox")).toBeNull();

    await fireEvent.click(camera);
    expect(profile.camera).toBe(true);
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
    await fireEvent.click(voice);
    expect(profile.voice).toBe(true);
  });

  it("binds an easier face to a hard seña, and back to the official one", async () => {
    updateProfile({ camera: true });
    render(VoiceCameraSettings);
    const [first] = screen.getAllByRole("combobox") as HTMLSelectElement[];
    await fireEvent.change(first, { target: { value: "labios_apretados" } });
    expect(profile.cameraGestures).toEqual({ sena_05: "labios_apretados" });
    await fireEvent.change(first, { target: { value: "sena_05" } });
    expect(profile.cameraGestures).toEqual({});
  });
});
