import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GAME_MUSIC, play, playlistFor, sfxFor } from "./audio.svelte";
import { GAMES } from "./games";
import { nameTable } from "./look/look.svelte";
import { updateProfile } from "./profile.svelte";

/** The music player is module state: each music test starts from a fresh module. */
async function freshAudio() {
  vi.resetModules();
  const audio = await import("./audio.svelte");
  const { updateProfile } = await import("./profile.svelte");
  return { ...audio, updateProfile };
}

/** An <audio> that says what it was asked, and plays only where `allowed`. */
class FakeAudio {
  static made: FakeAudio[] = [];
  static allowed = true;
  volume = 1;
  paused = true;
  preload = "auto";
  loaded: string[] = [];
  listeners: Record<string, () => void> = {};
  constructor(src?: string) {
    if (src) this.src = src;
    FakeAudio.made.push(this);
  }
  set src(src: string) {
    this.loaded.push(src);
    this.paused = true;
  }
  get src() {
    return this.loaded.at(-1) ?? "";
  }
  play() {
    if (!FakeAudio.allowed) return Promise.reject(new Error("NotAllowedError"));
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
  addEventListener(name: string, listener: () => void) {
    this.listeners[name] = listener;
  }
}

describe("audio", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    updateProfile({ muted: false, sfxVolume: 0.8 });
  });

  it("gives moves their sound", () => {
    expect(sfxFor("jugar")).toBe("card");
    expect(sfxFor("reparto")).toBeNull();
    expect(sfxFor("quiero")).toBeNull();
  });

  it("plays at the profile's volume, and not at all when muted", () => {
    const made: { src: string; volume: number }[] = [];
    vi.stubGlobal(
      "Audio",
      class {
        volume = 1;
        constructor(public src: string) {
          made.push(this);
        }
        play() {
          return Promise.resolve();
        }
      },
    );
    updateProfile({ sfxVolume: 0.5 });
    play("card");
    expect(made).toEqual([{ src: "/audio/card.ogg", volume: 0.5 }]);
    updateProfile({ muted: true });
    play("card");
    expect(made).toHaveLength(1);
  });
});

describe("music", () => {
  beforeEach(() => {
    FakeAudio.made = [];
    FakeAudio.allowed = true;
    vi.stubGlobal("Audio", FakeAudio);
    vi.spyOn(Math, "random").mockReturnValue(0); // a playlist's first song is any of them
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    nameTable(null);
  });

  it.each(Object.keys(GAME_MUSIC))("%s has 3 or 4 songs, all there", (game) => {
    expect(GAMES.map((g) => g.id)).toContain(game);
    const songs = GAME_MUSIC[game];
    expect(songs.length).toBeGreaterThanOrEqual(3);
    expect(songs.length).toBeLessThanOrEqual(4);
    expect(new Set(songs).size).toBe(songs.length);
    for (const song of songs) expect(existsSync(`static${song}`), song).toBe(true);
  });

  it("is the same in a game's whole section, its table included", () => {
    for (const path of ["/poker", "/poker/local", "/poker/learn/1", "/poker/rules"])
      expect(playlistFor(path)).toBe("poker");
    expect(playlistFor("/mahjong/play")).toBe("mahjong");
    expect(playlistFor("/play/abc")).toBeNull(); // a link: its page hasn't said which game yet
    nameTable("poker");
    expect(playlistFor("/play/abc")).toBe("poker");
    expect(playlistFor("/")).toBe("menu");
    expect(playlistFor("/settings")).toBe("settings");
  });

  it("goes around a game's songs, and on with the next when coming back", async () => {
    const { setPlaylist, startMusic, GAME_MUSIC } = await freshAudio();
    const [one, two, three] = GAME_MUSIC.poker;
    setPlaylist("poker");
    await startMusic();
    const [player] = FakeAudio.made;
    player.listeners.ended();
    player.listeners.ended();
    player.listeners.ended();
    expect(player.loaded).toEqual([one, two, three, one]);
    setPlaylist("menu");
    setPlaylist("poker");
    expect(player.src).toBe(two);
    setPlaylist("poker"); // from its home to its table: nothing changes
    setPlaylist(null);
    expect(player.loaded).toHaveLength(6);
    expect(FakeAudio.made).toHaveLength(1);
  });

  it("fetches nothing while it is off, and picks up when it is on", async () => {
    const { setPlaylist, startMusic, syncMusicVolume, updateProfile } = await freshAudio();
    updateProfile({ muted: true });
    setPlaylist("poker");
    expect(await startMusic()).toBe(false);
    expect(FakeAudio.made).toHaveLength(0);
    updateProfile({ muted: false });
    expect(await startMusic()).toBe(true);
    const [player] = FakeAudio.made;
    expect(player.preload).toBe("none");
    updateProfile({ musicVolume: 0 });
    syncMusicVolume();
    expect(player.paused).toBe(true);
    setPlaylist("truco");
    expect(player.paused).toBe(true);
    updateProfile({ musicVolume: 0.4 });
    syncMusicVolume();
    expect(player.paused).toBe(false);
  });

  it("skips a song it can't play, and gives up after trying them all", async () => {
    const { setPlaylist, startMusic, GAME_MUSIC } = await freshAudio();
    setPlaylist("poker");
    await startMusic();
    const [player] = FakeAudio.made;
    for (let i = 0; i < 10; i++) player.listeners.error();
    expect(player.loaded).toHaveLength(GAME_MUSIC.poker.length);
  });

  it("keeps trying to start until the browser allows it", async () => {
    const { setPlaylist, startMusic } = await freshAudio();
    FakeAudio.allowed = false;
    setPlaylist("menu");
    expect(await startMusic()).toBe(false); // on load, before any gesture
    FakeAudio.allowed = true;
    expect(await startMusic()).toBe(true); // the next gesture
    expect(FakeAudio.made).toHaveLength(1); // the same player both times
  });
});
