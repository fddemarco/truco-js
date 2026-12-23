<script lang="ts">
  import { onMount } from "svelte";
  import { api } from "$lib/api/client";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { StatKey } from "$lib/tutorial/levels";
  import {
    bluffBreakEven,
    breakEven,
    DECK,
    envidoPoints,
    equilibriumBluffShare,
    isBrava,
    minimumAcceptance,
    pAnyDealt,
    pHandHasAtLeast,
    pTantoAtLeast,
    rank,
    tantoDistribution,
    trucoPoints,
    type EnvidoCall,
  } from "$lib/tutorial/truco";

  import AcceptChart from "./charts/AcceptChart.svelte";
  import BluffChart from "./charts/BluffChart.svelte";
  import CriticalPoints from "./charts/CriticalPoints.svelte";
  import EnvidoChart from "./charts/EnvidoChart.svelte";
  import EquilibriumMap from "./charts/EquilibriumMap.svelte";
  import HabitsChart from "./charts/HabitsChart.svelte";
  import RivalsChart from "./charts/RivalsChart.svelte";
  import ScoreChart from "./charts/ScoreChart.svelte";
  import SingMap from "./charts/SingMap.svelte";

  let { stat }: { stat: StatKey } = $props();

  // Rare events (under 1 %) get two more digits, so they don't round to 0 %.
  const pct = (p: number, digits = 1) =>
    `${(p * 100).toLocaleString(i18n.locale, { maximumFractionDigits: p > 0 && p < 0.01 ? digits + 2 : digits })} %`;

  // Exact over the 9,880 hands; computed once, only by the steps that show it.
  const dist = $derived(
    stat === "tantoChart" || stat === "tantoTable" ? tantoDistribution() : null,
  );
  // Cumulative: the chance of at least each tanto, which reads more easily than the shares.
  const atLeast = $derived(dist ? [...dist.keys()].map((k) => [k, pTantoAtLeast(dist, k)]) : []);
  /** The tantos the chart numbers and explains. */
  const TANTO_POINTS = [20, 27, 30] as const;
  const mean = $derived(dist ? [...dist].reduce((sum, [k, v]) => sum + k * v, 0) : 0);

  const chainName = (chain: EnvidoCall[]) =>
    chain
      .map((c) => c.replace("_", " "))
      .join(" – ")
      .replace(/^./, (x) => x.toUpperCase());
  const ENVIDO_ROWS: EnvidoCall[][] = [
    ["envido"],
    ["real_envido"],
    ["envido", "envido"],
    ["envido", "real_envido"],
    ["envido", "envido", "real_envido"],
  ];
  const TRUCO_ROWS = [
    ["Truco", trucoPoints("truco", true), trucoPoints("truco", false)],
    ["Retruco", trucoPoints("retruco", true), trucoPoints("retruco", false)],
    ["Vale cuatro", trucoPoints("vale_cuatro", true), trucoPoints("vale_cuatro", false)],
  ] as const;
  // The mano's worth before each bluff: 1 with no truco, then the level already querido.
  const BLUFF_ROWS = [
    ["Truco", trucoPoints("truco", true), trucoPoints("truco", false), trucoPoints(null, true)],
    [
      "Retruco",
      trucoPoints("retruco", true),
      trucoPoints("retruco", false),
      trucoPoints("truco", true),
    ],
    [
      "Vale cuatro",
      trucoPoints("vale_cuatro", true),
      trucoPoints("vale_cuatro", false),
      trucoPoints("retruco", true),
    ],
  ] as const;

  const threeOrBetter = rank({ number: 3, suit: "oro" });
  const cardOdds = $derived(
    stat === "cardOdds"
      ? ([
          ["learn.stat.specific", 3 / DECK.length],
          ["learn.stat.brava1", pHandHasAtLeast(isBrava, 1)],
          ["learn.stat.brava2", pHandHasAtLeast(isBrava, 2)],
          ["learn.stat.brava3", pHandHasAtLeast(isBrava, 3)],
          ["learn.stat.threeOrBetter1", pHandHasAtLeast((c) => rank(c) >= threeOrBetter, 1)],
          ["learn.stat.threeOrBetter2", pHandHasAtLeast((c) => rank(c) >= threeOrBetter, 2)],
          ["learn.stat.pair", pTantoAtLeast(tantoDistribution(), 20)],
          ["learn.stat.anchoDealt1v1", pAnyDealt(1, 6)],
          ["learn.stat.anchoDealt3v3", pAnyDealt(1, 18)],
        ] as const)
      : [],
  );

  // Simulated win rates (experiments/win_rates.py), if this server has them.
  type Row = { tanto: number; picaPica?: number; redonda?: number };
  let rates = $state<Row[] | null>(null);
  let loading = $state(false);
  onMount(async () => {
    if (stat !== "winRates") return;
    loading = true;
    const byTanto = new Map<number, Row>();
    for (const format of ["pica_pica", "redonda"] as const) {
      const { data } = await api
        .GET("/api/analytics/win-rates", {
          params: { query: { format, canto: "envido", limit: 100 } },
        })
        .catch(() => ({ data: undefined }));
      for (const item of data?.items ?? []) {
        if (item.tanto === null) continue;
        const row = byTanto.get(item.tanto) ?? { tanto: item.tanto };
        row[format === "pica_pica" ? "picaPica" : "redonda"] = item.strength;
        byTanto.set(item.tanto, row);
      }
    }
    rates = [...byTanto.values()].sort((a, b) => b.tanto - a.tanto);
    loading = false;
  });
