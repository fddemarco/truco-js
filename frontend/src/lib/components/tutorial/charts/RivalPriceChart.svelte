<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { edgeFor, faltaBreakEven } from "$lib/tutorial/theory";
  import {
    partidoChance,
    pTantoAtLeast,
    scoreBreakEven,
    tantoDistribution,
  } from "$lib/tutorial/truco";
  import { percent, PERCENT_TICKS } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /** What the same canto asks for against a weaker or a stronger rival: a falta envido in the malas
   * follows the chance of winning the partido, and a truco hardly moves. */
  const SCORES = [0, 10, 14];
  const dist = tantoDistribution();
  let at = $state(1);
  let chance = $state(86);

  const score = $derived(SCORES[at]);
  const edge = $derived(edgeFor(chance / 100, score));
  const falta = $derived(faltaBreakEven(score, score, edge));
  const truco = $derived(scoreBreakEven(score, score, 2, 1, edge));
  /** The first tanto that wins that often being mano, where a tie is enough (11.6). */
  const tanto = $derived(
    Array.from({ length: 34 }, (_, i) => i).find((i) => 1 - pTantoAtLeast(dist, i + 1) >= falta) ??
      33,
  );
  const edges = Array.from({ length: 25 }, (_, i) => (i - 12) / 20);
  const curve = (bar: (edge: number) => number) =>
    edges.map((e): Point => [partidoChance(score, score, e), bar(e)]);
  const even = $derived(faltaBreakEven(score, score));
</script>

<div class="chart space-y-2" data-testid="chart-rival-price">
  <Pick label={t("learn.seminar.score")} options={SCORES.map((s) => `${s}–${s}`)} bind:value={at} />
  <Plot
    label={t("learn.seminar.price.label")}
    x={[0, 1]}
    y={[0, 1]}
    xTicks={PERCENT_TICKS.map((v) => ({ at: v, text: percent(v) }))}
    yTicks={PERCENT_TICKS.map((v) => ({ at: v, text: percent(v) }))}
    xName={t("learn.seminar.price.x")}
    yName={t("learn.chart.needed")}
    lines={[
      {
        name: "Falta envido",
        color: INK.canto,
        points: curve((e) => faltaBreakEven(score, score, e)),
      },
      {
        name: "Truco",
        color: INK.quiero,
        points: curve((e) => scoreBreakEven(score, score, 2, 1, e)),
      },
    ]}
    marker={{ x: chance / 100 }}
    dots={[
      { x: chance / 100, y: falta, color: INK.canto },
      { x: chance / 100, y: truco, color: INK.quiero },
    ]}
    points={[
      {
        x: 0.5,
        y: even,
        title: t("learn.seminar.price.p1", { bar: percent(even) }),
        text: t("learn.seminar.price.p1.text"),
      },
    ]}
    onpick={(x) => (chance = Math.min(95, Math.max(5, Math.round(x * 100))))}
  >
    <Slider
      name={t("learn.seminar.price.x")}
      min={5}
      max={95}
      text={percent(chance / 100)}
      bind:value={chance}
    />
    <Verdict move={t("learn.seminar.price.move", { bar: percent(falta) })} color={INK.canto}>
      {t("learn.seminar.price.values", { tanto, truco: percent(truco) })}
    </Verdict>
  </Plot>
</div>
