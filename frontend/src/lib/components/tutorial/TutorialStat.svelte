<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import type { StatKey } from "$lib/tutorial/levels";
  import {
    breakEven,
    DECK,
    envidoPoints,
    isBrava,
    pHandHasAtLeast,
    pTantoAtLeast,
    rank,
    tantoDistribution,
    TRUCO_LADDER,
    trucoPoints,
    type EnvidoCall,
  } from "$lib/tutorial/truco";
  import AcceptChart from "./charts/AcceptChart.svelte";
  import Bars, { type BarRow } from "./charts/Bars.svelte";
  import BluffChart from "./charts/BluffChart.svelte";
  import EnvidoChart from "./charts/EnvidoChart.svelte";
  import EquilibriumMap from "./charts/EquilibriumMap.svelte";
  import { percent } from "./charts/format";
  import HabitsChart from "./charts/HabitsChart.svelte";
  import { INK } from "./charts/Plot.svelte";
  import RivalsChart from "./charts/RivalsChart.svelte";
  import ScoreChart from "./charts/ScoreChart.svelte";
  import SingChart from "./charts/SingChart.svelte";
  import SingMap from "./charts/SingMap.svelte";
  import TantoChart from "./charts/TantoChart.svelte";
  import TantoRivals from "./charts/TantoRivals.svelte";

  /** A step's chart, by name. There are no tables: what compares numbers is a row of bars. */
  let { stat }: { stat: StatKey } = $props();

  const sentence = (calls: readonly string[]) =>
    calls
      .map((call) => call.replace("_", " "))
      .join(" + ")
      .replace(/^./, (x) => x.toUpperCase());

  const CHAINS: EnvidoCall[][] = [
    ["envido"],
    ["real_envido"],
    ["envido", "envido"],
    ["envido", "real_envido"],
    ["envido", "envido", "real_envido"],
  ];
  /** What each canto pays, querido and no querido. */
  const envidos = CHAINS.map((chain) => ({
    name: sentence(chain),
    querido: envidoPoints(chain, true),
    noQuerido: envidoPoints(chain, false),
  }));
  const trucos = TRUCO_LADDER.map((call) => ({
    name: sentence([call]),
    querido: trucoPoints(call, true),
    noQuerido: trucoPoints(call, false),
  }));
  const paid = (stakes: typeof envidos): BarRow[] =>
    stakes.map(({ name, querido, noQuerido }) => ({
      name,
      bars: [
        { value: querido, text: String(querido), color: INK.quiero },
        { value: noQuerido, text: String(noQuerido), color: INK.noQuiero },
      ],
    }));
  const LEGEND = $derived([
    { name: t("learn.stat.querido"), color: INK.quiero },
    { name: t("learn.stat.noQuerido"), color: INK.noQuiero },
  ]);

  const share = (name: string, value: number): BarRow => ({
    name,
    bars: [{ value, text: percent(value, value < 0.1 ? 1 : 0), color: INK.canto }],
  });
  const threeOrBetter = rank({ number: 3, suit: "oro" });
  const isGood = (c: (typeof DECK)[number]) => rank(c) >= threeOrBetter;
</script>

<div class="text-sm" data-testid="stat-{stat}">
  {#if stat === "tantoChart"}
    <TantoChart />
  {:else if stat === "tantoRivals"}
    <TantoRivals />
  {:else if stat === "cardOdds"}
    <Bars
      label={t("learn.stat.cards")}
      max={0.6}
      rows={[
        share(t("learn.stat.pair"), pTantoAtLeast(tantoDistribution(), 20)),
        share(t("learn.stat.threeOrBetter1"), pHandHasAtLeast(isGood, 1)),
        share(t("learn.stat.brava1"), pHandHasAtLeast(isBrava, 1)),
        share(t("learn.stat.threeOrBetter2"), pHandHasAtLeast(isGood, 2)),
        share(t("learn.stat.specific"), 3 / DECK.length),
        share(t("learn.stat.brava2"), pHandHasAtLeast(isBrava, 2)),
      ]}
    />
  {:else if stat === "envidoPoints"}
    <Bars label={t("learn.stat.points")} max={7} legend={LEGEND} rows={paid(envidos)} />
  {:else if stat === "trucoPoints"}
    <Bars label={t("learn.stat.points")} max={4} legend={LEGEND} rows={paid(trucos)} />
  {:else if stat === "needed"}
    <Bars
      label={t("learn.stat.needed")}
      max={0.5}
      rows={[...trucos, ...envidos].map((s) => share(s.name, breakEven(s.querido, s.noQuerido)))}
    />
  {:else if stat === "breakEven"}
    <AcceptChart />
  {:else if stat === "bluff"}
    <BluffChart />
  {:else if stat === "singValue"}
    <SingChart />
  {:else if stat === "singMap"}
    <SingMap />
  {:else if stat === "envidoOdds"}
    <EnvidoChart />
  {:else if stat === "score"}
    <ScoreChart />
  {:else if stat === "equilibrium"}
    <EquilibriumMap />
  {:else if stat === "habits" || stat === "habitsStrong"}
    <HabitsChart strong={stat === "habitsStrong"} />
  {:else if stat === "rivals"}
    <RivalsChart />
  {/if}
</div>
