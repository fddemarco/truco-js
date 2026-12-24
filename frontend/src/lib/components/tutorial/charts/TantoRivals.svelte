<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { pTantoAtLeast, tantoDistribution } from "$lib/tutorial/truco";
  import { percent, PERCENT_TICKS } from "./format";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";

  /**
   * The chance that somebody has the reader's tanto or more, with one rival and with three.
   * For three it takes their hands as independent, which is under one point off.
   */
  const FROM = 20;
  const TO = 33;
  const dist = tantoDistribution();
  const one = (tanto: number) => pTantoAtLeast(dist, tanto);
  const three = (tanto: number) => 1 - (1 - one(tanto)) ** 3;
  const curve = (chance: (tanto: number) => number) =>
    Array.from({ length: TO - FROM + 1 }, (_, i): Point => [FROM + i, chance(FROM + i)]);

  let tanto = $state(27);
  // The first tanto that three rivals leave alone more often than not.
  const enough = curve(three).find(([, p]) => p < 0.5)![0];
</script>

<div class="chart space-y-2" data-testid="chart-tanto-rivals">
  <Plot
    label={t("learn.chart.anyone.label")}
    x={[FROM, TO]}
    y={[0, 1]}
    xTicks={[20, 22, 24, 26, 28, 30, 33].map((at) => ({ at, text: String(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.chart.yourTanto")}
    yName={t("learn.chart.anyone.y")}
    lines={[
      { name: t("learn.chart.anyone.three"), color: INK.quiero, points: curve(three) },
      { name: t("learn.chart.anyone.one"), color: INK.canto, points: curve(one) },
    ]}
    marker={{ x: tanto }}
    dots={[
      { x: tanto, y: three(tanto), color: INK.quiero },
      { x: tanto, y: one(tanto), color: INK.canto },
    ]}
    points={[
      {
        x: enough,
        y: three(enough),
        title: t("learn.chart.anyone.p1", { tanto: enough }),
        text: t("learn.chart.anyone.p1.text"),
      },
    ]}
    onpick={(x) => (tanto = Math.round(x))}
  >
    <Slider
      name={t("learn.chart.yourTanto")}
      min={FROM}
      max={TO}
      text={String(tanto)}
      bind:value={tanto}
    />
    <p class="rounded-lg bg-black/30 px-3 py-2 text-sm" aria-live="polite" data-testid="verdict">
      {t("learn.chart.anyone.values", { one: percent(one(tanto)), three: percent(three(tanto)) })}
    </p>
  </Plot>
</div>
