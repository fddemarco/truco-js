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

export type Sfx = "card" | "shuffle" | "turn";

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

export const play = (name: Sfx): void => playFile(src(name));

/** Any sound file, at the effects' volume. */
export function playFile(file: string): void {
  const v = volume(profile.sfxVolume);
  if (!v || typeof Audio === "undefined") return;
  try {
    const audio = new Audio(file);
    audio.volume = v;
    audio.play().catch(() => {}); // missing file or not allowed yet: stay silent
  } catch {
    // no audio support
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
  if (audible() && !held) music.play().catch(() => {});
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
  audio.volume = volume(profile.musicVolume);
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
  if (typeof Audio === "undefined" || !nowPlaying.song || !audible() || held) return false;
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
  music.volume = v;
  if (!v) music.pause();
  else if (music.paused && !held && untrack(() => nowPlaying.song)) music.play().catch(() => {});
}

/**
 * Silence while the app is behind another one, or the phone is locked; then it goes on. A browser's
 * tab keeps playing, as people expect of one. Returns what undoes it.
 */
export function quietWhenHidden(): () => void {
  let sounding = false;
  const change = () => {
    if (!document.hidden) return void (sounding && music?.play().catch(() => {}));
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
    if (audible() && !held) music?.play().catch(() => {});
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
  start().volume = volume(profile.musicVolume);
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
