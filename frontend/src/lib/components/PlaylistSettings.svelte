<script lang="ts">
  import { slide } from "svelte/transition";
  import {
    browseSongs,
    chooseSongs,
    nowPlaying,
    playSong,
    skipSong,
    togglePlaying,
  } from "$lib/audio.svelte";
  import { t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";
  import { profile, updateProfile, type PlaylistPrefs } from "$lib/profile.svelte";
  import { ALL_SONGS, isOn, SONG_GROUPS, type Song } from "$lib/songs";
  import Icon from "./Icon.svelte";

  /**
   * The app's jukebox: what sounds now with its buttons, whether each game plays its own songs or
   * the ticked ones play everywhere, and every song by game, to tick or to hear. A game is folded
   * until it is opened; the one that sounds starts open.
   */
  const groups = $derived(
    SONG_GROUPS.map((g) => ({
      ...g,
      name: g.name || t("playlist.menus"),
      on: g.songs.filter(isOn).length,
    })),
  );
  const count = $derived(groups.reduce((sum, g) => sum + g.on, 0));
  const groupOf = (song: Song | null) =>
    SONG_GROUPS.findIndex((g) => song && g.songs.includes(song));
  const current = $derived(groups[groupOf(nowPlaying.song)]);

  let open = $state<Record<number, boolean>>({ [groupOf(nowPlaying.song)]: true });

  $effect(browseSongs);

  const prefer = (change: Partial<PlaylistPrefs>) =>
    updateProfile({ playlist: { ...profile.playlist, ...change } });

  const MODES = [
    [false, "game"],
    [true, "everywhere"],
  ] as const;
  const press = (song: Song) => (nowPlaying.song === song ? togglePlaying() : playSong(song));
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

<div class="space-y-4">
  <!-- It stays at the top while the songs scroll under it. -->
  <section
    class="bar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-slate-200 px-3 py-2 shadow-sm"
    aria-label={t("playlist.controls")}
  >
    <p class="min-w-0 flex-1 basis-40" data-testid="now-playing">
      <span class="block truncate font-semibold">
        {nowPlaying.song?.title ?? t("playlist.nothing")}
      </span>
      <span class="block truncate text-sm text-slate-600">{current?.name ?? " "}</span>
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

  <div class="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("playlist.what")}>
    {#each MODES as [everywhere, name] (name)}
      {@const on = profile.playlist.everywhere === everywhere}
      <button
        type="button"
        role="radio"
        aria-checked={on}
        class="rounded-xl border-2 p-3 text-left transition {on
          ? 'border-indigo-500 bg-indigo-50'
          : 'border-slate-200 hover:border-slate-300'}"
        onclick={() => prefer({ everywhere })}
      >
        <span class="block font-semibold">{t(`playlist.${name}`)}</span>
        <span class="block text-xs text-slate-600">{t(`playlist.${name}Hint`)}</span>
      </button>
    {/each}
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

  <ul class="divide-y divide-slate-200 rounded-xl border border-slate-200">
    {#each groups as group, i (group.game)}
      <li>
        <div class="flex items-center">
          <label class="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              class="h-5 w-5 accent-indigo-600"
              aria-label={t("playlist.includeGame", { game: group.name })}
              checked={group.on === group.songs.length}
              indeterminate={group.on > 0 && group.on < group.songs.length}
              onchange={(e) => chooseSongs(group.songs, e.currentTarget.checked)}
            />
          </label>
          <button
            type="button"
            class="flex min-h-12 min-w-0 flex-1 items-center gap-2 pr-3 text-left"
            aria-expanded={!!open[i]}
            onclick={() => (open[i] = !open[i])}
          >
            <span class="min-w-0 flex-1 font-semibold">{group.name}</span>
            <span class="text-sm text-slate-600 tabular-nums">
              {group.on ? `${group.on}/${group.songs.length}` : t("playlist.silent")}
            </span>
            <Icon
              name="chevronRight"
              class="h-4 w-4 shrink-0 text-slate-400 transition {open[i] ? 'rotate-90' : ''}"
            />
          </button>
        </div>
        {#if open[i]}
          <ul class="pb-2 pl-6" transition:slide={{ duration: still() ? 0 : 150 }}>
            {#each group.songs as song (song.file)}
              {@const on = isOn(song)}
              {@const here = nowPlaying.song === song}
              <li class="flex items-center">
                <label class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
                  <input
                    type="checkbox"
                    class="h-5 w-5 accent-indigo-600"
                    aria-label={t("playlist.include", { song: song.title })}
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
                    : t("playlist.playSong", { song: song.title })}
                  aria-current={here || undefined}
                  onclick={() => press(song)}
                >
                  <span class="min-w-0 flex-1 truncate">{song.title}</span>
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
    background: #3a2312;
  }
</style>
