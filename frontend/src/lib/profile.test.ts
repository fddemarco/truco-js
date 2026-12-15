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

  it("keeps a known game speed and drops an unknown one", () => {
    expect(parseProfile(JSON.stringify({ speed: "fast" })).speed).toBe("fast");
    expect(parseProfile(JSON.stringify({ speed: "warp" })).speed).toBe(DEFAULT_PROFILE.speed);
  });

  it("updates and persists", () => {
    updateProfile({ name: "Beto", character: "novato" });
    expect(profile).toMatchObject({ name: "Beto", character: "novato" });
    expect(parseProfile(localStorage.getItem("profile"))).toMatchObject({ name: "Beto" });
  });
});
