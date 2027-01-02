<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { pTallyAtLeast, tallyDistribution } from "$lib/tutorial/truco";
  import { percent, PERCENT_TICKS } from "./format";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";

  /**
   * The chance that somebody has the reader's tally or more, with one rival and with three.
   * For three it takes their hands as independent, which is under one point off.
   */
  const FROM = 20;
  const TO = 33;
  const dist = tallyDistribution();
  const one = (tally: number) => pTallyAtLeast(dist, tally);
  const three = (tally: number) => 1 - (1 - one(tally)) ** 3;
  const curve = (chance: (tally: number) => number) =>
    Array.from({ length: TO - FROM + 1 }, (_, i): Point => [FROM + i, chance(FROM + i)]);

  let tally = $state(27);
  // The first tally that three rivals leave alone more often than not.
  const enough = curve(three).find(([, p]) => p < 0.5)![0];
</script>

<div class="chart space-y-2" data-testid="chart-tally-rivals">
  <Plot
    label={t("learn.chart.anyone.label")}
    x={[FROM, TO]}
    y={[0, 1]}
    xTicks={[20, 22, 24, 26, 28, 30, 33].map((at) => ({ at, text: String(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.chart.yourTally")}
    yName={t("learn.chart.anyone.y")}
    lines={[
      { name: t("learn.chart.anyone.three"), color: INK.quiero, points: curve(three) },
      { name: t("learn.chart.anyone.one"), color: INK.call, points: curve(one) },
    ]}
    marker={{ x: tally }}
    dots={[
      { x: tally, y: three(tally), color: INK.quiero },
      { x: tally, y: one(tally), color: INK.call },
    ]}
    points={[
      {
        x: enough,
        y: three(enough),
        title: t("learn.chart.anyone.p1", { tally: enough }),
        text: t("learn.chart.anyone.p1.text"),
      },
    ]}
    onpick={(x) => (tally = Math.round(x))}
  >
    <Slider
      name={t("learn.chart.yourTally")}
      min={FROM}
      max={TO}
      text={String(tally)}
      bind:value={tally}
    />
    <p class="rounded-lg bg-black/30 px-3 py-2 text-sm" aria-live="polite" data-testid="verdict">
      {t("learn.chart.anyone.values", { one: percent(one(tally)), three: percent(three(tally)) })}
    </p>
  </Plot>
</div>
