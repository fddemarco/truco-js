<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { acceptValue, breakEven } from "$lib/tutorial/truco";
  import { ENVIDOS, percent, PERCENT_TICKS, signed, TRUCOS } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /**
   * Quiero against no quiero by the chance of winning. It marks one place, where they cross,
   * because that is the only one where the answer changes.
   */
  const STAKES = [...TRUCOS, ...ENVIDOS.slice(0, 2)];
  let call = $state(0);
  let chance = $state(35);

  const s = $derived(STAKES[call]);
  const p = $derived(chance / 100);
  const bar = $derived(breakEven(s.accepted, s.noAccepted));
  const yes = $derived(acceptValue(p, s.accepted));
  const no = $derived(-s.noAccepted);
  const LOW = -4.4;
  const HIGH = 4.4;
  /** The height of the sides' names, over the lines. */
  const NAMES = 3.2;
</script>

<div class="chart space-y-2" data-testid="chart-accept">
  <Pick label={t("learn.stat.call")} options={STAKES.map((k) => k.name)} bind:value={call} />
  <Plot
    label={t("learn.chart.accept.label", { call: s.name, bar: percent(bar, 1) })}
    x={[0, 1]}
    y={[LOW, HIGH]}
    xTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    yTicks={[-4, -2, 0, 2, 4].map((at) => ({ at, text: signed(at) }))}
    xName={t("learn.chart.chance")}
    yName={t("learn.chart.average")}
    lines={[
      {
        name: "Quiero",
        color: INK.quiero,
        points: [
          [0, -s.accepted],
          [1, s.accepted],
        ],
      },
      {
        name: "No quiero",
        color: INK.noQuiero,
        points: [
          [0, no],
          [1, no],
        ],
      },
    ]}
    regions={[
      {
        name: "No quiero",
        color: INK.noQuiero,
        points: [
          [0, LOW],
          [0, HIGH],
          [bar, HIGH],
          [bar, LOW],
        ],
        // Written only where it fits; the line's name says it anyway.
        label: bar >= 0.24 ? [bar / 2, NAMES] : undefined,
      },
      {
        name: "Quiero",
        color: INK.quiero,
        points: [
          [bar, LOW],
          [bar, HIGH],
          [1, HIGH],
          [1, LOW],
        ],
        label: [(bar + 1) / 2, NAMES],
      },
    ]}
    rules={[{ axis: "x", at: bar, label: percent(bar, 1) }]}
    marker={{ x: p }}
    dots={[
      { x: p, y: yes, color: INK.quiero },
      { x: p, y: no, color: INK.noQuiero },
    ]}
    points={[
      {
        x: bar,
        y: no,
        title: t("learn.chart.accept.p1", { bar: percent(bar, 1) }),
        text: t("learn.chart.accept.p1.text", { no: signed(no) }),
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
    <Verdict move={p > bar ? "Quiero" : "No quiero"} color={p > bar ? INK.quiero : INK.noQuiero}>
      {t("learn.chart.accept.values", { yes: signed(yes), no: signed(no) })}
    </Verdict>
  </Plot>
</div>
