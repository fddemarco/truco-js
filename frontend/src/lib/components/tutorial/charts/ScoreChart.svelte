<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { breakEven, matchChance, scoreBreakEven, TARGET } from "$lib/tutorial/truco";
  import { percent, TRUCOS } from "./format";
  import Pick from "./Pick.svelte";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /** The bar for accepting a truco counted in matches, by the score, against the points one. */
  const LAST = TARGET - 1;
  let call = $state(0);
  let mine = $state(20);
  let theirs = $state(27);

  const s = $derived(TRUCOS[call]);
  const flat = $derived(breakEven(s.accepted, s.noAccepted));
  const bar = $derived(scoreBreakEven(mine, theirs, s.accepted, s.noAccepted));
  const curve = $derived(
    Array.from({ length: LAST + 1 }, (_, i): Point => [
      i,
      scoreBreakEven(mine, i, s.accepted, s.noAccepted),
    ]),
  );

  // Where refusing already gives the match away, and where the score starts asking for less
  // than the points do, when it is far enough from the other to be read apart.
  const points = $derived.by(() => {
    const gone = TARGET - s.noAccepted;
    const list = [
      {
        x: gone,
        y: scoreBreakEven(mine, gone, s.accepted, s.noAccepted),
        title: t("learn.chart.score.p1", { theirs: gone }),
        text: t("learn.chart.score.p1.text"),
      },
    ];
    const under = curve.findIndex(([, need], i) => i > 0 && need < flat && curve[i - 1][1] >= flat);
    if (under > 0 && gone - under > 2)
      list.push({
        x: under,
        y: curve[under][1],
        title: t("learn.chart.score.p2", { theirs: under }),
        text: t("learn.chart.score.p2.text"),
      });
    return list;
  });
</script>

<div class="chart space-y-2" data-testid="chart-score">
  <Pick label={t("learn.stat.call")} options={TRUCOS.map((k) => k.name)} bind:value={call} />
  <Plot
    label={t("learn.chart.score.label", { call: s.name, mine })}
    x={[0, LAST]}
    y={[0, 0.6]}
    xTicks={[0, 5, 10, 15, 20, 25, 29].map((at) => ({ at, text: String(at) }))}
    yTicks={[0, 0.2, 0.4, 0.6].map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.chart.theirPoints")}
    yName={t("learn.chart.needed")}
    lines={[{ name: t("learn.chart.score.match"), color: INK.call, points: curve }]}
    regions={[
      {
        name: "Quiero",
        color: INK.quiero,
        points: [...curve, [LAST, 0.6], [0, 0.6]],
        label: [LAST / 2, 0.5],
      },
      {
        name: "No quiero",
        color: INK.noQuiero,
        points: [...curve, [LAST, 0], [0, 0]],
        label: [LAST / 2, Math.min(...curve.slice(8, 22).map((c) => c[1])) / 2 - 0.015],
      },
    ]}
    rules={[
      {
        axis: "y",
        at: flat,
        label: t("learn.chart.score.points", { bar: percent(flat, 1) }),
        below: true,
      },
    ]}
    marker={{ x: theirs }}
    dots={[{ x: theirs, y: bar, color: INK.call }]}
    {points}
    onpick={(x) => (theirs = Math.round(x))}
  >
    <div class="grid gap-x-5 sm:grid-cols-2">
      <Slider
        name={t("learn.chart.yourPoints")}
        min={0}
        max={LAST}
        text={String(mine)}
        bind:value={mine}
      />
      <Slider
        name={t("learn.chart.theirPoints")}
        min={0}
        max={LAST}
        text={String(theirs)}
        bind:value={theirs}
      />
    </div>
    <Verdict move={t("learn.chart.score.from", { bar: percent(bar) })} color={INK.quiero}>
      {t("learn.chart.score.values", {
        win: percent(matchChance(mine + s.accepted, theirs)),
        lose: percent(matchChance(mine, theirs + s.accepted)),
        refuse: percent(matchChance(mine, theirs + s.noAccepted)),
      })}
    </Verdict>
  </Plot>
</div>
