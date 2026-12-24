/**
 * Music and sound effects with plain <audio> elements. Volumes and mute come from the profile;
 * a missing file just stays silent. Browsers only allow sound after the user interacts, so the
 * music tries to start on load and again on each click or key press until it plays.
 *
 * Every game has its own songs, in `lib/<game>/music.ts`, heard in its whole section (home,
 * setup, lessons, rules and table), so that nothing changes or downloads as a table opens. The
 * hub and the settings have theirs. One song is fetched at a time, when its turn comes, and
 * none while the music is off (docs/ui-decisions/2026-12-23-each-game-has-its-music.md).
 */
import { gameAt } from "$lib/look/look.svelte";
import { profile } from "$lib/profile.svelte";

export type Sfx = "card" | "shuffle" | "turn";

/** Each game's songs, by its id: the files that hold them register themselves. */
export const GAME_MUSIC: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  Object.entries(
    import.meta.glob<readonly string[]>("./*/music.ts", { eager: true, import: "default" }),
  ).map(([path, songs]) => [path.split("/")[1], songs]),
);
const PLAYLISTS: Readonly<Record<string, readonly string[]>> = {
  ...GAME_MUSIC,
  menu: ["/audio/menu-1.ogg", "/audio/menu-2.ogg", "/audio/menu-3.ogg"],
  settings: ["/audio/settings.ogg"],
};

/**
 * The music for a page: its game's, the settings' or the menus'. Null at a table that hasn't
 * said its game yet: whatever is playing goes on.
 */
export function playlistFor(path: string): string | null {
  if (path.startsWith("/settings")) return "settings";
  const game = gameAt(path);
  if (game && PLAYLISTS[game]) return game;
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

let music: HTMLAudioElement | null = null;
let playlist: string | null = null;
/** The song each playlist is at: coming back to one goes on with its next. */
const turn = new Map<string, number>();
/** Songs in a row that couldn't be played (offline, a missing file). */
let failed = 0;

const songs = () => (playlist ? PLAYLISTS[playlist] : []);
const audible = () => volume(profile.musicVolume) > 0;

/** Move a playlist to its next song; the first time, to any of them. */
function advance(name: string) {
  const { length } = PLAYLISTS[name];
  const at = turn.get(name);
  turn.set(name, at === undefined ? Math.floor(Math.random() * length) : (at + 1) % length);
}

function load() {
  if (!music || !playlist) return;
  music.src = songs()[turn.get(playlist) ?? 0];
  if (audible()) music.play().catch(() => {});
}

function nextSong() {
  if (!playlist) return;
  advance(playlist);
  load();
}

/** Switch to a page's music; the same playlist keeps playing where it was. */
export function setPlaylist(next: string | null): void {
  if (!next || next === playlist) return;
  playlist = next;
  failed = 0;
  advance(next);
  load(); // before the music starts there is nothing to load: startMusic picks it up
}

/**
 * Start the background music; it goes around its playlist. Browsers may refuse sound until the
 * user interacts (and some only count certain gestures), so call it on load and again on every
 * gesture until it resolves true.
 */
export async function startMusic(): Promise<boolean> {
  if (typeof Audio === "undefined" || !playlist || !audible()) return false;
  if (!music) {
    music = new Audio();
    music.preload = "none"; // nothing is fetched until it plays
    music.volume = volume(profile.musicVolume);
    music.addEventListener("ended", nextSong);
    music.addEventListener("playing", () => (failed = 0));
    music.addEventListener("error", () => {
      if (++failed < songs().length) nextSong();
    });
    music.src = songs()[turn.get(playlist) ?? 0];
  }
  try {
    await music.play();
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
  else if (music.paused) music.play().catch(() => {});
}
