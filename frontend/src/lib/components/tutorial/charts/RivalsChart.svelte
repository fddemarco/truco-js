<script lang="ts">
  import { ratedBot } from "$lib/bots/roster";
  import { i18n, t } from "$lib/i18n.svelte";
  import { HABITS } from "$lib/tutorial/habits";
  import { bluffBreakEven, breakEven } from "$lib/tutorial/truco";
  import { percent } from "./format";
  import CriticalPoints from "./CriticalPoints.svelte";
  import Num from "./Num.svelte";
  import { INK } from "./Plot.svelte";

  /**
   * The same two situations against each of the table's bots: how often it refuses the bluff of
   * the last ronda, over the line from which bluffing pays, and how often the champion pays its
   * truco with one good card.
   */
  /** Fewer times than this say nothing. */
  const FEW = 30;
  const bar = bluffBreakEven(2, 1, 1);
  const quiero = breakEven(2, 1);
  const names = (keys: string[]) =>
    new Intl.ListFormat(i18n.locale).format(
      keys.map((key) => ratedBot(key)?.label[i18n.locale] ?? key),
    );
  const all = Object.entries(HABITS.rivals);
  /** Those who refuse too seldom to be bluffed, and those who never call it. */
  const calls = all.filter(([, r]) => r.refuses.seen >= FEW && r.refuses.share < bar);
  const folds = all.filter(([, r]) => r.refuses.seen >= FEW && r.refuses.share > 0.95);
  const liars = all.filter(([, r]) => r.pays.share > 0.7);
  const rows = Object.entries(HABITS.rivals)
    .map(([key, r]) => ({ key, name: ratedBot(key)?.label ?? { es: key, en: key }, ...r }))
    .sort((a, b) => b.pays.share - a.pays.share);
</script>

{#snippet share(rate: { seen: number; share: number }, color: string, line?: number)}
  {#if rate.seen < FEW}
    <span class="text-xs text-amber-100/70">{t("learn.chart.rivals.few")}</span>
  {:else}
    <span class="flex items-center gap-2">
      <span class="relative h-3 flex-1 rounded-r-[4px] bg-black/30" aria-hidden="true">
        <span
          class="absolute inset-y-0 left-0 rounded-r-[4px]"
          style="width: {rate.share * 100}%; background: {color}"
        ></span>
        {#if line !== undefined}
          <span
            class="absolute -inset-y-1 border-l-2 border-dashed border-amber-50"
            style="left: {line * 100}%"
          ></span>
        {/if}
      </span>
      <span class="w-12 text-right whitespace-nowrap font-semibold tabular-nums"
        >{percent(rate.share)}</span
      >
    </span>
  {/if}
{/snippet}

<div class="space-y-2" data-testid="chart-rivals">
  <div class="felt-inset rounded-xl p-3">
    <div
      class="grid grid-cols-2 gap-x-4 text-xs font-bold text-amber-100/80 sm:grid-cols-[9rem_1fr_1fr]"
      aria-hidden="true"
    >
      <span class="max-sm:hidden">{t("learn.chart.rivals.rival")}</span>
      <span>{t("learn.chart.rivals.refuses")}</span>
      <span>{t("learn.chart.rivals.pays")}</span>
    </div>
    <ul>
      {#each rows as row (row.key)}
        <li
          class="grid grid-cols-2 items-center gap-x-4 border-t border-amber-100/10 py-1.5 sm:grid-cols-[9rem_1fr_1fr]"
          data-rival={row.key}
        >
          <span class="flex items-center gap-1.5 font-semibold max-sm:col-span-2">
            {row.name[i18n.locale]}
            {#each [calls, folds, liars] as group, i (i)}
              {#if group.some(([key]) => key === row.key)}<Num n={i + 1} />{/if}
            {/each}
          </span>
          <span>
            <span class="sr-only">{t("learn.chart.rivals.refuses")}:</span>
            {@render share(row.refuses, INK.canto, bar)}
          </span>
          <span>
            <span class="sr-only">{t("learn.chart.rivals.pays")}:</span>
            {@render share(row.pays, INK.quiero)}
          </span>
        </li>
      {/each}
    </ul>
  </div>
  <p class="text-xs text-amber-100/80">
    {t("learn.chart.rivals.bar", { bar: percent(bar, 1), quiero: percent(quiero, 0) })}
  </p>
  <CriticalPoints
    points={[
      {
        title: t("learn.chart.rivals.p1", { bar: percent(bar, 1) }),
        text: t("learn.chart.rivals.p1.text", { names: names(calls.map(([key]) => key)) }),
      },
      {
        title: t("learn.chart.rivals.p2"),
        text: t("learn.chart.rivals.p2.text", { names: names(folds.map(([key]) => key)) }),
      },
      {
        title: t("learn.chart.rivals.p3"),
        text: t("learn.chart.rivals.p3.text", { names: names(liars.map(([key]) => key)) }),
      },
    ]}
  />
</div>
