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
    const p = parseProfile(JSON.stringify({ name: "  Ana ", character: "rock", muted: true }));
    expect(p).toMatchObject({ name: "Ana", character: "rock", muted: true });
  });

  it("keeps the words after great plays on unless switched off", () => {
    expect(parseProfile(JSON.stringify({ name: "Ana" })).cheers).toBe(true);
    expect(parseProfile(JSON.stringify({ cheers: false })).cheers).toBe(false);
  });

  it("keeps voice and camera off unless opted into, and only known camera options", () => {
    expect(parseProfile(JSON.stringify({ voice: "yes", camera: 1 }))).toMatchObject({
      voice: false,
      camera: false,
      cameraGestures: {},
    });
    const p = parseProfile(
      JSON.stringify({
        voice: true,
        camera: true,
        cameraGestures: { signal_05: "pressed_lips", signal_12: "cachetes", signal_01: "frown" },
      }),
    );
    expect(p).toMatchObject({ voice: true, camera: true });
    expect(p.cameraGestures).toEqual({ signal_05: "pressed_lips" });
  });

  it("keeps each timing slider on its range and steps, and drops anything else", () => {
    const timing = parseProfile(
      JSON.stringify({ timing: { animations: 3.1, callMs: 99999, signalMs: "fast" } }),
    ).timing;
    expect(timing).toEqual({ animations: 3, callMs: 2500, signalMs: 100 });
  });

  it("defaults to the old fast animations, 0.55 s calls and 0.1 s signals", () => {
    expect(DEFAULT_PROFILE.timing).toEqual({ animations: 2, callMs: 550, signalMs: 100 });
    // Older profiles kept one speed, then one per table size: the new defaults win.
    const old = parseProfile(JSON.stringify({ speed: "normal", speeds: { "1v1": "instant" } }));
    expect(old.timing).toEqual(DEFAULT_PROFILE.timing);
  });

  it("reads the playlist, and drops what isn't a song", () => {
    const playlist = { pick: "jazz", off: ["/audio/a.ogg", 3, "/audio/a.ogg"], shuffle: "yes" };
    expect(parseProfile(JSON.stringify({ playlist })).playlist).toEqual({
      pick: "jazz",
      off: ["/audio/a.ogg"],
      shuffle: false,
      repeat: false,
    });
    expect(parseProfile(JSON.stringify({ playlist: "all" })).playlist).toEqual(
      DEFAULT_PROFILE.playlist,
    );
    expect(parseProfile(JSON.stringify({ playlist: { pick: 3 } })).playlist.pick).toBeNull();
  });

  it("reads an avatar that is gone as the one in its place", () => {
    expect(parseProfile(JSON.stringify({ character: "novice_inicio" })).character).toBe("novice");
  });

  it("updates and persists", () => {
    updateProfile({ name: "Beto", character: "rookie" });
    expect(profile).toMatchObject({ name: "Beto", character: "rookie" });
    expect(parseProfile(localStorage.getItem("profile"))).toMatchObject({ name: "Beto" });
  });
});
