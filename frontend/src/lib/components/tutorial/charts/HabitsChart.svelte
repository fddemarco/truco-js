<script lang="ts">
  import { i18n, t } from "$lib/i18n.svelte";
  import { HABITS, SHOWN_HABITS } from "$lib/tutorial/habits";
  import { signed } from "./format";
  import CriticalPoints from "./CriticalPoints.svelte";
  import Num from "./Num.svelte";
  import Pick from "./Pick.svelte";
  import { INK } from "./Plot.svelte";

  /**
   * What each of the champion's habits is worth: the partidos it loses with that habit switched
   * off, longest bar first, with the margin of the measurement drawn over it.
   */
  let group = $state(0);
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
  const ends = SHOWN_HABITS.flatMap((h) =>
    [HABITS.worth[h.id].table, HABITS.worth[h.id].strong].flatMap(([m, ci]) => [m - ci, m + ci]),
  );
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
  <p class="text-xs text-amber-100/80">{t("learn.chart.habits.lost")}</p>
  <ul class="felt-inset space-y-2.5 rounded-xl p-3" aria-label={t("learn.chart.habits.lost")}>
    {#each rows as { id, name, instead, lost: [mean, margin] } (id)}
      <li data-habit={id}>
        <p class="flex items-baseline justify-between gap-3">
          <span class="flex gap-1.5 font-semibold">
            {#if id === rows[0].id}<Num n={1} />{/if}
            {#if turning.some((h) => h.id === id)}<Num n={2} />{/if}
            {name[i18n.locale]}
          </span>
          <span class="whitespace-nowrap tabular-nums">
            {#if Math.abs(mean) <= margin}
              <span class="text-xs text-amber-100/70">{t("learn.chart.habits.none")}</span>
            {:else}
              <b class="text-amber-200">{signed(mean)}</b>
              <span class="text-xs text-amber-100/70">± {margin.toLocaleString(i18n.locale)}</span>
            {/if}
          </span>
        </p>
        <p class="text-xs text-amber-100/70">{instead[i18n.locale]}</p>
        <div class="relative mt-1 h-3" aria-hidden="true">
          <span
            class="absolute h-full {mean < 0 ? 'rounded-l-[4px]' : 'rounded-r-[4px]'}"
            style="left: {at(Math.min(0, mean))}%; width: {at(Math.abs(mean)) -
              at(0)}%; background: {mean < 0 ? INK.noQuiero : INK.canto}"
          ></span>
          <span
            class="absolute top-1/2 h-px bg-amber-50"
            style="left: {at(mean - margin)}%; width: {at(mean + margin) - at(mean - margin)}%"
          ></span>
          <span class="absolute -inset-y-0.5 w-px bg-amber-100/50" style="left: {at(0)}%"></span>
        </div>
      </li>
    {/each}
  </ul>
  <CriticalPoints
    points={[
      {
        title: t("learn.chart.habits.p1", { habit: rows[0].name[i18n.locale] }),
        text: t("learn.chart.habits.p1.text", { lost: signed(rows[0].lost[0]).slice(1) }),
      },
      {
        title: t("learn.chart.habits.p2"),
        text: t("learn.chart.habits.p2.text", { habits: turns }),
      },
    ]}
  />
</div>
