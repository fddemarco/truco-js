<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import type { WayStats } from "./records";
  import { timeText } from "$lib/timeText";

  // The end of a solitario: what it took, this device's records, and another one.
  let {
    ms,
    moves,
    stats,
    onAgain,
    onOptions,
  }: {
    ms: number;
    moves: number;
    stats: WayStats;
    onAgain: () => void;
    onOptions: () => void;
  } = $props();

  const rows = $derived([
    { label: t("solitario.time"), now: timeText(ms), best: timeText(stats.bestMs ?? ms) },
    { label: t("solitario.moves"), now: String(moves), best: String(stats.bestMoves ?? moves) },
  ]);
</script>

<div
  class="fixed inset-0 z-[58] flex items-center justify-center bg-black/65 p-4"
  role="dialog"
  aria-modal="true"
  aria-labelledby="won-title"
  data-testid="won"
>
  <div class="theme-table table-panel w-full max-w-sm space-y-4 rounded-2xl p-6 text-center">
    <h2 id="won-title" class="text-3xl font-black text-amber-300">{t("solitario.won")}</h2>
    <table class="w-full text-amber-50">
      <thead class="text-xs text-amber-100/80">
        <tr>
          <td></td>
          <th scope="col" class="pb-1 font-semibold">{t("solitario.thisGame")}</th>
          <th scope="col" class="pb-1 font-semibold">{t("solitario.best")}</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as r (r.label)}
          <tr>
            <th scope="row" class="py-0.5 text-left text-sm font-semibold">{r.label}</th>
            <td class="text-xl font-black tabular-nums">{r.now}</td>
            <td class="text-xl font-black text-amber-200 tabular-nums">{r.best}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <p class="text-sm font-semibold text-amber-100/90">
      {t("solitario.record", { won: stats.won, played: stats.played })}
    </p>
    <div class="space-y-2">
      <!-- svelte-ignore a11y_autofocus -->
      <button
        type="button"
        class="min-h-13 w-full rounded-2xl bg-amber-400 px-4 text-lg font-black text-amber-950 hover:bg-amber-300"
        autofocus
        onclick={onAgain}>{t("solitario.again")}</button
      >
      <button
        type="button"
        class="min-h-11 w-full rounded-2xl px-4 font-semibold text-amber-100 hover:bg-white/10"
        onclick={onOptions}>{t("solitario.changeOptions")}</button
      >
      <a
        href="/solitario"
        class="flex min-h-11 items-center justify-center rounded-2xl px-4 font-semibold text-amber-100 hover:bg-white/10"
        >{t("game.leave")}</a
      >
    </div>
  </div>
</div>
