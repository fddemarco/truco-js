<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { bluffBreakEven, singValue } from "$lib/tutorial/truco";
  import { percent, PERCENT_TICKS, signed, TRUCOS } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /** Singing with a hand that can't win against staying quiet, by how often the rival refuses. */
  let canto = $state(0);
  let refuses = $state(45);

  const s = $derived(TRUCOS[canto]);
  const f = $derived(refuses / 100);
  const bar = $derived(bluffBreakEven(s.querido, s.noQuerido, s.base));
  // Where the bluff itself stops losing points: f·N = (1 − f)·Q.
  const free = $derived(s.querido / (s.querido + s.noQuerido));
  const sing = $derived(singValue(f, 0, s.querido, s.noQuerido));
  const LOW = -4.4;
  const HIGH = 3.4;
</script>

<div class="chart space-y-2" data-testid="chart-bluff">
  <Pick label={t("learn.stat.canto")} options={TRUCOS.map((k) => k.name)} bind:value={canto} />
  <Plot
    label={t("learn.chart.bluff.label", { canto: s.name, bar: percent(bar, 1) })}
    x={[0, 1]}
    y={[LOW, HIGH]}
    xTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    yTicks={[-4, -2, 0, 2].map((at) => ({ at, text: signed(at) }))}
    xName={t("learn.chart.refuses")}
    yName={t("learn.chart.points")}
    lines={[
      {
        name: t("learn.chart.sing"),
        color: INK.canto,
        points: [
          [0, -s.querido],
          [1, s.noQuerido],
        ],
      },
      {
        name: t("learn.chart.quiet"),
        color: INK.quiet,
        points: [
          [0, -s.base],
          [1, -s.base],
        ],
      },
    ]}
    regions={[
      {
        name: t("learn.chart.sing"),
        color: INK.canto,
        points: [
          [bar, LOW],
          [bar, HIGH],
          [1, HIGH],
          [1, LOW],
        ],
      },
    ]}
    rules={[{ axis: "x", at: bar, label: percent(bar, 1) }]}
    marker={{ x: f }}
    dots={[
      { x: f, y: sing, color: INK.canto },
      { x: f, y: -s.base, color: INK.quiet },
    ]}
    points={[
      {
        x: bar,
        y: -s.base,
        title: t("learn.chart.bluff.p1", { bar: percent(bar, 1) }),
        text: t("learn.chart.bluff.p1.text", { quiet: signed(-s.base) }),
      },
      {
        x: free,
        y: 0,
        title: t("learn.chart.bluff.p2", { free: percent(free, 1) }),
        text: t("learn.chart.bluff.p2.text"),
      },
      {
        // A step in from the axis, so the number doesn't cover a tick's label.
        x: 0.04,
        y: singValue(0.04, 0, s.querido, s.noQuerido),
        title: t("learn.chart.bluff.p3"),
        text: t("learn.chart.bluff.p3.text", {
          sing: signed(-s.querido),
          quiet: signed(-s.base),
        }),
      },
    ]}
    onpick={(x) => (refuses = Math.round(x * 100))}
  >
    <Slider
      name={t("learn.chart.refuses")}
      min={0}
      max={100}
      text={percent(f)}
      bind:value={refuses}
    />
    <Verdict
      move={f > bar ? t("learn.chart.doBluff") : t("learn.chart.dontBluff")}
      color={f > bar ? INK.canto : INK.quiet}
    >
      {t("learn.chart.sing.values", { sing: signed(sing), quiet: signed(-s.base) })}
    </Verdict>
  </Plot>
</div>
