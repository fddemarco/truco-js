<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { answersToEnvido, faltaPaysFrom } from "$lib/tutorial/theory";
  import { percent, PERCENT_TICKS } from "./format";
  import Plot, { INK, type Point } from "./Plot.svelte";
  import Slider from "./Slider.svelte";
  import Verdict from "./Verdict.svelte";

  /** The three answers to an envido, in chances of winning the partido, by the tanto from which the
   * rival would accept a falta: the more they fold, the less the reader's own tanto matters. */
  const TOP = 33;
  let tanto = $state(20);
  let opens = $state(20);
  let asks = $state(31);

  const calls = $derived(Math.max(asks, opens));
  const now = $derived(answersToEnvido(tanto, opens, calls));
  const xs = $derived(Array.from({ length: TOP - opens + 1 }, (_, i) => opens + i));
  const curve = (value: "refuse" | "accept" | "falta") =>
    xs.map((x): Point => [x, answersToEnvido(tanto, opens, x)[value]]);
  const MOVES = [
    { id: "refuse", name: "No quiero", color: INK.noQuiero },
    { id: "accept", name: "Quiero", color: INK.quiero },
    { id: "falta", name: "Falta envido", color: INK.canto },
  ] as const;
  const best = $derived(MOVES.reduce((a, b) => (now[b.id] > now[a.id] ? b : a)));
  const from = $derived(faltaPaysFrom(tanto, opens));
</script>

<div class="chart space-y-2" data-testid="chart-falta-raise">
  <Plot
    label={t("learn.seminar.falta.label")}
    x={[opens, TOP]}
    y={[0, 1]}
    xTicks={xs
      .filter((x) => (TOP - x) % (TOP - opens > 7 ? 3 : 1) === 0)
      .map((at) => ({ at, text: String(at) }))}
    yTicks={PERCENT_TICKS.map((at) => ({ at, text: percent(at) }))}
    xName={t("learn.seminar.falta.calls")}
    yName={t("learn.seminar.falta.y")}
    lines={MOVES.map(({ id, name, color }) => ({ name, color, points: curve(id) }))}
    marker={{ x: calls }}
    dots={MOVES.map(({ id, color }) => ({ x: calls, y: now[id], color }))}
    points={from === null
      ? []
      : [
          {
            x: from,
            y: answersToEnvido(tanto, opens, from).falta,
            title: t("learn.seminar.falta.p1", { calls: from }),
            text: t("learn.seminar.falta.p1.text"),
          },
        ]}
    onpick={(x) => (asks = Math.round(x))}
    height={240}
  >
    <div class="grid gap-x-5 sm:grid-cols-2">
      <Slider
        name={t("learn.chart.yourTanto")}
        min={0}
        max={TOP}
        text={String(tanto)}
        bind:value={tanto}
      />
      <Slider
        name={t("learn.seminar.falta.opens")}
        min={20}
        max={30}
        text={String(opens)}
        bind:value={opens}
      />
    </div>
    <Slider
      name={t("learn.seminar.falta.calls")}
      min={opens}
      max={TOP}
      text={String(calls)}
      bind:value={() => calls, (v) => (asks = v)}
    />
    <Verdict move={best.name} color={best.color}>
      {t("learn.seminar.falta.values", {
        fold: percent(now.fold),
        falta: percent(now.falta),
        yes: percent(now.accept),
        no: percent(now.refuse),
      })}
    </Verdict>
  </Plot>
</div>
