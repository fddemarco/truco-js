<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { CIRCLE, CIRCLE_WINS } from "$lib/tutorial/paper";
  import { against, circleMix } from "$lib/tutorial/theory";
  import Bars from "./Bars.svelte";
  import CriticalPoints from "./CriticalPoints.svelte";
  import { percent } from "./format";
  import { INK } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /** Three that beat each other in a circle: the reader mixes them, and the bars say what each one
   * would win against the mix. Only at one mix does no reply gain. */
  const fair = circleMix(CIRCLE_WINS).map((share) => Math.round(share * 100));
  let champion = $state(100);
  let asked = $state(0);

  const hunter = $derived(Math.min(asked, 100 - champion));
  const mix = $derived([champion, hunter, 100 - champion - hunter].map((v) => v / 100));
  const wins = $derived(against(CIRCLE_WINS, mix));
  const best = $derived(wins.indexOf(Math.max(...wins)));
  const even = $derived(wins[best] < 0.505);
  const name = (i: number) => t(`learn.paper.${CIRCLE[i]}`);
</script>

<div class="chart space-y-2" data-testid="chart-cycle">
  <Bars
    label={t("learn.seminar.cycle.label")}
    max={1}
    rows={wins.map((value, i) => ({
      name: name(i),
      bars: [{ value, text: percent(value), color: i === best && !even ? INK.canto : INK.quiet }],
    }))}
  />
  <div class="grid gap-x-5 sm:grid-cols-2">
    <Slider
      name={t("learn.seminar.cycle.share", { who: name(0) })}
      min={0}
      max={100}
      text={percent(mix[0])}
      bind:value={champion}
    />
    <Slider
      name={t("learn.seminar.cycle.share", { who: name(1) })}
      min={0}
      max={100 - champion}
      text={percent(mix[1])}
      bind:value={() => hunter, (v) => (asked = v)}
    />
  </div>
  <p class="text-sm text-amber-100/85">
    {t("learn.seminar.cycle.rest", { who: name(2), share: percent(mix[2]) })}
  </p>
  <Verdict
    move={even
      ? t("learn.seminar.cycle.even")
      : t("learn.seminar.cycle.beaten", { who: name(best) })}
    color={even ? INK.quiet : INK.canto}
  >
    {t("learn.seminar.cycle.values", { wins: percent(wins[best], 1) })}
  </Verdict>
  <CriticalPoints
    points={[
      {
        title: t("learn.seminar.cycle.p1"),
        text: t("learn.seminar.cycle.p1.text", {
          a: percent(fair[0] / 100),
          b: percent(fair[1] / 100),
          c: percent(fair[2] / 100),
        }),
      },
    ]}
    onpick={() => {
      champion = fair[0];
      asked = fair[1];
    }}
  />
</div>
