<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { acceptValue, bluffBreakEven, singBreakEven, singValue } from "$lib/tutorial/truco";
  import { percent, PERCENT_TICKS, signed, TRUCOS } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /**
   * Both formulas on one map: how often the rival refuses against the chance of winning if
   * played. Its bottom edge is the bluff's formula, its left edge the value canto's.
   */
  let canto = $state(0);
  let refuses = $state(15);
  let chance = $state(30);

  const s = $derived(TRUCOS[canto]);
  const f = $derived(refuses / 100);
  const p = $derived(chance / 100);
  const bluff = $derived(bluffBreakEven(s.querido, s.noQuerido, s.base));
  const edge = $derived(
    Array.from({ length: 41 }, (_, i): Point => {
      const at = (bluff * i) / 40;
      return [at, singBreakEven(at, s.querido, s.noQuerido, s.base)];
    }),
  );
  // Between both formulas: with these stakes, a rival who refuses three quarters of the bluff's bar.
  const middle = $derived(bluff * 0.75);
  const needed = $derived(singBreakEven(middle, s.querido, s.noQuerido, s.base));
  const sing = $derived(singValue(f, p, s.querido, s.noQuerido));
  const quiet = $derived(acceptValue(p, s.base));
</script>

<div class="chart space-y-2" data-testid="chart-sing">
  <Pick label={t("learn.stat.canto")} options={TRUCOS.map((k) => k.name)} bind:value={canto} />
  <Plot
    label={t("learn.chart.map.label", { canto: s.name, bar: percent(bluff, 1) })}
    x={[0, 1]}
    y={[0, 1]}
    xTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.chart.refuses")}
    yName={t("learn.chart.chance")}
    regions={[
      {
        name: t("learn.chart.sing"),
        color: INK.canto,
        points: [...edge, [1, 0], [1, 1], [0, 1]],
        label: [0.66, 0.6],
      },
      {
        name: t("learn.chart.quiet"),
        color: INK.quiet,
        points: [...edge, [0, 0]],
        label: [bluff * 0.42, 0.14],
      },
    ]}
    lines={[{ name: "", color: INK.canto, points: edge }]}
    marker={{ x: f, y: p }}
    points={[
      // A step in from the axis, so the number doesn't cover a tick's label.
      { x: 0.03, y: 0.5, title: t("learn.chart.map.p1"), text: t("learn.chart.map.p1.text") },
      {
        x: middle,
        y: needed,
        title: t("learn.chart.map.p2"),
        text: t("learn.chart.map.p2.text", { f: percent(middle), p: percent(needed) }),
      },
      {
        x: bluff,
        y: 0,
        title: t("learn.chart.map.p3", { bar: percent(bluff, 1) }),
        text: t("learn.chart.map.p3.text"),
      },
    ]}
    onpick={(x, y) => {
      refuses = Math.round(x * 100);
      chance = Math.round(y * 100);
    }}
    height={260}
  >
    <div class="grid gap-x-5 sm:grid-cols-2">
      <Slider
        name={t("learn.chart.refuses")}
        min={0}
        max={100}
        text={percent(f)}
        bind:value={refuses}
      />
      <Slider
        name={t("learn.chart.chance")}
        min={0}
        max={100}
        text={percent(p)}
        bind:value={chance}
      />
    </div>
    <Verdict
      move={sing > quiet ? t("learn.chart.doSing") : t("learn.chart.doQuiet")}
      color={sing > quiet ? INK.canto : INK.quiet}
    >
      {t("learn.chart.sing.values", { sing: signed(sing, 2), quiet: signed(quiet, 2) })}
    </Verdict>
  </Plot>
</div>