</script>

<div class="text-sm" data-testid="stat-{stat}">
  {#if stat === "tantoChart" && dist}
    <!-- One series: a single amber, the bars' height is the chance of at least that tanto. -->
    <div class="felt-inset rounded-xl p-3">
      <div class="relative h-40">
        {#each [1, 0.5] as line (line)}
          <div
            class="absolute inset-x-0 border-t border-dashed border-amber-100/20"
            style="bottom: {line * 100}%"
          >
            <span
              class="absolute -top-2 right-0 z-10 rounded bg-black/60 px-1 text-[0.6rem] text-amber-100/80"
              >{pct(line)}</span
            >
          </div>
        {/each}
        <div
          class="relative flex h-full items-end gap-[2px]"
          role="img"
          aria-label={t("learn.stat.share")}
        >
          {#each atLeast as [tanto, p] (tanto)}
            <div
              class="group relative flex h-full flex-1 flex-col justify-end"
              title="≥ {tanto}: {pct(p)}"
            >
              {#if TANTO_POINTS.includes(tanto as 20)}
                <span
                  class="absolute left-1/2 z-10 flex h-4.5 w-4.5 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full bg-amber-100 text-[0.65rem] font-black text-amber-950 ring-2 ring-stone-900"
                  style="bottom: {p * 100}%"
                  aria-hidden="true">{TANTO_POINTS.indexOf(tanto as 20) + 1}</span
                >
              {/if}
              <div
                class="rounded-t-[4px] bg-amber-300 group-hover:bg-amber-200"
                style="height: {p * 100}%"
              ></div>
            </div>
          {/each}
        </div>
      </div>
      <div class="mt-1 flex gap-[2px] text-[0.6rem] text-amber-100/70">
        {#each atLeast as [tanto] (tanto)}
          <span class="flex-1 text-center">{tanto % 5 === 0 || tanto === 33 ? tanto : ""}</span>
        {/each}
      </div>
    </div>
    <div class="mt-2">
      <CriticalPoints
        points={TANTO_POINTS.map((tanto) => ({
          title: t(`learn.chart.tanto.${tanto}`),
          text: t(`learn.chart.tanto.${tanto}.text`, { p: pct(pTantoAtLeast(dist, tanto)) }),
        }))}
      />
    </div>
    <p class="mt-2 text-amber-100/80">
      {t("learn.stat.mean", { mean: mean.toFixed(1), pair: pct(pTantoAtLeast(dist, 20)) })}
    </p>
  {:else if stat === "tantoTable" && dist}
    <table class="table">
      <thead>
        <tr>
          <th>{t("learn.stat.atLeast")}</th>
          <th>{t("learn.stat.oneHand")}</th>
          <th>{t("learn.stat.threeHands")}</th>
        </tr>
      </thead>
      <tbody>
        {#each [33, 32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 20, 7] as min (min)}
          {@const p = pTantoAtLeast(dist, min)}
          <tr>
            <td class="font-semibold">{min}</td>
            <td>{pct(p)}</td>
            <td>{pct(1 - (1 - p) ** 3)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else if stat === "cardOdds"}
    <table class="table">
      <thead>
        <tr><th>{t("learn.stat.event")}</th><th>{t("learn.stat.chance")}</th></tr>
      </thead>
      <tbody>
        {#each cardOdds as [key, p] (key)}
          <tr><td>{t(key)}</td><td class="font-semibold">{pct(p)}</td></tr>
        {/each}
      </tbody>
    </table>
  {:else if stat === "singMap"}
    <SingMap />
  {:else if stat === "envidoOdds"}
    <EnvidoChart />
  {:else if stat === "score"}
    <ScoreChart />
  {:else if stat === "habits"}
    <HabitsChart />
  {:else if stat === "rivals"}
    <RivalsChart />
  {:else if stat === "breakEven"}
    <AcceptChart />
    <table class="table mt-4">
      <thead>
        <tr>
          <th>{t("learn.stat.canto")}</th>
          <th>{t("learn.stat.stakes")}</th>
          <th>{t("learn.stat.acceptFrom")}</th>
        </tr>
      </thead>
      <tbody>
        {#each ENVIDO_ROWS as chain (chain.join())}
          {@const q = envidoPoints(chain, true)}
          {@const n = envidoPoints(chain, false)}
          <tr>
            <td>{chainName(chain)}</td>
            <td>{q} / {n}</td>
            <td class="font-semibold">{pct(breakEven(q, n))}</td>
          </tr>
        {/each}
        {#each TRUCO_ROWS as [name, q, n] (name)}
          <tr>
            <td>{name}</td>
            <td>{q} / {n}</td>
            <td class="font-semibold">{pct(breakEven(q, n))}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else if stat === "bluff"}
    <BluffChart />
    <table class="table mt-4">
      <thead>
        <tr>
          <th>{t("learn.stat.bluffWith")}</th>
          <th>{t("learn.stat.stakes")}</th>
          <th>{t("learn.stat.foldFrom")}</th>
        </tr>
      </thead>
      <tbody>
        {#each BLUFF_ROWS as [name, q, n, base] (name)}
          <tr>
            <td>{name}</td>
            <td>{q} / {n}</td>
            <td class="font-semibold">{pct(bluffBreakEven(q, n, base))}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else if stat === "equilibrium"}
    <!-- The polarized model's equilibrium at each truco level (the same stakes as the bluffs). -->
    <EquilibriumMap />
    <table class="table mt-4 max-sm:text-xs">
      <thead>
        <tr>
          <th>{t("learn.stat.canto")}</th>
          <th>{t("learn.stat.bluffShare")}</th>
          <th>{t("learn.stat.bluffRatio")}</th>
          <th>{t("learn.stat.minAccept")}</th>
        </tr>
      </thead>
      <tbody>
        {#each BLUFF_ROWS as [name, q, n, base] (name)}
          {@const x = equilibriumBluffShare(q, n)}
          <tr>
            <td>{name}</td>
            <td class="font-semibold">{pct(x)}</td>
            <td>1 : {Math.round((1 - x) / x)}</td>
            <td class="font-semibold">{pct(minimumAcceptance(q, n, base))}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else if stat === "winRates"}
    {#if loading}
      <p class="text-amber-100/70">{t("learn.stat.loading")}</p>
    {:else if !rates?.length}
      <p class="text-amber-100/70">{t("learn.stat.noData")}</p>
    {:else}
      <table class="table">
        <thead>
          <tr>
            <th>{t("learn.stat.tanto")}</th>
            <th>{t("learn.stat.winRate")}: 1 v 1</th>
            <th>3 v 3</th>
          </tr>
        </thead>
        <tbody>
          {#each rates as row (row.tanto)}
            <tr>
              <td class="font-semibold">{row.tanto}</td>
              <td>{row.picaPica === undefined ? "—" : pct(row.picaPica, 0)}</td>
              <td>{row.redonda === undefined ? "—" : pct(row.redonda, 0)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  {/if}
</div>
