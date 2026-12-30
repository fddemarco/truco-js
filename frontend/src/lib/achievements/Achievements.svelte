<script lang="ts">
  import { onMount } from "svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { GAMES } from "$lib/games";
  import { flags } from "$lib/flags";
  import { i18n, t } from "$lib/i18n.svelte";
  import Fosforos from "$lib/shop/Fosforos.svelte";
  import PurseChip from "$lib/shop/PurseChip.svelte";
  import {
    ACHIEVEMENTS,
    collect,
    countOf,
    isShown,
    levelsReached,
    prizesOf,
    uncollected,
  } from "./award";
  import { GROUPS, MATERIALS, prizeOf, reached, type Achievement } from "./levels";
  import { medalSrc } from "./medal";
  import { connect, inPlayGames, show, sync } from "./play";

  // Every achievement of a game, by section: what counts, the level it is at, and how far the next
  // one is. The same tile for all; a hazaña has no levels, so its tile says only whether it's done.
  let { game }: { game: string } = $props();
  const entry = $derived(GAMES.find((g) => g.id === game)!);
  const sections = $derived(
    GROUPS.map((group) => ({
      group,
      tiles: ACHIEVEMENTS[game].list
        .filter((each) => each.group === group && isShown(each))
        .map(tile),
    })).filter((section) => section.tiles.length),
  );

  function tile(each: Achievement) {
    const count = countOf(game, each);
    const at = reached(each, count);
    const level = each.levels[at - 1];
    const next = each.levels[at];
    return {
      each,
      medal: medalSrc(level ? level.material : "none", each.glyph),
      level: !level
        ? null
        : level.material
          ? MATERIALS[level.material][i18n.locale]
          : t("achievements.done"),
      // A hazaña isn't on its way: it happens or it doesn't.
      next: next?.material
        ? next.label
          ? t("achievements.nextIs", { goal: next.label[i18n.locale] })
          : t("achievements.next", {
              n: count,
              goal: next.goal,
              level: MATERIALS[next.material][i18n.locale],
            })
        : null,
      // What the next level pays, where there is a shop to spend it.
      prize: next && flags.shop ? prizeOf(next) : null,
      // What the levels it has pay, until it is collected.
      due: prizesOf(uncollected(game, each)),
      share: next?.material && !next.label ? count / next.goal : null,
    };
  }

  // Google Play: null while nobody knows whether the player is signed in there.
  let connected = $state<boolean | null>(null);
  let failed = $state(false);
  onMount(async () => {
    if (inPlayGames) connected = await sync(levelsReached());
  });
  async function onConnect() {
    connected = await connect(levelsReached());
    failed = !connected;
  }
</script>

<div class="theme-table mx-auto max-w-4xl">
  <div class="table-panel space-y-7 rounded-2xl p-4 sm:p-6">
    <PageHeader
      title={t("achievements.title")}
      intro={t("achievements.intro")}
      back={entry.href ?? `/${game}`}
      backLabel={entry.name}
    >
      {#snippet aside()}
        {#if flags.shop}<PurseChip />{/if}
        {#if connected !== null}
          <div>
            <button type="button" class="btn" onclick={connected ? show : onConnect}
              >{t(connected ? "achievements.playShow" : "achievements.playConnect")}</button
            >
            <p class="text-sm text-amber-100" role="status">
              {#if failed}{t("achievements.playFailed")}{/if}
            </p>
          </div>
        {/if}
      {/snippet}
    </PageHeader>

    {#each sections as { group, tiles } (group)}
      <section aria-labelledby="achievements-{group}">
        <h2 id="achievements-{group}" class="text-lg font-black text-amber-200">
          {t(`achievements.${group}`)}
        </h2>
        <p class="mb-3 text-sm text-amber-100/80">{t(`achievements.${group}Hint`)}</p>
        <ul class="grid gap-3 sm:grid-cols-2">
          {#each tiles as { each, medal, level, next, prize, due, share } (each.id)}
            <li
              id="achievement-{each.id}"
              class="tile"
              class:won={level}
              class:due
              data-testid="achievement-{each.id}"
            >
              <img src={medal} alt="" class="h-16 w-16 shrink-0" />
              <div class="min-w-0 flex-1">
                <h3 class="flex flex-wrap items-baseline justify-between gap-x-3 font-bold">
                  <span class="text-amber-50">{each.name[i18n.locale]}</span>
                  {#if level}<span class="text-sm text-amber-300">{level}</span>{/if}
                </h3>
                <p class="text-sm leading-snug text-amber-100/85">{each.text[i18n.locale]}</p>
                {#if share !== null}
                  <div class="bar" aria-hidden="true">
                    <div style:width="{share * 100}%"></div>
                  </div>
                {/if}
                {#if next || prize}
                  <p class="mt-1 flex items-center justify-between text-xs text-amber-200/80">
                    <span>{next}</span>{#if prize}<Fosforos n={prize} />{/if}
                  </p>
                {/if}
              </div>
              {#if due}
                <button
                  type="button"
                  class="flex min-h-12 shrink-0 flex-col items-center justify-center rounded-xl bg-amber-400 px-3 py-1 text-sm font-black text-amber-950 shadow hover:bg-amber-300"
                  aria-label="{t('achievements.collect')}: {each.name[i18n.locale]}, {t(
                    'shop.matches',
                    { n: due },
                  )}"
                  onclick={() => collect(game, each)}
                  >{t("achievements.collect")}<Fosforos n={due} /></button
                >
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
</div>

<style>
  .tile {
    /* Come to from a notice, it isn't at the very edge. */
    scroll-margin-top: 1.5rem;
    display: flex;
    align-items: center;
    gap: 0.9rem;
    border-radius: 1rem;
    border: 2px solid rgb(255 236 200 / 0.14);
    padding: 0.75rem;
    background: rgb(0 0 0 / 0.25);
  }
  .tile.won {
    border-color: rgb(255 200 80 / 0.45);
  }
  .tile.due {
    border-color: var(--color-amber-400);
  }
  .bar {
    margin-top: 0.4rem;
    height: 0.35rem;
    overflow: hidden;
    border-radius: 1rem;
    background: rgb(0 0 0 / 0.4);
  }
  .bar div {
    height: 100%;
    border-radius: inherit;
    background: var(--color-amber-400);
  }
</style>
