<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { equilibriumBluffShare, minimumAcceptance } from "$lib/tutorial/truco";
  import { percent, PERCENT_TICKS, TRUCOS } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /**
   * The bluffer against the caller: each formula is a line that changes the other side's best
   * answer, and they cross at the equilibrium. In each corner someone gains by changing.
   */
  const MOST = 0.6;
  let canto = $state(0);
  let bluffs = $state(10);
  let accepts = $state(45);

  const s = $derived(TRUCOS[canto]);
  const share = $derived(equilibriumBluffShare(s.querido, s.noQuerido));
  const least = $derived(minimumAcceptance(s.querido, s.noQuerido, s.base));
  const x = $derived(bluffs / 100);
  const a = $derived(accepts / 100);
  // Whole percents: standing on a line is standing at the balance.
  const near = (v: number, at: number) => Math.abs(v - at) < 0.006;
  const you = $derived(
    near(a, least)
      ? "learn.chart.balance.youSame"
      : a < least
        ? "learn.chart.balance.youMore"
        : "learn.chart.balance.youLess",
  );
  const rival = $derived(
    near(x, share)
      ? "learn.chart.balance.rivalSame"
      : x > share
        ? "learn.chart.balance.rivalMore"
        : "learn.chart.balance.rivalLess",
  );
</script>

<div class="chart space-y-2" data-testid="chart-equilibrium">
  <Pick label={t("learn.stat.canto")} options={TRUCOS.map((k) => k.name)} bind:value={canto} />
  <Plot
    label={t("learn.chart.balance.label", { share: percent(share, 1), least: percent(least, 1) })}
    x={[0, MOST]}
    y={[0, 1]}
    xTicks={[0, 0.2, 0.4, 0.6].map((at) => ({ at, text: percent(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.chart.balance.bluffs")}
    yName={t("learn.chart.balance.accepts")}
    regions={[
      {
        name: t("learn.chart.balance.bluffMore"),
        color: INK.canto,
        points: [
          [0, 0],
          [0, least],
          [MOST, least],
          [MOST, 0],
        ],
        label: [MOST * 0.62, least * 0.45],
      },
      {
        name: t("learn.chart.balance.bluffLess"),
        color: INK.quiet,
        points: [
          [0, least],
          [0, 1],
          [MOST, 1],
          [MOST, least],
        ],
        label: [MOST * 0.62, (1 + least) / 2 - 0.03],
      },
    ]}
    rules={[
      { axis: "x", at: share, label: percent(share, 1) },
      { axis: "y", at: least, label: percent(least, 1) },
    ]}
    marker={{ x, y: a }}
    points={[
      {
        x: share,
        y: least,
        title: t("learn.chart.balance.p1"),
        text: t("learn.chart.balance.p1.text", {
          share: percent(share, 1),
          least: percent(least, 1),
        }),
      },
      {
        x: 0.03,
        y: 0.06,
        title: t("learn.chart.balance.p2"),
        text: t("learn.chart.balance.p2.text"),
      },
      {
        x: 0.5,
        y: 0.06,
        title: t("learn.chart.balance.p3"),
        text: t("learn.chart.balance.p3.text"),
      },
      {
        x: 0.5,
        y: 0.94,
        title: t("learn.chart.balance.p4"),
        text: t("learn.chart.balance.p4.text"),
      },
    ]}
    onpick={(px, py) => {
      bluffs = Math.round(px * 100);
      accepts = Math.round(py * 100);
    }}
    height={260}
  >
    <div class="grid gap-x-5 sm:grid-cols-2">
      <Slider
        name={t("learn.chart.balance.bluffs")}
        min={0}
        max={MOST * 100}
        text={percent(x)}
        bind:value={bluffs}
      />
      <Slider
        name={t("learn.chart.balance.accepts")}
        min={0}
        max={100}
        text={percent(a)}
        bind:value={accepts}
      />
    </div>
    <Verdict move={t(you)} color={INK.canto}>{t(rival)}</Verdict>
  </Plot>
</div>
