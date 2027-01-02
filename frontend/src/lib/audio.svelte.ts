/**
 * Music and sound effects with plain <audio> elements. Volumes and mute come from the profile;
 * a missing file just stays silent. Browsers only allow sound after the user interacts, so the
 * music tries to start on load and again on each click or key press until it plays.
 *
 * Songs play by playlist, one per style of music ($lib/songs). Each game has the one that suits
 * it, heard in its whole section (home, setup, lessons, rules and table), so that nothing changes
 * or downloads as a table opens; the hub and the settings have theirs. The player may choose one
 * for the whole app instead, or every song, and turn songs off (PlaylistSettings). One song is
 * fetched at a time, when its turn comes, and none while the music is off
 * (docs/ui-decisions/2026-12-24-the-playlist-is-a-jukebox.md).
 */
import { untrack } from "svelte";
import { gameAt } from "$lib/look/look.svelte";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import {
  ALL,
  isOn,
  isPlaylist,
  playlistOf,
  PLAYLISTS,
  turnSongs,
  type PlaylistId,
  type Song,
} from "$lib/songs";

export type Sfx = "card" | "shuffle" | "capture" | "sweep" | "cut" | "win" | "lose";

/**
 * Whose music a page has: its game's id, or "menu". Null at a table that hasn't said its game
 * yet: whatever is playing goes on.
 */
export function playlistFor(path: string): string | null {
  const game = gameAt(path);
  if (game && playlistOf(game)) return game;
  return path.startsWith("/play/") ? null : "menu";
}
const src = (name: Sfx) => `/audio/${name}.ogg`;

/** The sound a move makes, if any. */
export function sfxFor(kind: string): Sfx | null {
  switch (kind) {
    case "jugar":
      return "card";
    default:
      return null;
  }
}

const volume = (level: number) => (profile.muted ? 0 : level);

/** How loud an effect is now, from 0 (off) to 1. */
export const effectsVolume = (): number => volume(profile.sfxVolume);

export const play = (name: Sfx): void => void playFile(src(name));

/** Any sound file, at the effects' volume; `rate` makes it faster and higher. What it gives stops it. */
export function playFile(file: string, rate = 1): () => void {
  const v = volume(profile.sfxVolume);
  if (!v || typeof Audio === "undefined") return () => {};
  try {
    const audio = new Audio(file);
    audio.volume = v;
    if (rate !== 1) Object.assign(audio, { preservesPitch: false, playbackRate: rate });
    audio.play().catch(() => {}); // missing file or not allowed yet: stay silent
    return () => audio.pause();
  } catch {
    return () => {}; // no audio support
  }
}

/** What sounds now, for the playlist's bar. `song` is null when nothing is left on. */
class NowPlaying {
  song = $state.raw<Song | null>(null);
  playing = $state(false);
}
export const nowPlaying = new NowPlaying();

let music: HTMLAudioElement | null = null;
/** The page's playlist, or the player's choice. */
let playlist: PlaylistId | null = null;
/** Whether it is the player's choice. */
let chosen = false;
/** The game of the page, whose own songs open its playlist. */
let game: string | null = null;
/** The song each playlist is at: coming back to one goes on with its next. */
const last = new Map<PlaylistId, Song>();
/** Songs already heard in this round of a shuffle, and the ones to go back to. */
const heard = new Set<Song>();
let before: Song[] = [];
/** A song chosen by hand, from outside the playlist. */
let picked = false;
/** Paused by hand: nothing starts it again but the player, or a page with other music. */
let held = false;
/** How many lists of songs are on screen: while one is, a picked song leads to more of its style. */
let browsing = 0;
/** Songs in a row that couldn't be played (offline, a missing file). */
let failed = 0;

const remember = () => {
  if (nowPlaying.song) before = [...before.slice(-49), nowPlaying.song];
};

/** What each scene with music of its own on screen wants (`scoreScene`), the last one in front:
 * only that one sounds, and the songs wait. */
const scenes: { music: string | null; around: string | null }[] = [];
/** How much of the songs is heard, 0 to 1: they fade as a scene comes and goes. */
let share = 1;
let sharing: ReturnType<typeof setInterval> | undefined;

