<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import type { Character } from "$lib/avatar/avatar";
  import Icon from "$lib/components/Icon.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import { warmLocalTable } from "$lib/local/server";
  import { variantsOf } from "$lib/setup/variants";
  import { canStillWin, matchesEach, standings } from "./league";
  import { deal, lookBack, scoringFor } from "./partido";
  import { ratedBot } from "$lib/bots/roster";
  import { openedBy } from "./opens";
  import Practice from "./Practice.svelte";
  import Positions from "./Positions.svelte";
  import Prizes from "./Prizes.svelte";
  import { leaguePrizes, SECRET } from "./prizes";
  import RocaSays from "./RocaSays.svelte";
  import {
    catchUp,
    nextIn,
    seriesState,
    startLeague,
    startSeries,
    finalIsOpen,
    story,
    tierOf,
    isTravelling,
    newlyBested,
    versionIn,
    type Kind,
  } from "./story.svelte";
  import { championOf, FINAL_TARGET, hasFlags, ROCA, TIER_IDS, toWin, type TierId } from "./tiers";
  import StoryWait from "./StoryWait.svelte";
  import Versus from "./Versus.svelte";

  // One league: what the player plays now, with a single button, over the table of positions.
  // Once it is won, the series against its champion, where there is one, opens above everything.
  let {
    id,
    me,
    left,
  }: {
    id: TierId;
    me: { name: string; character: Character };
    /** The milliseconds until the next partido can be played. */
    left: number;
  } = $props();

  // svelte-ignore state_referenced_locally
  const tier = tierOf(id);
  const champion = championOf(tier);

  const league = $derived(story().leagues[id]);
  const next = $derived(nextIn(id));
  const rows = $derived(league ? standings(tier, league) : []);
  const series = $derived(seriesState(id));
  const partidos = $derived<[number, number]>(story().series[id] ?? [0, 0]);
  const after = $derived(TIER_IDS[TIER_IDS.indexOf(id) + 1]);
  /** The partido left on a table: this league's goes on, and another's comes first. */
  const table = $derived(story().table);

  const atLeague = $derived(table?.tier === id && ["match", "playoff"].includes(table.kind));

  /** The bots that the last partido opened. */
  const opened = $derived(
    openedBy(newlyBested() ?? "").flatMap((key) => ratedBot(key)?.label[i18n.locale] ?? []),
  );

  let busy = $state(false);
  let error = $state<string | null>(null);
  let gone = $state(false);
  let asking = $state(false);

  onMount(() => {
    warmLocalTable();
    void lookBack().then((how) => (gone = how === "gone"));
    void catchUp(id);
  });

  async function play(kind: Kind, rival: number) {
    busy = true;
    error = null;
    const dealt = await deal(id, kind, rival);
    if ("error" in dealt) {
      error = dealt.error;
      busy = false;
    } else await goto(dealt.path);
  }
  function restart() {
    asking = false;
    gone = false;
    startLeague(id);
  }
</script>

