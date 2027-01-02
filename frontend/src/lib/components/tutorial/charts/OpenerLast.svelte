<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { pTallyAtLeast, tallyDistribution } from "$lib/tutorial/truco";
  import { percent, PERCENT_TICKS } from "./format";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";

  /**
   * The chance of winning the envido against any hand, leading and playing last. The hand takes the
   * ties, so the curve of the last to play is the hand's one point to the right: the level line between
   * the two dots joins the reader's tally leading with the one that wins as much playing last.
   */
  const FROM = 20;
  const TO = 33;
  const dist = tallyDistribution();
  const asLast = (tally: number) => 1 - pTallyAtLeast(dist, tally);
  const asHand = (tally: number) => asLast(tally + 1);
  const curve = (chance: (tally: number) => number) =>
    Array.from({ length: TO - FROM + 1 }, (_, i): Point => [FROM + i, chance(FROM + i)]);
  const even = curve(asHand).find(([, p]) => p > 0.5)![0];

  let tally = $state(27);
  const p = $derived(asHand(tally));
</script>

<div class="chart space-y-2" data-testid="chart-opener-last">
  <Plot
    label={t("learn.chart.hand.label")}
    x={[FROM, TO]}
    y={[0, 1]}
    xTicks={[20, 22, 24, 26, 28, 30, 33].map((at) => ({ at, text: String(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.chart.yourTally")}
    yName={t("learn.chart.winsEnvido")}
    lines={[
      { name: t("learn.stat.opener"), color: INK.quiero, points: curve(asHand) },
      { name: t("learn.stat.last"), color: INK.call, points: curve(asLast) },
      ...(tally < TO
        ? [
            {
              name: "",
              color: INK.quiet,
              points: [
                [tally, p],
                [tally + 1, p],
              ] as Point[],
            },
          ]
        : []),
    ]}
    marker={{ x: tally }}
    dots={[
      { x: tally, y: p, color: INK.quiero },
      ...(tally < TO ? [{ x: tally + 1, y: p, color: INK.call }] : []),
    ]}
    points={[
      {
        x: even,
        y: asHand(even),
        title: t("learn.chart.hand.p1", { tally: even }),
        text: t("learn.chart.hand.p1.text", { tally: even + 1 }),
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
      {t("learn.chart.hand.values", {
        tally,
        opener: percent(p),
        last: percent(asLast(tally)),
      })}
    </p>
  </Plot>
</div>
