import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, parseProfile, profile, updateProfile } from "./profile.svelte";

describe("profile", () => {
  it("falls back to defaults for missing, corrupt or invalid data", () => {
    expect(parseProfile(null)).toEqual(DEFAULT_PROFILE);
    expect(parseProfile("{not json")).toEqual(DEFAULT_PROFILE);
    expect(parseProfile(JSON.stringify({ character: "nadie", musicVolume: 7, name: 3 }))).toEqual({
      ...DEFAULT_PROFILE,
      musicVolume: 1,
    });
  });

  it("keeps valid fields, trimmed", () => {
    const p = parseProfile(JSON.stringify({ name: "  Ana ", character: "roca", muted: true }));
    expect(p).toMatchObject({ name: "Ana", character: "roca", muted: true });
  });

  it("keeps voice and camera off unless opted into, and only known camera options", () => {
    expect(parseProfile(JSON.stringify({ voice: "yes", camera: 1 }))).toMatchObject({
      voice: false,
      camera: false,
      cameraWhen: "turn",
      cameraGestures: {},
    });
    const p = parseProfile(
      JSON.stringify({
        voice: true,
        camera: true,
        cameraWhen: "game",
        cameraGestures: { sena_05: "cachetes", sena_12: "nope", sena_01: "ceno" },
      }),
    );
    expect(p).toMatchObject({ voice: true, camera: true, cameraWhen: "game" });
    expect(p.cameraGestures).toEqual({ sena_05: "cachetes" });
  });

  it("keeps a known game speed per table size and drops an unknown one", () => {
    const speeds = parseProfile(
      JSON.stringify({ speeds: { "1v1": "fast", "3v3": "warp" } }),
    ).speeds;
    expect(speeds).toEqual({ "1v1": "fast", "2v2": "fast", "3v3": "normal" });
  });

  it("defaults to instant in 1 v 1, fast in 2 v 2 and normal in 3 v 3", () => {
    expect(DEFAULT_PROFILE.speeds).toEqual({ "1v1": "instant", "2v2": "fast", "3v3": "normal" });
    // The single speed of older profiles was "normal" for everyone: the defaults by size win.
    expect(parseProfile(JSON.stringify({ speed: "normal" })).speeds).toEqual(
      DEFAULT_PROFILE.speeds,
    );
  });

  it("updates and persists", () => {
    updateProfile({ name: "Beto", character: "novato" });
    expect(profile).toMatchObject({ name: "Beto", character: "novato" });
    expect(parseProfile(localStorage.getItem("profile"))).toMatchObject({ name: "Beto" });
  });
});
