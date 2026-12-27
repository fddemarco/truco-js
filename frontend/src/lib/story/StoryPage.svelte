<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { GAMES } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import LeaguePage from "./LeaguePage.svelte";
  import Comic from "./comics/Comic.svelte";
  import type { ComicId } from "./comics/comics";
  import { comicDue, comicsOf, isOpen, look, readComic, story, waitLeft } from "./story.svelte";
  import StoryMap from "./StoryMap.svelte";
  import { TIER_IDS, type TierId } from "./tiers";

  // The story's screen: the map of a league, and the league beside it (under it on a phone).
  let { id }: { id: TierId } = $props();

  const me = $derived({ name: profile.name || t("truco.story.you"), character: look() });

  // The comic that comes now, or the league's again, one after another, when they are asked for.
  let again = $state<ComicId[]>([]);
  const comic = $derived(again[0] ?? comicDue(id));

  // The clock of a trip. It only runs while there is something to wait for.
  let now = $state(Date.now());
  const left = $derived(waitLeft(id, now));
  const whole = $derived((story().waits[id]?.minutes ?? 0) * 60_000);
  $effect(() => {
    void [id, story().waits];
    now = Date.now();
    const clock = setInterval(() => {
      now = Date.now();
      if (!waitLeft(id, now)) clearInterval(clock);
    }, 1000);
    return () => clearInterval(clock);
  });
</script>

<div class="theme-table mx-auto max-w-6xl">
  <div class="table-panel space-y-4 rounded-2xl p-4 sm:p-6">
    <PageHeader
      title={t(`truco.story.${id}`)}
      back="/truco"
      backLabel={GAMES.find((g) => g.id === "truco")?.name}
    />
    <nav aria-label={t("truco.story.leagues")}>
      <ol class="flex gap-1.5">
        {#each TIER_IDS as each (each)}
          {@const open = isOpen(each)}
          <li class="min-w-0 flex-1">
            <a
              href={open ? `/truco/story/${each}` : undefined}
              class="step"
              class:shut={!open}
              aria-current={each === id ? "page" : undefined}
              aria-disabled={!open || undefined}
              title={open
                ? t(`truco.story.${each}`)
                : t("truco.story.locked", {
                    league: t(`truco.story.${TIER_IDS[TIER_IDS.indexOf(each) - 1]}`),
                  })}
              data-testid="tier-{each}"
            >
              {#if !open}<Icon name="lock" class="h-3.5 w-3.5 shrink-0" />
              {:else if story().beaten.includes(each)}
                <Icon name="trophy" class="h-3.5 w-3.5 shrink-0" />
              {/if}
              <span class="truncate">{t(`truco.story.${each}.area`)}</span>
            </a>
          </li>
        {/each}
      </ol>
    </nav>
    <div class="grid items-start gap-5 md:grid-cols-2">
      <div class="space-y-2">
        <StoryMap {id} {me} left={whole ? left / whole : 0} />
        <button type="button" class="btn" onclick={() => (again = comicsOf(id))}
          ><Icon name="book" class="h-4 w-4" />{t("truco.comic.again")}</button
        >
      </div>
      <!-- A league is another one each time: nothing of the last stays. -->
      {#key id}<LeaguePage {id} {me} {left} />{/key}
    </div>
  </div>
</div>

{#key comic}
  {#if comic}
    <Comic
      {comic}
      hero={story().hero ?? "novato"}
      onDone={() => {
        again = again.slice(1);
        readComic(comic);
      }}
    />
  {/if}
{/key}

<style>
  .step {
    display: flex;
    min-height: 2.5rem;
    align-items: center;
    justify-content: center;
    gap: 0.3rem;
    border: 2px solid rgb(255 236 200 / 0.14);
    border-radius: 0.75rem;
    padding: 0.25rem 0.4rem;
    background: rgb(0 0 0 / 0.25);
    color: var(--color-amber-100);
    font-size: 0.875rem;
    font-weight: 700;
  }
  .step:not(.shut):hover {
    background: rgb(0 0 0 / 0.4);
  }
  .step[aria-current] {
    border-color: var(--color-amber-400);
    color: var(--color-amber-300);
  }
  .step.shut {
    cursor: default;
    color: rgb(255 236 200 / 0.55);
  }
  /* On a phone the icon goes over the name, so that the name fits whole. */
  @media (max-width: 639px) {
    .step {
      flex-direction: column;
      gap: 0;
      padding-inline: 0.15rem;
      font-size: 0.8rem;
    }
  }
</style>
