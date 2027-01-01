<script lang="ts">
  import { i18n, t } from "$lib/i18n.svelte";
  import {
    ABLATION,
    GUESSES,
    LEAGUE,
    MATCHES,
    ONE_HABIT,
    ORIGINS,
    PLAYERS,
  } from "$lib/tutorial/paper";
  import type { PaperBar } from "$lib/tutorial/levels";
  import Bars, { type BarRow } from "./Bars.svelte";
  import { percent, signed } from "./format";
  import Pick from "./Pick.svelte";
  import { INK } from "./Plot.svelte";

  /** The paper's tables (`$lib/tutorial/paper`) as bars, one cut of each at a time. */
  let { chart }: { chart: PaperBar } = $props();

  /** Which cut of the table, by its button. */
  let cut = $state(0);

  const number = (v: number, digits: number) =>
    v.toLocaleString(i18n.locale, { maximumFractionDigits: digits });
  const one = (name: string, value: number, text: string, color: string = INK.canto): BarRow => ({
    name,
    bars: [{ value, text, color }],
  });

  const view = $derived.by(
    (): {
      cuts?: string[];
      max: number;
      rows: BarRow[];
      legend?: { name: string; color: string }[];
    } => {
      switch (chart) {
        case "ablation":
          return {
            cuts: [t("learn.seminar.ablation.heldOut"), t("learn.seminar.ablation.pool")],
            max: 30,
            rows: ABLATION.map(({ id, pool, heldOut }) => {
              const gain = cut ? pool : heldOut;
              return one(t(`learn.paper.ablation.${id}`), gain, signed(gain));
            }),
          };
        case "guesses":
          // e^H: among how many equally likely cards it would be as hard to guess.
          return {
            cuts: [t("learn.seminar.guesses.cards"), t("learn.seminar.guesses.nats")],
            max: cut ? 2.5 : 12,
            legend: [
              { name: t("learn.seminar.guesses.rules"), color: INK.quiero },
              { name: t("learn.seminar.guesses.itself"), color: INK.canto },
            ],
            rows: GUESSES.map(({ id, rules, itself }) => ({
              name: t(`learn.paper.guesses.${id}`),
              bars: [rules, itself].map((nats, i) => ({
                value: cut ? nats : Math.exp(nats),
                text: cut ? number(nats, 2) : number(Math.exp(nats), 1),
                color: i ? INK.canto : INK.quiero,
              })),
            })),
          };
        case "oneHabit":
          return {
            max: 1,
            rows: ONE_HABIT.map(({ id, wins }) =>
              one(
                t(`learn.paper.habit.${id}`),
                wins / 100,
                percent(wins / 100, 1),
                wins > 50 ? INK.canto : INK.quiet,
              ),
            ),
          };
        case "matches":
          return {
            cuts: PLAYERS.map((id) => t(`learn.paper.${id}`)),
            max: 1,
            rows: PLAYERS.flatMap((id, i) => {
              const wins = MATCHES[cut][i];
              if (wins === null) return [];
              const color = wins >= 50 ? INK.canto : INK.quiet;
              return one(t(`learn.paper.${id}`), wins / 100, percent(wins / 100), color);
            }),
          };
        case "league":
          return {
            max: 1,
            rows: LEAGUE.map(({ id, runs }) => {
              const mean = runs.reduce((sum: number, v) => sum + v, 0) / runs.length / 100;
              return one(t(`learn.paper.league.${id}`), mean, percent(mean, 1));
            }),
          };
        case "origins": {
          const from = cut ? ORIGINS.hunter : ORIGINS.people;
          return {
            cuts: [t("learn.seminar.origins.people"), t("learn.seminar.origins.hunter")],
            max: cut ? 20 : 100,
            legend: [
              { name: t("learn.seminar.origins.winner"), color: INK.canto },
              { name: t("learn.seminar.origins.loser"), color: INK.quiet },
            ],
            rows: (["envido", "truco"] as const).map((bet) => ({
              name: bet === "envido" ? "Envido" : "Truco",
              bars: from[bet].map((points, i) => ({
                value: points,
                text: number(points, 1),
                color: i ? INK.quiet : INK.canto,
              })),
            })),
          };
        }
      }
    },
  );
</script>

<div class="chart space-y-2" data-testid="chart-{chart}">
  {#if view.cuts}
    <Pick label={t(`learn.seminar.${chart}.label`)} options={view.cuts} bind:value={cut} />
  {/if}
  <p class="text-sm text-amber-100/85">{t(`learn.seminar.${chart}.label`)}</p>
  <Bars
    label={t(`learn.seminar.${chart}.label`)}
    max={view.max}
    rows={view.rows}
    legend={view.legend}
  />
</div>