const loud = () => volume(profile.musicVolume) * share;
/** Bring the songs in (1) or out (0). */
function fadeSongs(to: 0 | 1) {
  clearInterval(sharing);
  const from = share;
  let step = 0;
  const finish = () => {
    clearInterval(sharing);
    share = to;
    if (music) music.volume = loud();
    if (!to) music?.pause();
  };
  // Nothing sounds yet, as from one scene straight to the next.
  if (!to && (!share || !music || music.paused)) return finish();
  sharing = setInterval(() => {
    step += 1;
    if (step >= FADE_STEPS) return finish();
    share = from + ((to - from) * step) / FADE_STEPS;
    if (!music) return;
    music.volume = loud();
    // An iPhone ignores a page's volume: better a cut than both musics at once.
    if (!to && Math.abs(music.volume - loud()) > 0.01) finish();
  }, FADE_MS / FADE_STEPS);
}

const audible = () => volume(profile.musicVolume) > 0;
const songsOf = (name: PlaylistId | null) => (name ? PLAYLISTS[name].filter(isOn) : []);
const any = (songs: readonly Song[]) => songs[Math.floor(Math.random() * songs.length)] ?? null;

/** The song after `from` (or before it) that is on; from nowhere, any that the game brought. */
function follow(name: PlaylistId, from: Song | null | undefined, by: 1 | -1): Song | null {
  const on = songsOf(name);
  if (profile.playlist.shuffle) {
    if (by < 0) return before.pop() ?? any(on);
    let fresh = on.filter((s) => !heard.has(s));
    if (!fresh.length) {
      on.forEach((s) => heard.delete(s));
      fresh = on.length > 1 ? on.filter((s) => s !== from) : on;
    }
    return any(fresh);
  }
  const all = PLAYLISTS[name];
  const at = from ? all.indexOf(from) : -1;
  if (at < 0) return any(on.filter((s) => s.game === game)) ?? any(on);
  for (let i = 1; i <= all.length; i++) {
    const song = all[(at + by * i + all.length) % all.length];
    if (isOn(song)) return song;
  }
  return null;
}

function load(song: Song | null) {
  if (song) heard.add(song);
  nowPlaying.song = song;
  if (!music) return; // before the music starts there is nothing to load: startMusic does it
  if (!song) return music.pause();
  music.src = song.file;
  if (audible() && !held && !scenes.length) music.play().catch(() => {});
}

/** Move the playlist to its next song. */
function advance(by: 1 | -1 = 1) {
  if (!playlist) return;
  picked = false;
  const song = follow(playlist, last.get(playlist), by);
  if (song) last.set(playlist, song);
  load(song);
}

/** The playlist the next song comes from: a picked song's style, while the list is on screen. */
const source = () => (picked && browsing && nowPlaying.song ? nowPlaying.song.category : playlist);

function goOn(by: 1 | -1 = 1) {
  const style = source();
  if (style && style !== playlist && songsOf(style).length)
    load(follow(style, nowPlaying.song, by));
  else advance(by);
}

function start(): HTMLAudioElement {
  if (music) return music;
  const audio = new Audio();
  audio.preload = "none"; // nothing is fetched until it plays
  audio.volume = loud();
  audio.addEventListener("ended", () => {
    if (profile.playlist.repeat) return void audio.play().catch(() => {});
    remember();
    goOn();
  });
  audio.addEventListener("playing", () => {
    failed = 0;
    nowPlaying.playing = true;
  });
  audio.addEventListener("pause", () => (nowPlaying.playing = false));
  audio.addEventListener("error", () => {
    nowPlaying.playing = false;
    if (++failed < songsOf(source()).length) goOn();
  });
  if (nowPlaying.song) audio.src = nowPlaying.song.file;
  return (music = audio);
}

/**
 * Switch to a page's music (`playlistFor`); the same playlist keeps playing where it was, from
 * game to game too. With one chosen by the player, pages change nothing. Call it inside an
 * $effect: it follows that choice.
 */
export function setPlaylist(page: string | null): void {
  const { pick } = profile.playlist;
  untrack(() => {
    if (page) game = page === "menu" ? null : page;
    const next = isPlaylist(pick) ? pick : page && playlistOf(game);
    const undone = chosen && !pick;
    chosen = !!pick;
    if (!next || next === playlist) return;
    const { song } = nowPlaying;
    playlist = next;
    failed = 0;
    if (undone && browsing && song) {
      picked = true; // the choice was undone on the playlists' screen: let the song finish
      return;
    }
    if (song && isOn(song) && PLAYLISTS[next].includes(song)) {
      picked = false;
      last.set(next, song); // it goes on from what sounds
      return;
    }
    held = false;
    advance();
  });
}

