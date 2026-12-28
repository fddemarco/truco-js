<script lang="ts">
  import { onMount } from "svelte";
  import type { Marker } from "$lib/api/client";
  import { shownElo } from "$lib/elo";
  import { i18n, t } from "$lib/i18n.svelte";
  import MarkerBadge from "./MarkerBadge.svelte";
  import MarkerPicker from "./MarkerPicker.svelte";
  import {
    daysLeft,
    DEFAULT_CORE,
    DEFAULT_LAYER,
    deleteTeamBot,
    loadTeamBots,
    saveTeamBot,
    coreMarker,
    TEAM_CORES,
    TEAM_LAYERS,
    teamKey,
    teamRating,
    type SavedTeamBot,
  } from "$lib/bots/teams";

  // The bot builder for 2 v 2 and 3 v 3: a core (how a seat plays its cards and cantos) and a
  // seña layer (what it tells its partners and how it reads them). Saved in this browser only,
  // and forgotten 30 days after the last save.
  let { onChange }: { onChange?: () => void } = $props();

  let saved = $state<SavedTeamBot[]>([]);
  let editor = $state<{
    id?: string;
    name: string;
    core: string;
    layer: string;
    marker: Marker | null;
  } | null>(null);
  const core = $derived(TEAM_CORES.find((c) => c.key === editor?.core));
  const layer = $derived(TEAM_LAYERS.find((l) => l.key === editor?.layer));

  onMount(() => (saved = loadTeamBots()));

  function label(key: string, options: typeof TEAM_CORES): string {
    return options.find((o) => o.key === key)?.label[i18n.locale] ?? key;
  }

  function nameFor(c: string, l: string): string {
    return `${label(c, TEAM_CORES)} · ${label(l, TEAM_LAYERS)}`;
  }

  /** A combination's Elo in 2 v 2 and 3 v 3. */
  function elos(core: string, layer: string): string {
    const key = teamKey(core, layer);
    const p = shownElo(teamRating(key, "parejas")?.elo);
    const r = shownElo(teamRating(key, "redonda")?.elo);
    return p && r ? t("teamBots.elo", { parejas: p, redonda: r }) : "";
  }

  function save(e: SubmitEvent) {
    e.preventDefault();
    if (!editor) return;
    saveTeamBot({ ...editor, name: editor.name.trim() || nameFor(editor.core, editor.layer) });
    saved = loadTeamBots();
    editor = null;
    onChange?.();
  }

  function remove(bot: SavedTeamBot) {
    if (!confirm(t("bots.confirmDelete", { name: bot.name }))) return;
    deleteTeamBot(bot.id);
    saved = loadTeamBots();
    onChange?.();
  }
</script>

<div class="space-y-6">
  <div class="flex items-start justify-between gap-4">
    <p class="text-sm text-slate-600">{t("teamBots.intro")}</p>
    {#if !editor}
      <button
        class="btn btn-primary shrink-0"
        onclick={() =>
          (editor = { name: "", core: DEFAULT_CORE, layer: DEFAULT_LAYER, marker: null })}
      >
        + {t("bots.new")}
      </button>
    {/if}
  </div>

  {#if editor}
    <form
      class="space-y-4 rounded-xl border-2 border-indigo-200 bg-indigo-50/40 p-4"
      onsubmit={save}
      aria-label={t("teamBots.builder")}
    >
      <label class="block text-sm">
        <span class="mb-1 block font-semibold">{t("bots.name")}</span>
        <input
          class="input w-full"
          name="team-bot-name"
          maxlength="40"
          placeholder={nameFor(editor.core, editor.layer)}
          bind:value={editor.name}
        />
      </label>
      <label class="block text-sm">
        <span class="mb-1 block font-semibold">{t("teamBots.core")}</span>
        <select class="input w-full" name="team-bot-core" bind:value={editor.core}>
          {#each TEAM_CORES as c (c.key)}
            <option value={c.key}>{c.label[i18n.locale]}</option>
          {/each}
        </select>
        {#if core}<span class="mt-1 block text-xs text-slate-600">{core.hint[i18n.locale]}</span
          >{/if}
      </label>
      <label class="block text-sm">
        <span class="mb-1 block font-semibold">{t("teamBots.layer")}</span>
        <select class="input w-full" name="team-bot-layer" bind:value={editor.layer}>
          {#each TEAM_LAYERS as l (l.key)}
            <option value={l.key}>{l.label[i18n.locale]}</option>
          {/each}
        </select>
        {#if layer}<span class="mt-1 block text-xs text-slate-600">{layer.hint[i18n.locale]}</span
          >{/if}
      </label>
      <p class="text-sm font-semibold" data-testid="builder-elo">
        {elos(editor.core, editor.layer)}
      </p>
      <div class="text-sm">
        <p class="mb-1 font-semibold">{t("markers.title")}</p>
        <p class="mb-2 text-xs text-slate-600">{t("markers.hint")}</p>
        <MarkerPicker value={editor.marker} onChange={(m) => editor && (editor.marker = m)} />
      </div>
      <div class="flex gap-2">
        <button class="btn btn-primary" type="submit">{t("bots.save")}</button>
        <button class="btn" type="button" onclick={() => (editor = null)}>{t("bots.cancel")}</button
        >
      </div>
    </form>
  {/if}

  <section>
    <h2 class="mb-2 font-semibold">{t("bots.saved")}</h2>
    {#if saved.length}
      <ul class="grid gap-3 sm:grid-cols-2">
        {#each saved as bot (bot.id)}
          <li class="flex gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <!-- a team bot's picture: the bot badge, with its marker on top -->
            <div class="relative h-14 w-14 shrink-0">
              <img src="/ui/bot.svg" alt="" class="h-14 w-14" />
              <MarkerBadge marker={bot.marker ?? (coreMarker(bot.core) as Marker | null)} />
            </div>
            <div class="min-w-0 flex-1 space-y-2">
              <div>
                <p class="font-semibold">{bot.name}</p>
                <p class="text-xs text-slate-600">{nameFor(bot.core, bot.layer)}</p>
                <p class="text-xs font-semibold text-slate-700">{elos(bot.core, bot.layer)}</p>
                <p class="text-xs text-slate-500">
                  {t("teamBots.expires", { days: daysLeft(bot) })}
                </p>
              </div>
              <div class="flex gap-2">
                <button
                  class="btn"
                  type="button"
                  onclick={() =>
                    (editor = {
                      id: bot.id,
                      name: bot.name,
                      core: bot.core,
                      layer: bot.layer,
                      marker: bot.marker ?? null,
                    })}>{t("teamBots.edit")}</button
                >
                <button class="btn" type="button" onclick={() => remove(bot)}
                  >{t("bots.delete")}</button
                >
              </div>
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="text-sm text-slate-600">{t("teamBots.none")}</p>
    {/if}
  </section>
</div>
