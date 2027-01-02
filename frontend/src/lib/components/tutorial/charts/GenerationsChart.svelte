<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { GENERATIONS } from "$lib/tutorial/paper";
  import { percent } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";

  /** Each generation against rivals it never met. One setting at a time: each has its own rivals,
   * so the two lines can't be compared. */
  const SETTINGS = [GENERATIONS.signals, GENERATIONS.shared];
  let setting = $state(0);
  let picked = $state(2);

  const wins = $derived(SETTINGS[setting]);
  const generation = $derived(Math.min(picked, wins.length));
</script>

<div class="chart space-y-2" data-testid="chart-generations">
  <Pick
    label={t("learn.seminar.generations.setting")}
    options={[t("learn.seminar.generations.signals"), t("learn.seminar.generations.shared")]}
    bind:value={setting}
  />
  <Plot
    label={t("learn.seminar.generations.label")}
    x={[1, wins.length]}
    y={[0.8, 1]}
    xTicks={wins.map((_, i) => ({ at: i + 1, text: String(i + 1) }))}
    yTicks={[0.8, 0.85, 0.9, 0.95, 1].map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.seminar.generations.x")}
    yName={t("learn.seminar.generations.y")}
    lines={[
      {
        name: t("learn.seminar.generations.y"),
        color: INK.call,
        points: wins.map((v, i): Point => [i + 1, v / 100]),
      },
    ]}
    marker={{ x: generation }}
    dots={[{ x: generation, y: wins[generation - 1] / 100, color: INK.call }]}
    points={[
      {
        x: 2,
        y: wins[1] / 100,
        title: t("learn.seminar.generations.p1"),
        text: t("learn.seminar.generations.p1.text"),
      },
    ]}
    onpick={(x) => (picked = Math.round(x))}
  >
    <Slider
      name={t("learn.seminar.generations.x")}
      min={1}
      max={wins.length}
      text={String(generation)}
      bind:value={() => generation, (v) => (picked = v)}
    />
    <p class="rounded-lg bg-black/30 px-3 py-2 text-sm" aria-live="polite" data-testid="verdict">
      {t("learn.seminar.generations.values", {
        n: generation,
        wins: percent(wins[generation - 1] / 100, 1),
      })}
    </p>
  </Plot>
</div>
