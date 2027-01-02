<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { breakEven, posteriorAfterCall, tallyDistribution } from "$lib/tutorial/truco";
  import { ENVIDOS, percent, PERCENT_TICKS } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /**
   * Bayes and the break-even together: the chance of winning the envido by tally, against any
   * hand and against one that sang, and the bar for accepting. Over every hand of the deck,
   * without taking out the reader's own cards.
   */
  const FROM = 20;
  const TO = 33;
  const SINGS_FROM = 27;

  let call = $state(0);
  let seat = $state(0);
  let tally = $state(27);
  let bluffs = $state(10);

  const prior = tallyDistribution();
  const s = $derived(ENVIDOS[call]);
  const bar = $derived(breakEven(s.accepted, s.noAccepted));
  const sang = $derived(posteriorAfterCall(prior, SINGS_FROM, bluffs / 100));
  const wins = (mine: number, rival: Map<number, number>) => {
    let p = 0;
    for (const [k, v] of rival) if (k < mine || (k === mine && seat === 0)) p += v;
    return p;
  };
  const curve = (rival: Map<number, number>) =>
    Array.from({ length: TO - FROM + 1 }, (_, i): Point => [FROM + i, wins(FROM + i, rival)]);
  const p = $derived(wins(tally, sang));
  const any = $derived(wins(tally, prior));

  // The first tally worth accepting with: the one place where the answer changes.
  const enough = $derived(curve(sang).find(([, chance]) => chance > bar)?.[0] ?? TO);
</script>

<div class="chart space-y-2" data-testid="chart-envido">
  <div class="flex flex-wrap gap-x-4 gap-y-1.5">
    <Pick label={t("learn.stat.call")} options={ENVIDOS.map((k) => k.name)} bind:value={call} />
    <Pick
      label={t("learn.stat.seat")}
      options={[t("learn.stat.opener"), t("learn.stat.last")]}
      bind:value={seat}
    />
  </div>
  <Plot
    label={t("learn.chart.envido.label", { from: SINGS_FROM, bluffs: percent(bluffs / 100) })}
    x={[FROM, TO]}
    y={[0, 1]}
    xTicks={[20, 22, 24, 26, 28, 30, 33].map((at) => ({ at, text: String(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.chart.yourTally")}
    yName={t("learn.chart.winsEnvido")}
    lines={[
      { name: t("learn.chart.envido.any"), color: INK.quiet, points: curve(prior) },
      { name: t("learn.chart.envido.sang"), color: INK.call, points: curve(sang) },
    ]}
    rules={[{ axis: "y", at: bar, label: t("learn.chart.envido.bar", { bar: percent(bar) }) }]}
    marker={{ x: tally }}
    dots={[
      { x: tally, y: any, color: INK.quiet },
      { x: tally, y: p, color: INK.call },
    ]}
    points={[
      {
        x: enough,
        y: wins(enough, sang),
        title: t("learn.chart.envido.p1", { tally: enough }),
        text: t("learn.chart.envido.p1.text", { bar: percent(bar) }),
      },
    ]}
    onpick={(x) => (tally = Math.round(x))}
    height={240}
  >
    <div class="grid gap-x-5 sm:grid-cols-2">
      <Slider
        name={t("learn.chart.yourTally")}
        min={FROM}
        max={TO}
        text={String(tally)}
        bind:value={tally}
      />
      <Slider
        name={t("learn.chart.envido.bluffs", { from: SINGS_FROM })}
        min={0}
        max={60}
        text={percent(bluffs / 100)}
        bind:value={bluffs}
      />
    </div>
    <Verdict move={p > bar ? "Quiero" : "No quiero"} color={p > bar ? INK.quiero : INK.noQuiero}>
      {t("learn.chart.envido.values", { p: percent(p), bar: percent(bar), any: percent(any) })}
    </Verdict>
  </Plot>
</div>
