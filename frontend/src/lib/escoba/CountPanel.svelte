<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { teamName } from "./text";
  import type { EscobaView } from "./types";

  // Between hands: the last hand's count (E8), each team's points and what earned them, and
  // the score; once someone reached the target, who won and where to go next.
  let { view }: { view: EscobaView } = $props();

  const counts = $derived(view.last_count ?? []);
  const rows = $derived([
    {
      key: "escoba.count.cartas" as const,
      detail: (i: number) => String(counts[i].cards),
      points: (i: number) => counts[i].points_cartas,
    },
    {
      key: "escoba.count.oros" as const,
      detail: (i: number) => String(counts[i].oros),
      points: (i: number) => counts[i].points_oros,
    },
    {
      key: "escoba.count.siete" as const,
      detail: (i: number) => (counts[i].siete_de_oro ? "✓" : ""),
      points: (i: number) => counts[i].points_siete,
    },
    {
      key: "escoba.count.setenta" as const,
      detail: (i: number) => String(counts[i].setenta ?? "—"),
      points: (i: number) => counts[i].points_setenta,
    },
    {
      key: "escoba.count.escobas" as const,
      detail: () => "",
      points: (i: number) => counts[i].escobas,
    },
  ]);
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3" role="dialog">
  <section class="theme-table table-glass w-full max-w-md rounded-2xl p-4" data-testid="count">
    {#if view.finished && view.winner !== null && view.winner !== undefined}
      <h2 class="mb-2 text-center text-2xl font-black text-amber-300">
        {t("escoba.won", { name: teamName(view, view.winner) })}
      </h2>
    {/if}
    <h3 class="mb-2 text-center text-sm font-semibold tracking-wider text-amber-100/70 uppercase">
      {t("escoba.count.title")}
    </h3>
    <table class="w-full text-sm">
      <thead>
        <tr>
          <th></th>
          {#each counts as c (c.team)}
            <th class="px-1 text-right font-semibold">{teamName(view, c.team)}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as row (row.key)}
          <tr class="border-t border-amber-100/10">
            <td class="py-1">{t(row.key)}</td>
            {#each counts as c, i (c.team)}
              <td class="py-1 text-right tabular-nums">
                <span class="text-amber-100/50">{row.detail(i)}</span>
                <span
                  class="ml-1 font-bold {row.points(i) ? 'text-amber-300' : 'text-amber-100/40'}"
                  >{row.points(i)}</span
                >
              </td>
            {/each}
          </tr>
        {/each}
        <tr class="border-t border-amber-100/30">
          <td class="py-1 font-semibold">{t("escoba.count.hand")}</td>
          {#each counts as c (c.team)}
            <td class="py-1 text-right font-black tabular-nums">+{c.total}</td>
          {/each}
        </tr>
        <tr>
          <td class="py-1 font-semibold">{t("escoba.count.score")}</td>
          {#each counts as c (c.team)}
            <td class="py-1 text-right text-lg font-black tabular-nums"
              >{view.score[c.team]}<span class="text-xs text-amber-100/50">
                / {view.target}</span
              ></td
            >
          {/each}
        </tr>
      </tbody>
    </table>
    {#if view.finished}
      <div class="mt-4 flex justify-center gap-2">
        <a class="btn btn-primary" href="/escoba/play">{t("escoba.again")}</a>
        <a class="btn" href="/">{t("escoba.games")}</a>
      </div>
    {:else}
      <p class="mt-3 text-center text-xs text-amber-100/60">{t("escoba.count.next")}</p>
    {/if}
  </section>
</div>
