<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { answersToTruco, gains, update } from "$lib/tutorial/theory";
  import { percent, PERCENT_TICKS } from "./format";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /** A policy that answers a truco, from knowing nothing to sure: the exact solution of each
   * update, with every answer valued on the same cards. */
  const STEPS = 20;
  let chance = $state(35);
  let fold = $state(30);
  let brake = $state(5);
  let at = $state(5);

  const q = $derived(answersToTruco(chance / 100, fold / 100));
  const g = $derived(gains(q));
  const path = $derived.by(() => {
    const steps = [[1 / 3, 1 / 3, 1 / 3]];
    for (let i = 0; i < STEPS; i++) steps.push(update(steps[i], g, brake));
    return steps;
  });
  const MOVES = [
    { name: "No quiero", color: INK.noQuiero },
    { name: "Quiero", color: INK.quiero },
    { name: "Retruco", color: INK.canto },
  ];
  const best = $derived(q.indexOf(Math.max(...q)));
  const settled = $derived(path.findIndex((policy) => policy[best] > 0.5));
</script>

<div class="chart space-y-2" data-testid="chart-update">
  <Plot
    label={t("learn.seminar.update.label")}
    x={[0, STEPS]}
    y={[0, 1]}
    xTicks={[0, 5, 10, 15, 20].map((v) => ({ at: v, text: String(v) }))}
    yTicks={PERCENT_TICKS.map((v) => ({ at: v, text: percent(v) }))}
    xName={t("learn.seminar.update.x")}
    yName={t("learn.seminar.update.y")}
    lines={MOVES.map((move, i) => ({
      ...move,
      points: path.map((policy, step): Point => [step, policy[i]]),
    }))}
    marker={{ x: at }}
    dots={MOVES.map((move, i) => ({ x: at, y: path[at][i], color: move.color }))}
    points={settled > 0
      ? [
          {
            x: settled,
            y: path[settled][best],
            title: t("learn.seminar.update.p1", { move: MOVES[best].name, n: settled }),
            text: t("learn.seminar.update.p1.text"),
          },
        ]
      : []}
    onpick={(x) => (at = Math.round(x))}
  >
    <div class="grid gap-x-5 sm:grid-cols-2">
      <Slider
        name={t("learn.chart.chance")}
        min={0}
        max={100}
        text={percent(chance / 100)}
        bind:value={chance}
      />
      <Slider
        name={t("learn.seminar.update.fold")}
        min={0}
        max={100}
        text={percent(fold / 100)}
        bind:value={fold}
      />
      <Slider
        name={t("learn.seminar.update.brake")}
        min={1}
        max={20}
        text={String(brake)}
        bind:value={brake}
      />
      <Slider
        name={t("learn.seminar.update.x")}
        min={0}
        max={STEPS}
        text={String(at)}
        bind:value={at}
      />
    </div>
    <Verdict move={MOVES[best].name} color={MOVES[best].color}>
      {t("learn.seminar.update.values", {
        no: percent(q[0], 1),
        yes: percent(q[1], 1),
        raise: percent(q[2], 1),
      })}
    </Verdict>
  </Plot>
</div>
