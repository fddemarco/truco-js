<script lang="ts">
  import { i18n, t } from "$lib/i18n.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { PAPER_BARS, type PaperBar, type StatKey } from "$lib/tutorial/levels";
  import { lessonMarkdown } from "$lib/tutorial/markdown";
  import { thumbFor } from "$lib/tutorial/thumbs";
  import {
    breakEven,
    DECK,
    envidoPoints,
    isTopCard,
    pHandHasAtLeast,
    pTallyAtLeast,
    rank,
    tallyDistribution,
    TRUCO_LADDER,
    trucoPoints,
    type EnvidoCall,
  } from "$lib/tutorial/truco";
  import AcceptChart from "./charts/AcceptChart.svelte";
  import Bars, { type BarRow } from "./charts/Bars.svelte";
  import BluffChart from "./charts/BluffChart.svelte";
  import CycleChart from "./charts/CycleChart.svelte";
  import EnvidoChart from "./charts/EnvidoChart.svelte";
  import EquilibriumMap from "./charts/EquilibriumMap.svelte";
  import FaltaRaiseChart from "./charts/FaltaRaiseChart.svelte";
  import { percent } from "./charts/format";
  import GenerationsChart from "./charts/GenerationsChart.svelte";
  import HabitsChart from "./charts/HabitsChart.svelte";
  import HiddenDealsChart from "./charts/HiddenDealsChart.svelte";
  import { INK } from "./charts/Plot.svelte";
  import OpenerLast from "./charts/OpenerLast.svelte";
  import PaperBars from "./charts/PaperBars.svelte";
  import RivalPriceChart from "./charts/RivalPriceChart.svelte";
  import RivalsChart from "./charts/RivalsChart.svelte";
  import SampleChart from "./charts/SampleChart.svelte";
  import ScoreChart from "./charts/ScoreChart.svelte";
  import SignalChart from "./charts/SignalChart.svelte";
  import SingChart from "./charts/SingChart.svelte";
  import SingMap from "./charts/SingMap.svelte";
  import TallyChart from "./charts/TallyChart.svelte";
  import TallyRivals from "./charts/TallyRivals.svelte";
  import UpdateChart from "./charts/UpdateChart.svelte";

  /** A step's chart, by name. There are no tables: what compares numbers is a row of bars. */
  let { stat }: { stat: StatKey } = $props();
  const thumb = $derived(thumbFor(stat));

  const isPaper = (key: StatKey): key is PaperBar => PAPER_BARS.some((bar) => bar === key);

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
  /** What each call pays, accepted and not accepted. */
  const envidos = CHAINS.map((chain) => ({
    name: sentence(chain),
    accepted: envidoPoints(chain, true),
    noAccepted: envidoPoints(chain, false),
  }));
  const trucos = TRUCO_LADDER.map((call) => ({
    name: sentence([call]),
    accepted: trucoPoints(call, true),
    noAccepted: trucoPoints(call, false),
  }));
  const paid = (stakes: typeof envidos): BarRow[] =>
    stakes.map(({ name, accepted, noAccepted }) => ({
      name,
      bars: [
        { value: accepted, text: String(accepted), color: INK.quiero },
        { value: noAccepted, text: String(noAccepted), color: INK.noQuiero },
      ],
    }));
  const LEGEND = $derived([
    { name: t("learn.stat.accepted"), color: INK.quiero },
    { name: t("learn.stat.noAccepted"), color: INK.noQuiero },
  ]);

  const share = (name: string, value: number): BarRow => ({
    name,
    bars: [{ value, text: percent(value, value < 0.1 ? 1 : 0), color: INK.call }],
  });
  const threeOrBetter = rank({ number: 3, suit: "coin" });
  const isGood = (c: (typeof DECK)[number]) => rank(c) >= threeOrBetter;
</script>

<div class="space-y-3 text-sm" data-testid="stat-{stat}">
  {#if stat === "tallyChart"}
    <TallyChart />
  {:else if stat === "tallyRivals"}
    <TallyRivals />
  {:else if stat === "openerLast"}
    <OpenerLast />
  {:else if stat === "cardOdds"}
    <Bars
      label={t("learn.stat.cards")}
      max={0.6}
      rows={[
        share(t("learn.stat.pair"), pTallyAtLeast(tallyDistribution(), 20)),
        share(t("learn.stat.threeOrBetter1"), pHandHasAtLeast(isGood, 1)),
        share(t("learn.stat.top_card1"), pHandHasAtLeast(isTopCard, 1)),
        share(t("learn.stat.threeOrBetter2"), pHandHasAtLeast(isGood, 2)),
        share(t("learn.stat.specific"), 3 / DECK.length),
        share(t("learn.stat.top_card2"), pHandHasAtLeast(isTopCard, 2)),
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
      rows={[...trucos, ...envidos].map((s) => share(s.name, breakEven(s.accepted, s.noAccepted)))}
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
  {:else if stat === "hiddenDeals"}
    <HiddenDealsChart />
  {:else if stat === "rivalPrice"}
    <RivalPriceChart />
  {:else if stat === "sampleSize"}
    <SampleChart />
  {:else if stat === "mirrorStep"}
    <UpdateChart />
  {:else if stat === "generations"}
    <GenerationsChart />
  {:else if stat === "signal"}
    <SignalChart />
  {:else if stat === "faltaRaise"}
    <FaltaRaiseChart />
  {:else if stat === "cycle"}
    <CycleChart />
  {:else if isPaper(stat)}
    <PaperBars chart={stat} />
  {/if}
  {#if thumb}
    <!-- How to work it out in your head, under the exact chart. -->
    <aside class="rounded-lg border border-amber-300/50 bg-black/30 px-3 py-2" data-testid="thumb">
      <p class="flex items-center gap-1.5 font-bold text-amber-200">
        <Icon name="bulb" class="h-4 w-4 shrink-0" />{t("learn.thumb")}
      </p>
      <p class="mt-0.5">{@html lessonMarkdown(thumb.text[i18n.locale])}</p>
    </aside>
  {/if}
</div>
