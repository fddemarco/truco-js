<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { afterSignal, afterSilence, HOLDS_ONE } from "$lib/tutorial/theory";
  import { percent, PERCENT_TICKS } from "./format";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";

  /** What the signal of the ancho of swords is worth, and what its absence is, by how often somebody
   * makes it without the card. */
  const MOST = 0.3;
  let lies = $state(5);
  let noticed = $state(80);

  const b = $derived(lies / 100);
  const n = $derived(noticed / 100);
  const curve = (chance: (lies: number) => number) =>
    Array.from({ length: 61 }, (_, i): Point => [(i / 60) * MOST, chance((i / 60) * MOST)]);
  // As many lies as truths: the signal is a coin.
  const coin = HOLDS_ONE / (1 - HOLDS_ONE);
</script>

<div class="chart space-y-2" data-testid="chart-signal">
  <Plot
    label={t("learn.seminar.signal.label")}
    x={[0, MOST]}
    y={[0, 1]}
    xTicks={[0, 0.1, 0.2, 0.3].map((at) => ({ at, text: percent(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.seminar.signal.x")}
    yName={t("learn.seminar.signal.y")}
    lines={[
      {
        name: t("learn.seminar.signal.seen"),
        color: INK.call,
        points: curve((x) => afterSignal(x)),
      },
      {
        name: t("learn.seminar.signal.silence"),
        color: INK.noQuiero,
        points: curve((x) => afterSilence(n, x)),
      },
    ]}
    rules={[
      {
        axis: "y",
        at: HOLDS_ONE,
        label: t("learn.seminar.signal.before", { p: percent(HOLDS_ONE) }),
      },
    ]}
    marker={{ x: b }}
    dots={[
      { x: b, y: afterSignal(b), color: INK.call },
      { x: b, y: afterSilence(n, b), color: INK.noQuiero },
    ]}
    points={[
      {
        x: coin,
        y: 0.5,
        title: t("learn.seminar.signal.p1", { lies: percent(coin) }),
        text: t("learn.seminar.signal.p1.text"),
      },
    ]}
    onpick={(x) => (lies = Math.round(x * 100))}
  >
    <div class="grid gap-x-5 sm:grid-cols-2">
      <Slider
        name={t("learn.seminar.signal.x")}
        min={0}
        max={MOST * 100}
        text={percent(b)}
        bind:value={lies}
      />
      <Slider
        name={t("learn.seminar.signal.noticed")}
        min={0}
        max={100}
        text={percent(n)}
        bind:value={noticed}
      />
    </div>
    <p class="rounded-lg bg-black/30 px-3 py-2 text-sm" aria-live="polite" data-testid="verdict">
      {t("learn.seminar.signal.values", {
        seen: percent(afterSignal(b)),
        silence: percent(afterSilence(n, b), 1),
      })}
    </p>
  </Plot>
</div>
