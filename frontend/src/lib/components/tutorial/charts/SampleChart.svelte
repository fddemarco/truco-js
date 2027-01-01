<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { marginOf, pairsNeeded } from "$lib/tutorial/theory";
  import { count, percent } from "./format";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /** The interval of a win rate as partidos are added, and where it stops touching 50%: the first
   * moment in which one can say who plays better. */
  const MOST = 2000;
  const FROM = 10;
  let wins = $state(55);
  let pairs = $state(100);
  let cancels = $state(20);

  const p = $derived(wins / 100);
  const rho = $derived(-cancels / 100);
  const need = $derived(pairsNeeded(p, rho));
  const margin = $derived(marginOf(p, pairs, rho));
  const LOW = 0.3;
  const HIGH = 1;
  const steps = Array.from({ length: 61 }, (_, i) => FROM * (MOST / FROM) ** (i / 60));
  const edge = (sign: number) =>
    steps.map((n): Point => [
      Math.log10(n),
      Math.min(HIGH, Math.max(LOW, p + sign * marginOf(p, n, rho))),
    ]);
  const sure = $derived(pairs >= need);
</script>

<div class="chart space-y-2" data-testid="chart-sample">
  <Plot
    label={t("learn.seminar.sample.label")}
    x={[Math.log10(FROM), Math.log10(MOST)]}
    y={[LOW, HIGH]}
    xTicks={[10, 30, 100, 300, 1000].map((n) => ({ at: Math.log10(n), text: count(n) }))}
    yTicks={[0.3, 0.5, 0.7, 0.9].map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.seminar.sample.x")}
    yName={t("learn.seminar.sample.y")}
    regions={[
      {
        name: t("learn.seminar.sample.band"),
        color: INK.canto,
        points: [...edge(1), ...edge(-1).reverse()],
      },
    ]}
    lines={[
      {
        name: "",
        color: INK.canto,
        points: [
          [Math.log10(FROM), p],
          [Math.log10(MOST), p],
        ],
      },
    ]}
    rules={[{ axis: "y", at: 0.5, label: t("learn.seminar.sample.even"), below: true }]}
    marker={{ x: Math.log10(pairs) }}
    dots={[{ x: Math.log10(pairs), y: p, color: INK.canto }]}
    points={need >= FROM && need <= MOST
      ? [
          {
            x: Math.log10(need),
            y: 0.5,
            title: t("learn.seminar.sample.p1", { n: count(need) }),
            text: t("learn.seminar.sample.p1.text"),
          },
        ]
      : []}
    onpick={(x) => (pairs = Math.round(10 ** x))}
  >
    <div class="grid gap-x-5 sm:grid-cols-2">
      <Slider
        name={t("learn.seminar.sample.wins")}
        min={51}
        max={75}
        text={percent(p)}
        bind:value={wins}
      />
      <Slider
        name={t("learn.seminar.sample.x")}
        min={FROM}
        max={MOST}
        text={count(pairs)}
        bind:value={pairs}
      />
    </div>
    <Slider
      name={t("learn.seminar.sample.cancels")}
      min={0}
      max={50}
      text={percent(cancels / 100)}
      bind:value={cancels}
    />
    <Verdict
      move={t(sure ? "learn.seminar.sample.sure" : "learn.seminar.sample.unsure")}
      color={sure ? INK.canto : INK.quiet}
    >
      {t("learn.seminar.sample.values", {
        low: percent(Math.max(0, p - margin), 1),
        high: percent(Math.min(1, p + margin), 1),
        n: count(need),
      })}
    </Verdict>
  </Plot>
</div>
