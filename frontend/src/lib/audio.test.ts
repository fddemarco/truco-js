import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { play, playlistFor, sfxFor } from "./audio.svelte";
import { GAMES } from "./games";
import { nameTable } from "./look/look.svelte";
import { updateProfile } from "./profile.svelte";
import { ALL_SONGS, GAME_MUSIC } from "./songs";

/** The music player is module state: each music test starts from a fresh module. */
async function freshAudio() {
  vi.resetModules();
  const audio = await import("./audio.svelte");
  const { profile, updateProfile } = await import("./profile.svelte");
  const songs = await import("./songs");
  const prefer = (change: object) =>
    updateProfile({ playlist: { ...profile.playlist, ...change } });
  prefer({ everywhere: false, off: [], shuffle: false, repeat: false });
  return { ...audio, ...songs, profile, updateProfile, prefer };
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
    this.listeners.playing?.();
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
    this.listeners.pause?.();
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

  it.each(Object.keys(GAME_MUSIC))("%s has at least 3 songs, all there", (game) => {
    expect(GAMES.map((g) => g.id)).toContain(game);
    const songs = GAME_MUSIC[game];
    expect(songs.length).toBeGreaterThanOrEqual(3);
  });

  it("has every song once, with a title and its file", () => {
    expect(new Set(ALL_SONGS.map((s) => s.file)).size).toBe(ALL_SONGS.length);
    expect(new Set(ALL_SONGS.map((s) => s.title)).size).toBe(ALL_SONGS.length);
    for (const { title, file } of ALL_SONGS) {
      expect(title).not.toBe("");
      expect(existsSync(`static${file}`), file).toBe(true);
    }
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
    const [one, two, three] = GAME_MUSIC.poker.map((s) => s.file);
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
    FakeAudio.allowed = false; // no song ever gets to sound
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

  describe("the player's playlist", () => {
    /** Poker's songs playing, from the first. */
    async function atPoker() {
      const audio = await freshAudio();
      audio.setPlaylist("poker");
      await audio.startMusic();
      const [player] = FakeAudio.made;
      return { ...audio, player, poker: audio.GAME_MUSIC.poker };
    }

    it("leaves out the songs turned off, and stops one that is playing", async () => {
      const { player, poker, chooseSongs, nowPlaying } = await atPoker();
      chooseSongs([poker[1]], false);
      expect(player.src).toBe(poker[0].file); // another one: what sounds goes on
      player.listeners.ended();
      expect(player.src).toBe(poker[2].file);
      chooseSongs([poker[2]], false);
      expect(player.src).toBe(poker[0].file);
      chooseSongs([poker[0]], false); // none left: silence
      expect(player.paused).toBe(true);
      expect(nowPlaying).toMatchObject({ song: null, playing: false });
      chooseSongs([poker[1]], true);
      expect(player.src).toBe(poker[1].file);
      expect(nowPlaying).toMatchObject({ song: poker[1], playing: true });
    });

    it("plays everything that is on wherever the player goes", async () => {
      const { player, poker, prefer, setPlaylist, chooseSongs, GAME_MUSIC, ALL_SONGS } =
        await atPoker();
      chooseSongs(ALL_SONGS, false);
      chooseSongs([poker[2], GAME_MUSIC.truco[0]], true);
      expect(player.src).toBe(poker[2].file);
      const loaded = player.loaded.length;
      prefer({ everywhere: true });
      setPlaylist("poker");
      setPlaylist("menu");
      setPlaylist("escoba");
      expect(player.loaded).toHaveLength(loaded); // the song goes on from page to page
      player.listeners.ended();
      expect(player.src).toBe(GAME_MUSIC.truco[0].file);
      player.listeners.ended();
      expect(player.src).toBe(poker[2].file);
      prefer({ everywhere: false });
      chooseSongs([GAME_MUSIC.escoba[0]], true);
      setPlaylist("escoba");
      expect(player.src).toBe(GAME_MUSIC.escoba[0].file);
    });

    it("plays a chosen song, then the next on the list while it is open", async () => {
      const { player, poker, browseSongs, playSong, setPlaylist, GAME_MUSIC } = await atPoker();
      const [one, two] = GAME_MUSIC.escoba;
      const close = browseSongs();
      playSong(one);
      player.listeners.ended();
      expect(player.src).toBe(two.file);
      close(); // back at the table: this one ends, and the game's go on
      player.listeners.ended();
      expect(player.src).toBe(poker[1].file);
      playSong(one);
      setPlaylist("truco");
      expect(GAME_MUSIC.truco.map((s) => s.file)).toContain(player.src);
    });

    it("skips both ways, through everything where the page has a single song", async () => {
      const { player, poker, skipSong, setPlaylist, nowPlaying, ALL_SONGS } = await atPoker();
      skipSong(1);
      expect(player.src).toBe(poker[1].file);
      skipSong(-1);
      skipSong(-1);
      expect(player.src).toBe(poker[2].file);
      setPlaylist("settings");
      skipSong(-1);
      expect(nowPlaying.song).toBe(ALL_SONGS.at(-2));
    });

    it("shuffles without repeating until all were heard, and goes back", async () => {
      const { player, poker, prefer, skipSong } = await atPoker();
      vi.mocked(Math.random).mockReturnValue(0.99);
      prefer({ shuffle: true });
      skipSong(1);
      skipSong(1);
      expect(player.loaded).toEqual([poker[0], poker[2], poker[1]].map((s) => s.file));
      skipSong(-1);
      expect(player.src).toBe(poker[2].file);
      for (let i = 0; i < 6; i++) {
        const was = player.src;
        skipSong(1);
        expect(player.src).not.toBe(was);
      }
    });

    it("repeats the song when asked to", async () => {
      const { player, poker, prefer } = await atPoker();
      prefer({ repeat: true });
      player.paused = true;
      player.listeners.ended();
      expect(player.loaded).toEqual([poker[0].file]);
      expect(player.paused).toBe(false);
      player.listeners.error(); // unless it can't be played
      expect(player.src).toBe(poker[1].file);
    });

    it("stays paused until the player, or another game's music, starts it", async () => {
      const { player, togglePlaying, syncMusicVolume, startMusic, setPlaylist } = await atPoker();
      togglePlaying();
      syncMusicVolume();
      expect(await startMusic()).toBe(false);
      expect(player.paused).toBe(true);
      togglePlaying();
      expect(player.paused).toBe(false);
      togglePlaying();
      setPlaylist("truco");
      expect(player.paused).toBe(false);
    });

    it("brings the sound back when a song is played with it off", async () => {
      const { playSong, setPlaylist, updateProfile, profile, GAME_MUSIC } = await freshAudio();
      updateProfile({ muted: true, musicVolume: 0 });
      setPlaylist("settings");
      playSong(GAME_MUSIC.truco[0]);
      expect(profile).toMatchObject({ muted: false, musicVolume: 0.4 });
      expect(FakeAudio.made[0]).toMatchObject({ paused: false, volume: 0.4 });
      expect(FakeAudio.made[0].src).toBe(GAME_MUSIC.truco[0].file);
    });
  });
});
