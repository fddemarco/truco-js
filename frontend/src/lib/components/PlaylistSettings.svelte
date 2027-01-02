<script lang="ts">
  import { slide } from "svelte/transition";
  import {
    browseSongs,
    chooseSongs,
    nowPlaying,
    playAtRandom,
    playPlaylist,
    playSong,
    skipSong,
    togglePlaying,
  } from "$lib/audio.svelte";
  import { GAMES, nameOfGame } from "$lib/games";
  import { inLocale, t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";
  import { profile, updateProfile, type PlaylistPrefs } from "$lib/profile.svelte";
  import {
    ALL,
    ALL_SONGS,
    CATEGORIES,
    isOn,
    playlistOf,
    PLAYLISTS,
    type Category,
    type Song,
  } from "$lib/songs";
  import Icon from "./Icon.svelte";

  /**
   * The app's jukebox: what sounds now with its buttons, whether each game plays its own playlist
   * or all the music plays at random, and a playlist per style, to play in the whole app or to
   * open: its songs can be ticked or heard. The one that sounds starts open.
   */
  const pick = $derived(profile.playlist.pick);
  const lists = $derived(
    CATEGORIES.map((id) => ({
      id,
      name: t(`playlist.${id}`),
      songs: PLAYLISTS[id],
      on: PLAYLISTS[id].filter(isOn).length,
      /** Where it plays when each game has its own. */
      games:
        id === playlistOf(null)
          ? t("playlist.menus")
          : GAMES.filter((g) => g.href && playlistOf(g.id) === id)
              .map((g) => g.name)
              .join(", "),
    })),
  );
  const count = $derived(lists.reduce((sum, l) => sum + l.on, 0));

  let open = $state<Partial<Record<Category, boolean>>>(
    nowPlaying.song ? { [nowPlaying.song.category]: true } : {},
  );

  $effect(browseSongs);

  const prefer = (change: Partial<PlaylistPrefs>) =>
    updateProfile({ playlist: { ...profile.playlist, ...change } });

  /** The game a song was written for, beside its name. */
  const from = (song: Song) => (song.game ? nameOfGame(song.game) : "");
  const press = (song: Song) => (nowPlaying.song === song ? togglePlaying() : playSong(song));
  const sounding = (id: Category) => pick === id && nowPlaying.playing;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
</script>

{#snippet control(name: IconName, label: string, onclick: () => void, pressed?: boolean)}
  <button
    type="button"
    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition {pressed
      ? 'bg-indigo-100 text-indigo-700'
      : 'text-slate-600 hover:bg-slate-100'}"
    aria-label={label}
    title={label}
    aria-pressed={pressed}
    {onclick}
  >
    <Icon {name} />
  </button>
{/snippet}

{#snippet mode(icon: IconName, name: "auto" | "random", on: boolean, onclick: () => void)}
  <button
    type="button"
    aria-pressed={on}
    class="flex flex-col items-start rounded-xl border-2 p-3 text-left transition {on
      ? 'border-indigo-500 bg-indigo-50'
      : 'border-slate-200 hover:border-slate-300'}"
    {onclick}
  >
    <span class="flex items-center gap-2 font-semibold">
      <Icon name={icon} class="h-5 w-5 shrink-0" />
      {t(`playlist.${name}`)}
    </span>
    <span class="mt-1 block text-xs text-slate-600">{t(`playlist.${name}Hint`)}</span>
  </button>
{/snippet}

<div class="space-y-4">
  <!-- It stays at the top while the songs scroll under it. -->
  <section
    class="bar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-slate-200 px-3 py-2 shadow-sm"
    aria-label={t("playlist.controls")}
  >
    <p class="min-w-0 flex-1 basis-40" data-testid="now-playing">
      <span class="block truncate font-semibold">
        {nowPlaying.song ? inLocale(nowPlaying.song.title) : t("playlist.nothing")}
      </span>
      <span class="block truncate text-sm text-slate-600">
        {nowPlaying.song ? t(`playlist.${nowPlaying.song.category}`) : ""}
      </span>
    </p>
    <div class="flex w-full items-center justify-between sm:w-auto">
      {@render control(
        "shuffle",
        t("playlist.shuffle"),
        () => prefer({ shuffle: !profile.playlist.shuffle }),
        profile.playlist.shuffle,
      )}
      {@render control("previous", t("playlist.previous"), () => skipSong(-1))}
      <button
        type="button"
        class="btn-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
        aria-label={t(nowPlaying.playing ? "playlist.pause" : "playlist.play")}
        onclick={togglePlaying}
      >
        <Icon name={nowPlaying.playing ? "pause" : "play"} />
      </button>
      {@render control("next", t("playlist.next"), () => skipSong(1))}
      {@render control(
        "repeat",
        t("playlist.repeat"),
        () => prefer({ repeat: !profile.playlist.repeat }),
        profile.playlist.repeat,
      )}
    </div>
  </section>

  <div class="grid grid-cols-2 gap-2" role="group" aria-label={t("playlist.what")}>
    {@render mode("cards", "auto", pick === null, () => prefer({ pick: null }))}
    {@render mode("shuffle", "random", pick === ALL, playAtRandom)}
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2">
    <p class="text-sm font-semibold" aria-live="polite">
      {t("playlist.count", { on: count, all: ALL_SONGS.length })}
    </p>
    <div class="flex gap-2">
      <button
        type="button"
        class="btn min-h-11"
        disabled={count === ALL_SONGS.length}
        onclick={() => chooseSongs(ALL_SONGS, true)}>{t("playlist.all")}</button
      >
      <button
        type="button"
        class="btn min-h-11"
        disabled={count === 0}
        onclick={() => chooseSongs(ALL_SONGS, false)}>{t("playlist.none")}</button
      >
    </div>
  </div>

  <ul class="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
    {#each lists as list (list.id)}
      <li>
        <div class="flex items-center pr-2 {pick === list.id ? 'bg-indigo-50' : ''}">
          <label class="flex h-14 w-12 shrink-0 cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              class="h-5 w-5 accent-indigo-600"
              aria-label={t("playlist.includeAll", { playlist: list.name })}
              checked={list.on === list.songs.length}
              indeterminate={list.on > 0 && list.on < list.songs.length}
              onchange={(e) => chooseSongs(list.songs, e.currentTarget.checked)}
            />
          </label>
          <button
            type="button"
            class="flex min-h-14 min-w-0 flex-1 items-center gap-2 pr-2 text-left"
            aria-expanded={!!open[list.id]}
            onclick={() => (open[list.id] = !open[list.id])}
          >
            <span class="min-w-0 flex-1">
              <span class="block font-semibold">{list.name}</span>
              <span class="block truncate text-xs text-slate-600">{list.games}</span>
            </span>
            <span class="shrink-0 text-sm text-slate-600 tabular-nums">
              {list.on ? `${list.on}/${list.songs.length}` : t("playlist.silent")}
            </span>
            <Icon
              name="chevronRight"
              class="h-4 w-4 shrink-0 text-slate-400 transition {open[list.id] ? 'rotate-90' : ''}"
            />
          </button>
          <button
            type="button"
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition disabled:opacity-40 {pick ===
            list.id
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}"
            aria-label={sounding(list.id)
              ? t("playlist.pause")
              : t("playlist.playList", { playlist: list.name })}
            aria-pressed={pick === list.id}
            disabled={!list.on}
            onclick={() => (sounding(list.id) ? togglePlaying() : playPlaylist(list.id))}
          >
            <Icon name={sounding(list.id) ? "pause" : "play"} class="h-4 w-4" />
          </button>
        </div>
        {#if open[list.id]}
          <ul class="pb-2 pl-6" transition:slide={{ duration: still() ? 0 : 150 }}>
            {#each list.songs as song (song.file)}
              {@const on = isOn(song)}
              {@const here = nowPlaying.song === song}
              <li class="flex items-center">
                <label class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
                  <input
                    type="checkbox"
                    class="h-5 w-5 accent-indigo-600"
                    aria-label={t("playlist.include", { song: inLocale(song.title) })}
                    checked={on}
                    onchange={(e) => chooseSongs([song], e.currentTarget.checked)}
                  />
                </label>
                <button
                  type="button"
                  class="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-slate-100 {here
                    ? 'font-semibold text-indigo-700'
                    : on
                      ? ''
                      : 'text-slate-500'}"
                  aria-label={here && nowPlaying.playing
                    ? t("playlist.pause")
                    : t("playlist.playSong", { song: inLocale(song.title) })}
                  aria-current={here || undefined}
                  onclick={() => press(song)}
                >
                  <span class="min-w-0 flex-1 truncate">{inLocale(song.title)}</span>
                  <span class="shrink-0 text-xs font-normal text-slate-500">{from(song)}</span>
                  <Icon
                    name={here && nowPlaying.playing ? "pause" : "play"}
                    class="h-4 w-4 shrink-0 {here ? '' : 'text-slate-400'}"
                  />
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ul>
</div>

<style>
  /* Opaque in both palettes: the songs pass under it. */
  .bar {
    background: #fff;
  }
  :global(.theme-table) .bar {
    background: var(--panel-solid);
  }
</style>
