<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { teamName } from "./text";
  import type { EscobaView } from "./types";

  // The last hand's count (E8): each team's points and what earned them, and the score.
  let { view }: { view: EscobaView } = $props();

  const counts = $derived(view.last_count ?? []);
  const rows = $derived([
    {
      key: "escoba.count.cards" as const,
      detail: (i: number) => String(counts[i].cards),
      points: (i: number) => counts[i].points_cards,
    },
    {
      key: "escoba.count.coins" as const,
      detail: (i: number) => String(counts[i].coins),
      points: (i: number) => counts[i].points_coins,
    },
    {
      key: "escoba.count.seven" as const,
      detail: (i: number) => (counts[i].seven_of_coins ? "✓" : ""),
      points: (i: number) => counts[i].points_seven,
    },
    {
      key: "escoba.count.seventy" as const,
      detail: (i: number) => String(counts[i].seventy ?? "—"),
      points: (i: number) => counts[i].points_seventy,
    },
    {
      key: "escoba.count.escobas" as const,
      detail: () => "",
      points: (i: number) => counts[i].escobas,
    },
  ]);
</script>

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
            <span class="ml-1 font-bold {row.points(i) ? 'text-amber-300' : 'text-amber-100/40'}"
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
          >{view.score[c.team]}<span class="text-xs text-amber-100/50"> / {view.target}</span></td
        >
      {/each}
    </tr>
  </tbody>
</table>
