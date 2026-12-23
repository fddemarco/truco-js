<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { breakEven, posteriorAfterCanto, tantoDistribution } from "$lib/tutorial/truco";
  import { ENVIDOS, percent, PERCENT_TICKS } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /**
   * Bayes and the break-even together: the chance of winning the envido by tanto, against any
   * hand and against one that sang, and the bar for accepting. Over every hand of the deck,
   * without taking out the reader's own cards.
   */
  const FROM = 20;
  const TO = 33;
  const SINGS_FROM = 27;

  let canto = $state(0);
  let seat = $state(0);
  let tanto = $state(27);
  let bluffs = $state(10);

  const prior = tantoDistribution();
  const s = $derived(ENVIDOS[canto]);
  const bar = $derived(breakEven(s.querido, s.noQuerido));
  const sang = $derived(posteriorAfterCanto(prior, SINGS_FROM, bluffs / 100));
  const wins = (mine: number, rival: Map<number, number>) => {
    let p = 0;
    for (const [k, v] of rival) if (k < mine || (k === mine && seat === 0)) p += v;
    return p;
  };
  const curve = (rival: Map<number, number>) =>
    Array.from({ length: TO - FROM + 1 }, (_, i): Point => [FROM + i, wins(FROM + i, rival)]);
  const p = $derived(wins(tanto, sang));
  const any = $derived(wins(tanto, prior));

  // The first tanto worth accepting with, the same one against a random hand, and the last one
  // that beats only bluffs.
  const enough = $derived(curve(sang).find(([, chance]) => chance > bar)?.[0] ?? TO);
  const points = $derived.by(() => {
    const list = [
      {
        x: enough,
        y: wins(enough, sang),
        title: t("learn.chart.envido.p1", { tanto: enough }),
        text: t("learn.chart.envido.p1.text", { bar: percent(bar) }),
      },
      {
        x: enough,
        y: wins(enough, prior),
        title: t("learn.chart.envido.p2"),
        text: t("learn.chart.envido.p2.text", {
          tanto: enough,
          any: percent(wins(enough, prior)),
          sang: percent(wins(enough, sang)),
        }),
      },
    ];
    if (enough >= SINGS_FROM)
      list.push({
        x: SINGS_FROM - 1,
        y: wins(SINGS_FROM - 1, sang),
        title: t("learn.chart.envido.p3", { below: SINGS_FROM - 1 }),
        text: t("learn.chart.envido.p3.text", { p: percent(wins(SINGS_FROM - 1, sang)) }),
      });
    return list;
  });
</script>

<div class="chart space-y-2" data-testid="chart-envido">
  <div class="flex flex-wrap gap-x-4 gap-y-1.5">
    <Pick label={t("learn.stat.canto")} options={ENVIDOS.map((k) => k.name)} bind:value={canto} />
    <Pick label="Mano / pie" options={["Mano", "Pie"]} bind:value={seat} />
  </div>
  <Plot
    label={t("learn.chart.envido.label", { from: SINGS_FROM, bluffs: percent(bluffs / 100) })}
    x={[FROM, TO]}
    y={[0, 1]}
    xTicks={[20, 22, 24, 26, 28, 30, 33].map((at) => ({ at, text: String(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.chart.yourTanto")}
    yName={t("learn.chart.winsEnvido")}
    lines={[
      { name: t("learn.chart.envido.any"), color: INK.quiet, points: curve(prior) },
      { name: t("learn.chart.envido.sang"), color: INK.canto, points: curve(sang) },
    ]}
    rules={[{ axis: "y", at: bar, label: t("learn.chart.envido.bar", { bar: percent(bar) }) }]}
    marker={{ x: tanto }}
    dots={[
      { x: tanto, y: any, color: INK.quiet },
      { x: tanto, y: p, color: INK.canto },
    ]}
    {points}
    onpick={(x) => (tanto = Math.round(x))}
    height={240}
  >
    <div class="grid gap-x-5 sm:grid-cols-2">
      <Slider
        name={t("learn.chart.yourTanto")}
        min={FROM}
        max={TO}
        text={String(tanto)}
        bind:value={tanto}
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
