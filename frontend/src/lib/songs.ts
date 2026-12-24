/**
 * Every song of the app, by the game it belongs to, and which of them the player wants to hear.
 * A game's songs register themselves (`lib/<game>/music.ts`, docs/adding-a-game.md); the menus'
 * are here. What the player turned off is in the profile, so a new song is on for everyone.
 * `audio.svelte.ts` plays them and PlaylistSettings lists them.
 */
import { byGame } from "$lib/byGame";
import { GAMES } from "$lib/games";
import { profile, updateProfile } from "$lib/profile.svelte";

export interface Song {
  /** What it is called, the same in every language. */
  title: string;
  file: string;
}

/** Each game's songs, by its id. */
export const GAME_MUSIC: Readonly<Record<string, readonly Song[]>> = byGame(
  import.meta.glob<readonly Song[]>("./*/music.ts", { eager: true, import: "default" }),
);

export const MENU_MUSIC: readonly Song[] = [
  { title: "Entrada", file: "/audio/menu-1.ogg" },
  { title: "Mesa libre", file: "/audio/menu-2.ogg" },
  { title: "Otra ronda", file: "/audio/menu-3.ogg" },
];
export const SETTINGS_MUSIC: readonly Song[] = [
  { title: "Detrás del mostrador", file: "/audio/settings.ogg" },
];

/** The songs as the player sees them, in the hub's order; `game` is null for the menus'. */
export const SONG_GROUPS: readonly { game: string | null; name: string; songs: readonly Song[] }[] =
  [
    ...GAMES.filter((g) => GAME_MUSIC[g.id]).map((g) => ({
      game: g.id,
      name: g.name,
      songs: GAME_MUSIC[g.id],
    })),
    { game: null, name: "", songs: [...MENU_MUSIC, ...SETTINGS_MUSIC] },
  ];
export const ALL_SONGS: readonly Song[] = SONG_GROUPS.flatMap((g) => g.songs);

export const songAt = (file: string | null): Song | null =>
  ALL_SONGS.find((s) => s.file === file) ?? null;

export const isOn = (song: Song): boolean => !profile.playlist.off.includes(song.file);

/** Turn songs on or off. What is stored is only what is off, and only songs that exist. */
export function turnSongs(songs: readonly Song[], on: boolean): void {
  const changed = new Set(songs.map((s) => s.file));
  const off = ALL_SONGS.filter((s) => (changed.has(s.file) ? !on : !isOn(s))).map((s) => s.file);
  updateProfile({ playlist: { ...profile.playlist, off } });
}
