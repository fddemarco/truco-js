<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { pTantoAtLeast, tantoDistribution } from "$lib/tutorial/truco";
  import { percent, PERCENT_TICKS } from "./format";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";

  /**
   * The chance of winning the envido against any hand, as mano and as pie. The mano takes the
   * ties, so the curve of the pie is the mano's one point to the right: the level line between
   * the two dots joins the reader's tanto as mano with the one that wins as much as pie.
   */
  const FROM = 20;
  const TO = 33;
  const dist = tantoDistribution();
  const asPie = (tanto: number) => 1 - pTantoAtLeast(dist, tanto);
  const asMano = (tanto: number) => asPie(tanto + 1);
  const curve = (chance: (tanto: number) => number) =>
    Array.from({ length: TO - FROM + 1 }, (_, i): Point => [FROM + i, chance(FROM + i)]);
  const even = curve(asMano).find(([, p]) => p > 0.5)![0];

  let tanto = $state(27);
  const p = $derived(asMano(tanto));
</script>

<div class="chart space-y-2" data-testid="chart-mano-pie">
  <Plot
    label={t("learn.chart.mano.label")}
    x={[FROM, TO]}
    y={[0, 1]}
    xTicks={[20, 22, 24, 26, 28, 30, 33].map((at) => ({ at, text: String(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.chart.yourTanto")}
    yName={t("learn.chart.winsEnvido")}
    lines={[
      { name: "Mano", color: INK.quiero, points: curve(asMano) },
      { name: "Pie", color: INK.canto, points: curve(asPie) },
      ...(tanto < TO
        ? [
            {
              name: "",
              color: INK.quiet,
              points: [
                [tanto, p],
                [tanto + 1, p],
              ] as Point[],
            },
          ]
        : []),
    ]}
    marker={{ x: tanto }}
    dots={[
      { x: tanto, y: p, color: INK.quiero },
      ...(tanto < TO ? [{ x: tanto + 1, y: p, color: INK.canto }] : []),
    ]}
    points={[
      {
        x: even,
        y: asMano(even),
        title: t("learn.chart.mano.p1", { tanto: even }),
        text: t("learn.chart.mano.p1.text", { tanto: even + 1 }),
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
      {t("learn.chart.mano.values", {
        tanto,
        mano: percent(p),
        pie: percent(asPie(tanto)),
      })}
    </p>
  </Plot>
</div>
