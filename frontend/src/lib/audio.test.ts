import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { play, playlistFor, sfxFor } from "./audio.svelte";
import { GAMES } from "./games";
import { nameTable } from "./look/look.svelte";
import { updateProfile } from "./profile.svelte";
import { ALL_SONGS, CATEGORIES, playlistOf, PLAYLISTS } from "./songs";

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
  currentTime = 0;
  duration = NaN;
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
    localStorage.clear(); // freshAudio reads the profile again
    vi.stubGlobal("Audio", FakeAudio);
    vi.spyOn(Math, "random").mockReturnValue(0); // a playlist's first song is any of them
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    nameTable(null);
  });

  it("gives way to a scene's own music, which goes round, and comes back after it", async () => {
    vi.useFakeTimers();
    const audio = await freshAudio();
    audio.setPlaylist("menu");
    await audio.startMusic();
    const [playlist] = FakeAudio.made;
    const scene = audio.scoreScene();
    scene.play("/audio/story/club.ogg", null);
    vi.advanceTimersByTime(600);
    expect(playlist.paused).toBe(false); // it fades out
    expect(playlist.volume).toBeCloseTo(audio.profile.musicVolume / 2);
    vi.advanceTimersByTime(600);
    expect(playlist).toMatchObject({ paused: true, volume: 0 });
    expect(await audio.startMusic()).toBe(false); // a gesture doesn't bring it back
    const [, club] = FakeAudio.made;
    expect(club).toMatchObject({ paused: false, loop: true, volume: expect.any(Number) });
    vi.advanceTimersByTime(2_000);
    expect(club.volume).toBeCloseTo(audio.profile.musicVolume);
    scene.play("/audio/story/club.ogg", "/audio/story/rain.ogg");
    expect(FakeAudio.made).toHaveLength(3); // the same music goes on
    scene.play("/audio/story/roca.ogg", null);
    vi.advanceTimersByTime(2_000);
    expect(FakeAudio.made.map((a) => a.paused)).toEqual([true, true, true, false]);
    scene.stop();
    expect(playlist).toMatchObject({ paused: false, volume: 0 }); // and back in
    vi.advanceTimersByTime(600);
    expect(playlist.volume).toBeCloseTo(audio.profile.musicVolume / 2);
    vi.advanceTimersByTime(2_000);
    expect(playlist.volume).toBeCloseTo(audio.profile.musicVolume);
    expect(FakeAudio.made.map((a) => a.paused)).toEqual([false, true, true, true]);
    vi.useRealTimers();
  });

  it("keeps the playlist silent from one scene to the next, and under one inside another", async () => {
    vi.useFakeTimers();
    const audio = await freshAudio();
    audio.setPlaylist("menu");
    await audio.startMusic();
    const [playlist] = FakeAudio.made;
    const first = audio.scoreScene();
    vi.advanceTimersByTime(2_000);
    first.stop();
    const second = audio.scoreScene();
    expect(playlist.paused).toBe(true);
    const inside = audio.scoreScene();
    inside.stop();
    vi.advanceTimersByTime(2_000);
    expect(playlist).toMatchObject({ paused: true, volume: 0 });
    second.stop();
    vi.advanceTimersByTime(2_000);
    expect(playlist.paused).toBe(false);
    expect(playlist.volume).toBeCloseTo(audio.profile.musicVolume);
    vi.useRealTimers();
  });

  it("plays one scene's music at a time, and the same piece goes on between them", async () => {
    vi.useFakeTimers();
    const audio = await freshAudio();
    const sounding = () => FakeAudio.made.filter((a) => !a.paused).map((a) => a.src);
    const invitation = audio.scoreScene();
    invitation.play("/audio/story/roca.ogg", "/audio/story/rain.ogg");
    const lesson = audio.scoreScene();
    lesson.play("/audio/story/roca.ogg", null);
    vi.advanceTimersByTime(2_000);
    expect(FakeAudio.made).toHaveLength(2); // Roca's music didn't start again
    expect(sounding()).toEqual(["/audio/story/roca.ogg"]);
    lesson.play("/audio/story/club.ogg", null);
    invitation.play("/audio/story/roca.ogg", null); // behind: it waits
    vi.advanceTimersByTime(2_000);
    expect(sounding()).toEqual(["/audio/story/club.ogg"]);
    lesson.stop();
    vi.advanceTimersByTime(2_000);
    expect(sounding()).toEqual(["/audio/story/roca.ogg"]);
    invitation.stop();
    vi.advanceTimersByTime(2_000);
    expect(sounding()).toEqual([]);
    vi.useRealTimers();
  });

  describe("a scene's piece near its end", () => {
    const CLUB = "/audio/story/club.ogg";
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    async function nearItsEnd() {
      const audio = await freshAudio();
      const scene = audio.scoreScene();
      scene.play(CLUB, "/audio/story/rain.ogg");
      vi.advanceTimersByTime(2_000);
      const [club, rain] = FakeAudio.made;
      Object.assign(club, { duration: 40, currentTime: 20 });
      club.listeners.timeupdate();
      expect(FakeAudio.made).toHaveLength(2);
      club.currentTime = 36.5;
      return { ...audio, scene, club, rain };
    }

    it("crosses with its next round, and the rain goes round by itself", async () => {
      const { scene, club, rain, profile } = await nearItsEnd();
      club.listeners.timeupdate();
      club.listeners.timeupdate(); // only one comes in
      await vi.advanceTimersByTimeAsync(600);
      const [, , next] = FakeAudio.made;
      expect(FakeAudio.made).toHaveLength(3);
      expect(next).toMatchObject({ src: CLUB, paused: false });
      for (const { volume } of [club, next]) {
        expect(volume).toBeGreaterThan(0);
        expect(volume).toBeLessThan(profile.musicVolume);
      }
      await vi.advanceTimersByTimeAsync(1_000);
      expect(club.paused).toBe(true);
      expect(next.volume).toBeCloseTo(profile.musicVolume);
      expect(rain.listeners.timeupdate).toBeUndefined();
      Object.assign(next, { duration: 40, currentTime: 37 });
      next.listeners.timeupdate(); // and round again
      await vi.advanceTimersByTimeAsync(2_000);
      expect(FakeAudio.made.map((a) => a.paused)).toEqual([true, false, true, false]);
      scene.stop();
    });

    it("is left to the browser's loop where a new round isn't allowed", async () => {
      const { scene, club, profile } = await nearItsEnd();
      FakeAudio.allowed = false;
      club.listeners.timeupdate();
      await vi.advanceTimersByTimeAsync(2_000);
      expect(club).toMatchObject({ paused: false, loop: true });
      expect(club.volume).toBeCloseTo(profile.musicVolume);
      scene.stop();
    });

    it("doesn't come back if the scene ends meanwhile", async () => {
      const { scene, club } = await nearItsEnd();
      club.listeners.timeupdate();
      scene.stop();
      await vi.advanceTimersByTimeAsync(2_000);
      expect(FakeAudio.made.every((a) => a.paused)).toBe(true);
    });
  });

  const withMusic = GAMES.filter((g) => playlistOf(g.id));

  it.each(withMusic.map((g) => g.id))("%s brings 3 songs, and its playlist has one", (game) => {
    expect(ALL_SONGS.filter((s) => s.game === game).length).toBeGreaterThanOrEqual(3);
    expect(PLAYLISTS[playlistOf(game)!].some((s) => s.game === game)).toBe(true);
  });

  it("has every song once, with a name of its own and its file", () => {
    expect(new Set(ALL_SONGS.map((s) => s.file)).size).toBe(ALL_SONGS.length);
    expect(new Set(ALL_SONGS.map((s) => s.title)).size).toBe(ALL_SONGS.length);
    for (const { title, file } of ALL_SONGS) {
      expect(title).not.toBe("");
      expect(existsSync(`static${file}`), file).toBe(true);
    }
    for (const category of CATEGORIES)
      expect(PLAYLISTS[category].length, category).toBeGreaterThanOrEqual(3);
  });

  it("is the same in a game's whole section, its table included", () => {
    for (const path of ["/canasta", "/canasta/local", "/canasta/learn/1", "/canasta/rules"])
      expect(playlistFor(path)).toBe("canasta");
    expect(playlistFor("/mahjong/play")).toBe("mahjong");
    expect(playlistFor("/play/abc")).toBeNull(); // a link: its page hasn't said which game yet
    nameTable("canasta");
    expect(playlistFor("/play/abc")).toBe("canasta");
    expect(playlistFor("/")).toBe("menu");
    expect(playlistFor("/settings")).toBe("menu");
  });

  it("goes around the game's playlist from a song of its own, and on when coming back", async () => {
    const { setPlaylist, startMusic, PLAYLISTS } = await freshAudio();
    const files = PLAYLISTS.calm.map((s) => s.file);
    const first = PLAYLISTS.calm.findIndex((s) => s.game === "mahjong");
    const at = (i: number) => files[(first + i) % files.length];
    setPlaylist("mahjong");
    await startMusic();
    const [player] = FakeAudio.made;
    for (let i = 0; i < files.length; i++) player.listeners.ended();
    expect(player.loaded).toEqual([...files.keys()].map(at).concat(at(0)));
    setPlaylist("menu");
    expect(player.src).toBe(PLAYLISTS.lounge[0].file);
    setPlaylist("mahjong");
    expect(player.src).toBe(at(1));
    const loaded = player.loaded.length;
    setPlaylist("mahjong"); // from its home to its table: nothing changes
    setPlaylist("palabras"); // nor in another game with the same playlist
    setPlaylist(null);
    expect(player.loaded).toHaveLength(loaded);
    expect(FakeAudio.made).toHaveLength(1);
  });

  it("fetches nothing while it is off, and picks up when it is on", async () => {
    const { setPlaylist, startMusic, syncMusicVolume, updateProfile } = await freshAudio();
    updateProfile({ muted: true });
    setPlaylist("mahjong");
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
    const { setPlaylist, startMusic, PLAYLISTS } = await freshAudio();
    setPlaylist("mahjong");
    await startMusic();
    const [player] = FakeAudio.made;
    FakeAudio.allowed = false; // no song ever gets to sound
    for (let i = 0; i < 20; i++) player.listeners.error();
    expect(player.loaded).toHaveLength(PLAYLISTS.calm.length);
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

  describe("the player's choices", () => {
    /** At mahjong, whose playlist is left with three songs: the first one is playing. */
    async function atMahjong() {
      const audio = await freshAudio();
      const { PLAYLISTS, turnSongs } = audio;
      const mahjong = PLAYLISTS.calm.filter((s) => s.game === "mahjong");
      turnSongs(
        PLAYLISTS.calm.filter((s) => s.game !== "mahjong"),
        false,
      );
      audio.setPlaylist("mahjong");
      await audio.startMusic();
      const [player] = FakeAudio.made;
      return { ...audio, player, mahjong };
    }

    it("leaves out the songs turned off, and stops one that is playing", async () => {
      const { player, mahjong, chooseSongs, nowPlaying } = await atMahjong();
      chooseSongs([mahjong[1]], false);
      expect(player.src).toBe(mahjong[0].file); // another one: what sounds goes on
      player.listeners.ended();
      expect(player.src).toBe(mahjong[2].file);
      chooseSongs([mahjong[2]], false);
      expect(player.src).toBe(mahjong[0].file);
      chooseSongs([mahjong[0]], false); // none left: silence
      expect(player.paused).toBe(true);
      expect(nowPlaying).toMatchObject({ song: null, playing: false });
      chooseSongs([mahjong[1]], true);
      expect(player.src).toBe(mahjong[1].file);
      expect(nowPlaying).toMatchObject({ song: mahjong[1], playing: true });
    });

    it("plays the chosen playlist wherever the player goes, until each game has its own", async () => {
      const { player, mahjong, prefer, setPlaylist, playPlaylist, profile, PLAYLISTS } =
        await atMahjong();
      playPlaylist("calm"); // what sounds is in it: it goes on
      expect(player.loaded).toEqual([mahjong[0].file]);
      playPlaylist("tango");
      expect(profile.playlist.pick).toBe("tango");
      const [one, two] = PLAYLISTS.tango;
      expect(player.src).toBe(one.file);
      for (const page of ["mahjong", "menu", "escoba"]) setPlaylist(page);
      expect(player.src).toBe(one.file);
      player.listeners.ended();
      expect(player.src).toBe(two.file);
      prefer({ pick: null });
      setPlaylist("escoba");
      expect(PLAYLISTS.mediterranean.map((s) => s.file)).toContain(player.src);
      prefer({ pick: "a playlist that is gone" });
      setPlaylist("truco");
      expect(PLAYLISTS.tango.map((s) => s.file)).toContain(player.src);
    });

    it("lets the song finish when the choice is undone on the list", async () => {
      const { player, prefer, setPlaylist, browseSongs, playPlaylist, PLAYLISTS } =
        await atMahjong();
      const close = browseSongs();
      playPlaylist("tango");
      prefer({ pick: null });
      setPlaylist("mahjong");
      expect(player.src).toBe(PLAYLISTS.tango[0].file);
      close();
      player.listeners.ended();
      expect(PLAYLISTS.calm.map((s) => s.file)).toContain(player.src);
    });

    it("plays everything at random with one press, and something else with another", async () => {
      const { player, playAtRandom, setPlaylist, profile, chooseSongs, ALL_SONGS, PLAYLISTS } =
        await atMahjong();
      vi.mocked(Math.random).mockReturnValue(0.99);
      playAtRandom();
      expect(profile.playlist).toMatchObject({ pick: "all", shuffle: true });
      expect(player.src).toBe(ALL_SONGS.at(-1)!.file);
      playAtRandom();
      expect(player.src).toBe(ALL_SONGS.at(-2)!.file);
      setPlaylist("escoba");
      expect(player.src).toBe(ALL_SONGS.at(-2)!.file);
      chooseSongs(PLAYLISTS.lounge, false);
      expect(player.src).toBe(PLAYLISTS.calm.at(-1)!.file);
    });

    it("plays a chosen song, then more of its style while the list is open", async () => {
      const { player, mahjong, browseSongs, playSong, setPlaylist, PLAYLISTS } = await atMahjong();
      const [one, two] = PLAYLISTS.mediterranean;
      const close = browseSongs();
      playSong(one);
      player.listeners.ended();
      expect(player.src).toBe(two.file);
      close(); // back at the table: this one ends, and the game's go on
      player.listeners.ended();
      expect(player.src).toBe(mahjong[1].file);
      playSong(one);
      setPlaylist("truco");
      expect(PLAYLISTS.tango.map((s) => s.file)).toContain(player.src);
    });

    it("skips both ways", async () => {
      const { player, mahjong, skipSong } = await atMahjong();
      skipSong(1);
      expect(player.src).toBe(mahjong[1].file);
      skipSong(-1);
      skipSong(-1);
      expect(player.src).toBe(mahjong[2].file);
    });

    it("shuffles without repeating until all were heard, and goes back", async () => {
      const { player, mahjong, prefer, skipSong } = await atMahjong();
      vi.mocked(Math.random).mockReturnValue(0.99);
      prefer({ shuffle: true });
      skipSong(1);
      skipSong(1);
      expect(player.loaded).toEqual([mahjong[0], mahjong[2], mahjong[1]].map((s) => s.file));
      skipSong(-1);
      expect(player.src).toBe(mahjong[2].file);
      for (let i = 0; i < 6; i++) {
        const was = player.src;
        skipSong(1);
        expect(player.src).not.toBe(was);
      }
    });

    it("repeats the song when asked to", async () => {
      const { player, mahjong, prefer } = await atMahjong();
      prefer({ repeat: true });
      player.paused = true;
      player.listeners.ended();
      expect(player.loaded).toEqual([mahjong[0].file]);
      expect(player.paused).toBe(false);
      player.listeners.error(); // unless it can't be played
      expect(player.src).toBe(mahjong[1].file);
    });

    it("stays paused until the player, or another game's music, starts it", async () => {
      const { player, togglePlaying, syncMusicVolume, startMusic, setPlaylist } = await atMahjong();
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
      const { playSong, setPlaylist, updateProfile, profile, PLAYLISTS } = await freshAudio();
      updateProfile({ muted: true, musicVolume: 0 });
      setPlaylist("menu");
      playSong(PLAYLISTS.tango[0]);
      expect(profile).toMatchObject({ muted: false, musicVolume: 0.4 });
      expect(FakeAudio.made[0]).toMatchObject({ paused: false, volume: 0.4 });
      expect(FakeAudio.made[0].src).toBe(PLAYLISTS.tango[0].file);
    });
  });
});
