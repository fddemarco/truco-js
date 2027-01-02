/**
 * Every song of the app, by the game it was written for and by its style of music. Each style is
 * a playlist, and each game says which one plays in it. A game's songs register themselves
 * (`lib/<game>/music.ts`, docs/adding-a-game.md); the menus' are here. What the player turned off
 * is in the profile, so a new song is on for everyone. `audio.svelte.ts` plays them and
 * PlaylistSettings lists them.
 */
import type { Label } from "$lib/i18n.svelte";
import { byGame } from "$lib/byGame";
import { GAMES } from "$lib/games";
import { profile, updateProfile } from "$lib/profile.svelte";

/** The styles, in the order the player sees them; their names are `playlist.<style>`. */
export const CATEGORIES = [
  "tango",
  "folklore",
  "carnival",
  "tropical",
  "jazz",
  "mediterranean",
  "world",
  "soundtrack",
  "calm",
  "lounge",
] as const;
export type Category = (typeof CATEGORIES)[number];
/** The playlist with every song. */
export const ALL = "all";
export type PlaylistId = Category | typeof ALL;

interface NamedSong {
  /** What it is called, the same in every language: a song's name, not a move of the game. */
  title: Label;
  category: Category;
  file: string;
}
export interface Song extends NamedSong {
  /** The game it was written for; null for the menus'. */
  game: string | null;
}
/** What a game's `music.ts` exports. */
export interface GameMusic {
  /** What plays in it unless the player chooses another playlist. */
  playlist: Category;
  songs: readonly NamedSong[];
}

const music = byGame(
  import.meta.glob<GameMusic>("./*/music.ts", { eager: true, import: "default" }),
);

/** What plays in the menus and the settings. */
const LOUNGE: readonly Song[] = [
  { title: { es: "Puertas abiertas", en: "Open Doors" }, file: "/audio/menu-1.ogg" },
  { title: { es: "Luces bajas", en: "Low Lights" }, file: "/audio/menu-2.ogg" },
  { title: { es: "La última ronda", en: "The Last Round" }, file: "/audio/menu-3.ogg" },
  { title: { es: "Trastienda", en: "Back Room" }, file: "/audio/settings.ogg" },
].map((s) => ({ ...s, category: "lounge", game: null }));

const written: readonly Song[] = [
  ...GAMES.filter((g) => g.href).flatMap(({ id }) =>
    (music[id]?.songs ?? []).map((s) => ({ ...s, game: id })),
  ),
  ...LOUNGE,
];
const inStyle = (category: Category) => written.filter((s) => s.category === category);

export const ALL_SONGS: readonly Song[] = CATEGORIES.flatMap(inStyle);
export const PLAYLISTS = Object.fromEntries([
  [ALL, ALL_SONGS],
  ...CATEGORIES.map((c) => [c, inStyle(c)]),
]) as Readonly<Record<PlaylistId, readonly Song[]>>;

/** The playlist of a game, or the menus'; undefined for a game without music. */
export const playlistOf = (game: string | null): Category | undefined =>
  game === null ? "lounge" : music[game]?.playlist;

export const isPlaylist = (id: string | null): id is PlaylistId => !!id && id in PLAYLISTS;

export const isOn = (song: Song): boolean => !profile.playlist.off.includes(song.file);

/** Turn songs on or off. What is stored is only what is off, and only songs that exist. */
export function turnSongs(songs: readonly Song[], on: boolean): void {
  const changed = new Set(songs.map((s) => s.file));
  const off = ALL_SONGS.filter((s) => (changed.has(s.file) ? !on : !isOn(s))).map((s) => s.file);
  updateProfile({ playlist: { ...profile.playlist, off } });
}
