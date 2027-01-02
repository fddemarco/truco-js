<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { pTallyAtLeast, tallyDistribution } from "$lib/tutorial/truco";
  import CriticalPoints from "./CriticalPoints.svelte";
  import { percent } from "./format";
  import Num from "./Num.svelte";
  import { INK } from "./Plot.svelte";

  /** The chance of having at least each tally: the bars only go down, 8 to 19 don't exist. */
  const POINTS = [20, 27, 30] as const;
  const dist = tallyDistribution();
  const bars = [...dist.keys()].map((tally) => ({ tally, p: pTallyAtLeast(dist, tally) }));
</script>

<div class="space-y-2" data-testid="chart-tally">
  <div class="felt-inset rounded-xl p-3">
    <div class="relative h-40">
      {#each [1, 0.5] as line (line)}
        <div
          class="absolute inset-x-0 border-t border-amber-100/20"
          style="bottom: {line * 100}%"
          aria-hidden="true"
        >
          <span class="absolute top-0.5 right-0 text-[0.65rem] text-amber-50/80"
            >{percent(line)}</span
          >
        </div>
      {/each}
      <div
        class="relative flex h-full items-end gap-[2px]"
        role="img"
        aria-label={t("learn.stat.share")}
      >
        {#each bars as { tally, p } (tally)}
          <div
            class="group relative flex h-full flex-1 flex-col justify-end"
            title="≥ {tally}: {percent(p, 1)}"
          >
            {#if POINTS.includes(tally as 20)}
              <span
                class="absolute left-1/2 z-10 flex -translate-x-1/2 translate-y-1/2"
                style="bottom: {p * 100}%"
              >
                <Num n={POINTS.indexOf(tally as 20) + 1} />
              </span>
            {/if}
            <div
              class="rounded-t-[4px] group-hover:brightness-125"
              style="height: {p * 100}%; background: {INK.call}"
            ></div>
          </div>
        {/each}
      </div>
    </div>
    <div class="mt-1 flex gap-[2px] text-[0.65rem] text-amber-50/80" aria-hidden="true">
      {#each bars as { tally } (tally)}
        <span class="flex-1 text-center"
          >{tally === 7 || (tally % 5 === 0 && tally !== 5) || tally === 33 ? tally : ""}</span
        >
      {/each}
    </div>
  </div>
  <CriticalPoints
    points={POINTS.map((tally) => ({
      title: t(`learn.chart.tally.${tally}`),
      text: t(`learn.chart.tally.${tally}.text`, { p: percent(pTallyAtLeast(dist, tally)) }),
    }))}
  />
</div>
