<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { hiddenDeals } from "$lib/tutorial/theory";
  import { count, power } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";

  /** How many deals fit what the reader sees, as the others show their cards: on a scale of powers
   * of ten, where the same step down is always the same share gone. */
  const TABLES = [1, 3, 5];
  let table = $state(0);
  let played = $state(0);

  const others = $derived(TABLES[table]);
  const all = $derived(3 * others);
  const shown = $derived(Math.min(played, all));
  const curve = $derived(
    Array.from({ length: all + 1 }, (_, i): Point => [i, Math.log10(hiddenDeals(others, i))]),
  );
</script>

<div class="chart space-y-2" data-testid="chart-hidden-deals">
  <Pick label={t("learn.seminar.table")} options={["1 v 1", "2 v 2", "3 v 3"]} bind:value={table} />
  <Plot
    label={t("learn.seminar.hidden.label")}
    x={[0, all]}
    y={[0, [5, 12, 20][table]]}
    xTicks={Array.from({ length: 4 }, (_, i) => ({
      at: i * others,
      text: String(i * others),
    }))}
    yTicks={[
      [0, 1, 2, 3, 4],
      [0, 3, 6, 9],
      [0, 6, 12, 18],
    ][table].map((at) => ({ at, text: power(at) }))}
    xName={t("learn.seminar.hidden.x")}
    yName={t("learn.seminar.hidden.y")}
    lines={[{ name: t("learn.seminar.hidden.y"), color: INK.canto, points: curve }]}
    marker={{ x: shown }}
    dots={[{ x: shown, y: curve[shown][1], color: INK.canto }]}
    points={[
      {
        x: others,
        y: curve[others][1],
        title: t("learn.seminar.hidden.p1"),
        text: t("learn.seminar.hidden.p1.text", {
          n: count(hiddenDeals(others, 0) / hiddenDeals(others, others)),
        }),
      },
    ]}
    onpick={(x) => (played = Math.round(x))}
  >
    <Slider
      name={t("learn.seminar.hidden.x")}
      min={0}
      max={all}
      text={String(shown)}
      bind:value={() => shown, (v) => (played = v)}
    />
    <p class="rounded-lg bg-black/30 px-3 py-2 text-sm" aria-live="polite" data-testid="verdict">
      {t("learn.seminar.hidden.values", { n: count(hiddenDeals(others, shown)) })}
    </p>
  </Plot>
</div>
