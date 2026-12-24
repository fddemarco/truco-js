<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { acceptValue, singBreakEven, singValue } from "$lib/tutorial/truco";
  import { ENVIDOS, percent, PERCENT_TICKS, signed, TRUCOS } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /**
   * The other side of AcceptChart: singing against staying quiet by the chance of winning, when
   * the rival always accepts. Whatever the canto, the answer changes at one half.
   */
  const STAKES = [...TRUCOS, ENVIDOS[0]];
  let canto = $state(0);
  let chance = $state(40);

  const s = $derived(STAKES[canto]);
  const p = $derived(chance / 100);
  const bar = $derived(singBreakEven(0, s.querido, s.noQuerido, s.base));
  const sing = $derived(singValue(0, p, s.querido, s.noQuerido));
  const quiet = $derived(acceptValue(p, s.base));
  const LOW = -4.4;
  const HIGH = 4.4;
  /** The height of the sides' names, over the lines. */
  const NAMES = 3.2;
</script>

<div class="chart space-y-2" data-testid="chart-sing-value">
  <Pick label={t("learn.stat.canto")} options={STAKES.map((k) => k.name)} bind:value={canto} />
  <Plot
    label={t("learn.chart.value.label", { canto: s.name, bar: percent(bar) })}
    x={[0, 1]}
    y={[LOW, HIGH]}
    xTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    yTicks={[-4, -2, 0, 2, 4].map((at) => ({ at, text: signed(at) }))}
    xName={t("learn.chart.chance")}
    yName={t("learn.chart.average")}
    lines={[
      {
        name: t("learn.chart.sing"),
        color: INK.canto,
        points: [
          [0, -s.querido],
          [1, s.querido],
        ],
      },
      {
        name: t("learn.chart.quiet"),
        color: INK.quiet,
        points: [
          [0, acceptValue(0, s.base)],
          [1, acceptValue(1, s.base)],
        ],
      },
    ]}
    regions={[
      {
        name: t("learn.chart.quiet"),
        color: INK.quiet,
        points: [
          [0, LOW],
          [0, HIGH],
          [bar, HIGH],
          [bar, LOW],
        ],
        label: [bar / 2, NAMES],
      },
      {
        name: t("learn.chart.sing"),
        color: INK.canto,
        points: [
          [bar, LOW],
          [bar, HIGH],
          [1, HIGH],
          [1, LOW],
        ],
        label: [(bar + 1) / 2, NAMES],
      },
    ]}
    rules={[{ axis: "x", at: bar, label: percent(bar) }]}
    marker={{ x: p }}
    dots={[
      { x: p, y: sing, color: INK.canto },
      { x: p, y: quiet, color: INK.quiet },
    ]}
    points={[
      {
        x: bar,
        y: 0,
        title: t("learn.chart.value.p1", { bar: percent(bar) }),
        text: t("learn.chart.value.p1.text"),
      },
    ]}
    onpick={(x) => (chance = Math.round(x * 100))}
  >
    <Slider
      name={t("learn.chart.chance")}
      min={0}
      max={100}
      text={percent(p)}
      bind:value={chance}
    />
    <Verdict
      move={p > bar ? t("learn.chart.doSing") : t("learn.chart.doQuiet")}
      color={p > bar ? INK.canto : INK.quiet}
    >
      {t("learn.chart.sing.values", { sing: signed(sing), quiet: signed(quiet) })}
    </Verdict>
  </Plot>
</div>