/**
 * Start the background music; it goes around its playlist. Browsers may refuse sound until the
 * user interacts (and some only count certain gestures), so call it on load and again on every
 * gesture until it resolves true.
 */
export async function startMusic(): Promise<boolean> {
  if (typeof Audio === "undefined" || !nowPlaying.song || !audible() || held || scenes.length)
    return false;
  try {
    await start().play();
    return true;
  } catch {
    return false; // not allowed yet, or no file: the next gesture tries again
  }
}

/**
 * Keep the music in step with the profile (call inside an $effect). Off, it stops rather than
 * play in silence: it costs no data and no work, and iPhones ignore a page's volume.
 */
export function syncMusicVolume(): void {
  const v = volume(profile.musicVolume);
  if (!music) return;
  music.volume = loud();
  if (!v) music.pause();
  else if (music.paused && !held && !scenes.length && untrack(() => nowPlaying.song))
    music.play().catch(() => {});
}

/**
 * Silence while the app is behind another one, or the phone is locked; then it goes on. A browser's
 * tab keeps playing, as people expect of one. Returns what undoes it.
 */
export function quietWhenHidden(): () => void {
  let sounding = false;
  const change = () => {
    if (!document.hidden) return void (sounding && !scenes.length && music?.play().catch(() => {}));
    sounding = !!music && !music.paused;
    music?.pause();
  };
  document.addEventListener("visibilitychange", change);
  return () => document.removeEventListener("visibilitychange", change);
}

/** Silence for something with a sound of its own (the MVP's scene). Returns what ends it. */
export function hushMusic(): () => void {
  if (!music || music.paused) return () => {};
  music.pause();
  return () => {
    if (audible() && !held && !scenes.length) music?.play().catch(() => {});
  };
}

/**
 * One sound that goes round, and gives way to the next by fading. A piece of music gives way to
 * itself too: its recording ends in silence, so its next round comes in before that.
 */
class Loop {
  file: string | null = null;
  #now: HTMLAudioElement | null = null;
  /** The next round, from when it is asked to play until it does. */
  #next: HTMLAudioElement | null = null;
  #fades = new Set<ReturnType<typeof setInterval>>();
  /** Its place in the mix, 0 to 1, and whether its file already goes round without a seam. */
  constructor(
    readonly level: number,
    readonly seamless = false,
  ) {}