{#snippet playButton(kind: Kind, rival: number)}
  {@const here = table?.tier === id && table.kind === kind}
  {#if kind === "match" && left && !table}
    <StoryWait
      {id}
      {left}
      place={isTravelling(id) ? tier.rivals[rival - 1].place[i18n.locale] : null}
    />
  {:else if table && !here}
    <p class="text-amber-100">
      {t("truco.story.elsewhere", { league: t(`truco.story.${table.tier}`) })}
    </p>
    <a class="btn btn-primary big" href="/play/{table.id}">{t("truco.story.resume")}</a>
  {:else}
    <button
      type="button"
      class="btn btn-primary big"
      disabled={busy}
      onclick={() => play(kind, rival)}
      >{t(here ? "truco.story.resume" : "truco.story.play")}</button
    >
  {/if}
  {#if error}<p class="font-semibold text-red-700" role="alert">{error}</p>{/if}
{/snippet}

{#snippet championSeries()}
  {#if champion && tier.series && series !== "locked"}
    <section class="box space-y-4 text-center" aria-labelledby="story-series">
      <h2 id="story-series" class="text-xl font-black text-amber-200">
        {t("truco.story.series", { name: champion.name })}
      </h2>
      <Versus {me} rival={champion} won={partidos} flags={hasFlags(id)} />
      {#if series === "playing"}
        <p class="mx-auto max-w-prose">
          {t("truco.story.seriesText", {
            name: champion.name,
            best: tier.series.bestOf,
            target: tier.series.target,
            need: toWin(tier.series.bestOf),
          })}
        </p>
        {@render playButton("series", tier.rivals.length)}
      {:else}
        <p>
          {t(series === "won" ? "truco.story.seriesWon" : "truco.story.seriesLost", {
            name: champion.name,
            mine: partidos[0],
            theirs: partidos[1],
          })}
        </p>
        {#if series === "won"}<Prizes won={[champion.character]} />{/if}
        <button
          type="button"
          class="btn {series === 'lost' ? 'btn-primary big' : ''}"
          onclick={() => startSeries(id)}>{t("truco.story.seriesAgain")}</button
        >
      {/if}
    </section>
  {/if}
{/snippet}

<!-- After the world champion, the true one. -->
{#snippet lastPartido()}
  <section class="box space-y-4 text-center" aria-labelledby="story-final">
    <h2 id="story-final" class="text-xl font-black text-amber-200">{t("truco.story.final")}</h2>
    <div class="text-left"><RocaSays was text={t("truco.story.final.roca")} /></div>
    <Versus {me} rival={ROCA} flags />
    {#if story().final}
      <p>{t("truco.story.finalWon")}</p>
      <Prizes won={[SECRET]} />
    {:else}
      <p>{t("truco.story.to", { target: FINAL_TARGET })}</p>
    {/if}
    {@render playButton("final", tier.rivals.length)}
  </section>
{/snippet}

<div class="min-w-0 space-y-5">
  {#if after === undefined && finalIsOpen()}{@render lastPartido()}{/if}
  {#if gone}
    <div class="box" role="status">
      <p class="font-bold text-amber-200">{t("truco.story.goneTitle")}</p>
      <p>{t("truco.story.gone")}</p>
    </div>
  {/if}

  {#if opened.length}
    <a class="box flex items-center gap-3 font-bold text-amber-200" href="/truco/local">
      <Icon name="bot" class="h-6 w-6 shrink-0" />
      <span role="status">{t("truco.story.opened", { bots: opened.join(", ") })}</span>
    </a>
  {/if}

  {#if !league}
    <p class="font-semibold text-amber-300">
      {tier.legs === 2
        ? t("truco.story.format", { rivals: tier.rivals.length, target: tier.target })
        : t("truco.story.formatBest", {
            rivals: tier.rivals.length,
            best: tier.bestOf,
            target: tier.target,
          })}
    </p>
    <RocaSays text={t(`truco.story.${id}.roca`)} />
    <button type="button" class="btn btn-primary big" onclick={restart}
      >{t("truco.story.begin")}</button
    >
    <Practice {id} />
    {@render championSeries()}
  {:else}
    <div class="space-y-5">
      <section class="space-y-4 text-center" aria-live="polite">
        {#if !next}
          <p class="py-8">{t("truco.story.others")}</p>
        {:else if next.kind === "won"}
          <h2 class="text-2xl font-black text-amber-200">{t("truco.story.wonTitle")}</h2>
          {#if after}
            <p>{t("truco.story.wonNext", { league: t(`truco.story.${after}`) })}</p>
            <a class="btn btn-primary big" href="/truco/story/{after}"
              >{t("truco.story.goNext", { league: t(`truco.story.${after}`) })}</a
            >
          {:else}
            <p>{t("truco.story.wonAll")}</p>
          {/if}
          <Prizes won={leaguePrizes(id)} />
        {:else if next.kind === "lost"}
          <h2 class="text-2xl font-black text-amber-200">
            {t("truco.story.lostTitle", { place: next.place, teams: rows.length })}
          </h2>
          <p>{t("truco.story.lost")}</p>
          <button type="button" class="btn btn-primary big" onclick={restart}
            >{t("truco.story.again")}</button
          >
        {:else}
          {@const rival = tier.rivals[next.rival - 1]}
          {@const version = versionIn(id, next.rival)}
          {@const scoring = scoringFor(id, next.kind, rival, version)}
          {@const best = next.kind === "match" ? league.bestOf : 1}
          <div>
            <h2 class="text-xl font-black text-amber-200">
              {next.kind === "playoff"
                ? t("truco.story.playoff")
                : t("truco.story.next", {
                    n: next.leg * tier.rivals.length + next.rival,
                    total: matchesEach(tier, league),
                  })}
            </h2>
            <p class="font-semibold text-amber-100">
              {best > 1
                ? t("truco.story.best", { best, target: scoring.target })
                : t("truco.story.to", { target: scoring.target })}
            </p>
          </div>
          {#if next.kind === "playoff"}<p>{t("truco.story.playoffText")}</p>{/if}
          <Versus {me} {rival} won={best > 1 ? next.won : null} flags={hasFlags(id)} />
          {#if version && next.kind === "match"}
            <div class="box text-left">
              <h3 class="font-bold text-amber-200">
                {t("truco.story.version", { version: t(`version.${version}`) })}
              </h3>
              <dl class="mt-1 space-y-2 text-sm">
                {#each variantsOf(scoring) as variant (variant)}
                  <div>
                    <dt class="font-semibold text-amber-50">{t(`variant.${variant}.name`)}</dt>
                    <dd class="text-amber-100/85">{t(`variant.${variant}`)}</dd>
                  </div>
                {/each}
              </dl>
            </div>
          {/if}
          {@render playButton(next.kind, next.rival)}
          {#if !canStillWin(tier, league)}<p>{t("truco.story.out")}</p>{/if}
        {/if}
      </section>
      {@render championSeries()}
      {#if !atLeague}<Practice {id} />{/if}
      <div class="space-y-4">
        <Positions {tier} {rows} {me} />
        {#if next && next.kind !== "lost" && league.matches.length && !atLeague}
          {#if asking}
            <div class="box space-y-3">
              <p>{t("truco.story.againText")}</p>
              <div class="flex flex-wrap gap-2">
                <button type="button" class="btn" onclick={() => (asking = false)}
                  >{t("truco.story.cancel")}</button
                >
                <button type="button" class="btn btn-primary" onclick={restart}
                  >{t("truco.story.againYes")}</button
                >
              </div>
            </div>
          {:else}
            <button type="button" class="btn" onclick={() => (asking = true)}
              >{t("truco.story.again")}</button
            >
          {/if}
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .big {
    width: 100%;
    max-width: 24rem;
    justify-content: center;
    padding-block: 0.75rem;
    font-size: 1.125rem;
  }
  .box {
    border: 1px solid rgb(255 236 200 / 0.18);
    border-radius: 1rem;
    padding: 1rem;
    background: rgb(0 0 0 / 0.25);
  }
</style>
