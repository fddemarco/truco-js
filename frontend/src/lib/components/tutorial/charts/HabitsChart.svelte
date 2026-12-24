<script lang="ts">
  import { i18n, t } from "$lib/i18n.svelte";
  import { HABITS, SHOWN_HABITS } from "$lib/tutorial/habits";
  import CriticalPoints from "./CriticalPoints.svelte";
  import Num from "./Num.svelte";
  import Pick from "./Pick.svelte";
  import { INK } from "./Plot.svelte";

  /**
   * What each of the champion's habits is worth: the partidos it loses without it, longest bar
   * first. One that loses partidos goes the other way, in the other colour.
   */
  let { strong = false }: { strong?: boolean } = $props();
  // Where it starts; the reader switches from there.
  // svelte-ignore state_referenced_locally
  let group = $state(strong ? 1 : 0);
  const key = $derived(group === 0 ? ("table" as const) : ("strong" as const));
  const rows = $derived(
    SHOWN_HABITS.map((h) => ({ ...h, lost: HABITS.worth[h.id][key] })).sort(
      (a, b) => b.lost[0] - a.lost[0],
    ),
  );
  // The habits that win against the table's bots and lose against the stronger ones.
  const turning = SHOWN_HABITS.filter(({ id }) => {
    const { table, strong } = HABITS.worth[id];
    return table[0] > table[1] && strong[0] < -strong[1];
  });
  const turns = $derived(
    new Intl.ListFormat(i18n.locale).format(
      turning.map((h) => h.name[i18n.locale].toLocaleLowerCase(i18n.locale)),
    ),
  );
  // One scale for both groups, so switching between them compares.
  const ends = SHOWN_HABITS.flatMap((h) => [
    HABITS.worth[h.id].table[0],
    HABITS.worth[h.id].strong[0],
  ]);
  const points = (v: number) =>
    v.toLocaleString(i18n.locale, { maximumFractionDigits: 1 }).replace("-", "−");
  const low = Math.min(0, ...ends);
  const span = Math.max(...ends) - low;
  const at = (v: number) => ((v - low) / span) * 100;
</script>

<div class="space-y-2" data-testid="chart-habits">
  <Pick
    label={t("learn.chart.habits.rivals")}
    options={[t("learn.chart.habits.table"), t("learn.chart.habits.strong")]}
    bind:value={group}
  />
  <figure class="felt-inset rounded-xl p-3">
    <figcaption class="mb-2 text-xs text-amber-50/90">{t("learn.chart.habits.lost")}</figcaption>
    <ul class="space-y-1.5">
      {#each rows as { id, name, lost: [mean, margin] } (id)}
        <li
          class="grid grid-cols-[minmax(0,5fr)_minmax(0,4fr)_2.5rem] items-center gap-2"
          title="{name[i18n.locale]}: {points(mean)} ± {margin.toLocaleString(i18n.locale)}"
          data-habit={id}
        >
          <span class="flex items-center gap-1.5 text-sm leading-tight">
            {name[i18n.locale]}
            {#if id === rows[0].id}<Num n={1} />{/if}
            {#if turning.some((h) => h.id === id)}<Num n={2} />{/if}
          </span>
          <span class="relative h-3.5" aria-hidden="true">
            <span
              class="absolute h-full {mean < 0 ? 'rounded-l-[4px]' : 'rounded-r-[4px]'}"
              style="left: {at(Math.min(0, mean))}%; width: {at(Math.abs(mean)) -
                at(0)}%; background: {mean < 0 ? INK.noQuiero : INK.canto}"
            ></span>
            <span class="absolute -inset-y-1 w-px bg-amber-100/50" style="left: {at(0)}%"></span>
          </span>
          <span class="text-right text-sm font-bold tabular-nums">{points(mean)}</span>
        </li>
      {/each}
    </ul>
  </figure>
  <CriticalPoints
    points={[
      {
        title: t("learn.chart.habits.p1", { habit: rows[0].name[i18n.locale] }),
        text: t("learn.chart.habits.p1.text", { lost: points(rows[0].lost[0]) }),
      },
      {
        title: t("learn.chart.habits.p2"),
        text: t("learn.chart.habits.p2.text", { habits: turns }),
      },
    ]}
  />
</div>