  play(file: string | null) {
    if (file !== this.file) {
      this.file = file;
      this.#leave();
      if (file) this.#enter(this.#round(file));
    }
    if (audible() && !document.hidden) Promise.resolve(this.#now?.play()).catch(() => {});
    else this.#now?.pause();
  }
  /** After the settings change, the tab hides or a gesture allows the sound. */
  sync() {
    if (this.#now && !this.#fades.size) this.#now.volume = volume(profile.musicVolume) * this.level;
    this.play(this.file);
  }
  stop() {
    this.file = null;
    this.#leave();
  }
  #round(file: string) {
    const audio = Object.assign(new Audio(file), { loop: true, volume: 0 });
    if (!this.seamless) audio.addEventListener("timeupdate", () => void this.#goRound(audio, file));
    return audio;
  }
  async #goRound(old: HTMLAudioElement, file: string) {
    if (old !== this.#now || old.paused) return;
    // Without a known length (NaN) it isn't near its end: the browser's own loop takes it round.
    if (!(old.duration - old.currentTime <= ROUND_S)) return void (this.#next = null);
    if (this.#next) return;
    const next = (this.#next = this.#round(file));
    try {
      await next.play();
    } catch {
      return; // refused without a gesture (iPhones): the browser's own loop, until the next round
    }
    if (this.#next === next) this.#next = null;
    if (old !== this.#now || old.paused) return next.pause(); // it stopped meanwhile
    this.#leave();
    this.#enter(next);
  }
  #enter(audio: HTMLAudioElement) {
    this.#now = audio;
    this.#fade(audio, () => volume(profile.musicVolume) * this.level);
  }
  #leave() {
    const old = this.#now;
    this.#now = null;
    this.#fades.forEach(clearInterval);
    this.#fades.clear();
    if (old)
      this.#fade(
        old,
        () => 0,
        () => old.pause(),
      );
  }
  #fade(audio: HTMLAudioElement, to: () => number, done = () => {}) {
    const from = audio.volume;
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      audio.volume = Math.min(1, Math.max(0, from + ((to() - from) * step) / FADE_STEPS));
      if (step < FADE_STEPS) return;
      clearInterval(timer);
      this.#fades.delete(timer);
      done();
    }, FADE_MS / FADE_STEPS);
    if (to()) this.#fades.add(timer);
  }
}
const FADE_MS = 1200;
const FADE_STEPS = 24;
/** How long before the end of a piece its next round comes in: the silence that render.ts leaves
 * after the last note (`TAIL`), and a little more, for the two to cross. */
const ROUND_S = 4;

export interface SceneScore {
  /** What sounds from now on: its music, and what is heard around it. The same goes on. */
  play(music: string | null, around: string | null): void;
  stop(): void;
}
const sceneMusic = new Loop(1);
const sceneAround = new Loop(0.8, true);
function playScene() {
  const front = scenes.at(-1);
  sceneMusic.play(front?.music ?? null);
  sceneAround.play(front?.around ?? null);
}
/**
 * The music of something that is told (the story's comics), at the music's volume, in the place
 * of the playlist, which fades out and comes back when it stops. A scene over another is the one
 * heard, and the same piece goes on between them. Call `play` again on each gesture: a browser
 * may refuse the first one.
 */
export function scoreScene(): SceneScore {
  if (typeof Audio === "undefined") return { play() {}, stop() {} };
  const scene: (typeof scenes)[number] = { music: null, around: null };
  if (!scenes.length) fadeSongs(0);
  scenes.push(scene);
  const sync = () => [sceneMusic, sceneAround].forEach((loop) => loop.sync());
  const settings = $effect.root(() => {
    $effect(() => {
      void [profile.muted, profile.musicVolume];
      untrack(sync);
    });
  });
  document.addEventListener("visibilitychange", sync);
  return {
    play(music, around) {
      Object.assign(scene, { music, around });
      playScene();
    },
    stop() {
      settings();
      document.removeEventListener("visibilitychange", sync);
      scenes.splice(scenes.indexOf(scene), 1);
      playScene();
      if (scenes.length) return;
      fadeSongs(1);
      void startMusic();
    },
  };
}

// ---- The playlist's own controls (PlaylistSettings) ----

/** Say that a playlist is on screen; what it returns says that it is gone. */
export function browseSongs(): () => void {
  browsing++;
  return () => void browsing--;
}

/** Pressing play means wanting to hear it: the sound comes back if it was off. */
function wake() {
  held = false;
  failed = 0;
  if (!audible())
    updateProfile({
      muted: false,
      musicVolume: profile.musicVolume || DEFAULT_PROFILE.musicVolume,
    });
  if (typeof Audio === "undefined") return;
  start().volume = loud();
}

/** Play this song now, on or off. */
export function playSong(song: Song): void {
  wake();
  remember();
  picked = !playlist || !PLAYLISTS[playlist].includes(song);
  if (playlist && !picked) last.set(playlist, song);
  load(song);
}

/** Play this playlist in the whole app. A song of it that already sounds goes on. */
export function playPlaylist(id: PlaylistId): void {
  const { song } = nowPlaying;
  updateProfile({ playlist: { ...profile.playlist, pick: id } });
  wake();
  playlist = id;
  chosen = true;
  picked = false;
  if (song && PLAYLISTS[id].includes(song)) {
    last.set(id, song);
    music?.play().catch(() => {});
    return;
  }
  remember();
  advance();
}

/** Any song of the app after another. Pressed again, it goes to another one. */
export function playAtRandom(): void {
  remember();
  updateProfile({ playlist: { ...profile.playlist, pick: ALL, shuffle: true } });
  wake();
  playlist = ALL;
  chosen = true;
  advance();
}

export function togglePlaying(): void {
  if (nowPlaying.playing) {
    held = true;
    music?.pause();
    return;
  }
  wake();
  if (!nowPlaying.song) advance();
  else music?.play().catch(() => {});
}

/** The next song, or the one before. */
export function skipSong(by: 1 | -1): void {
  wake();
  if (by > 0) remember();
  goOn(by);
}

/** Turn songs on or off: one turned off stops sounding, and the first one on starts. */
export function chooseSongs(songs: readonly Song[], on: boolean): void {
  turnSongs(songs, on);
  const { song } = nowPlaying;
  if (song ? !on && songs.includes(song) : songsOf(playlist).length > 0) goOn();
}
