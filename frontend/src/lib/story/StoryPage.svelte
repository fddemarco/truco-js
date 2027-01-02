<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { GAMES } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import { nameAs } from "$lib/profile/username";
  import ClassScene from "./ClassScene.svelte";
  import Comic from "./comics/Comic.svelte";
  import Invitation from "./Invitation.svelte";
  import LeaguePage from "./LeaguePage.svelte";
  import LessonCard from "./lesson/LessonCard.svelte";
  import {
    classDue,
    comicDue,
    hadClass,
    invitationDue,
    isOpen,
    isWon,
    lessonDue,
    look,
    readComic,
    story,
    waitLeft,
  } from "./story.svelte";
  import StoryMap from "./StoryMap.svelte";
  import { TIER_IDS, TIERS, type TierId } from "./tiers";

  // The story's screen: a league, and its map beside it (under it on a phone), because
  // what the player comes for is the next match.
  let { id }: { id: TierId } = $props();

  const me = $derived({ name: nameAs(look()), character: look() });

  // The clock of a trip. It only runs while there is something to wait for.
  let now = $state(Date.now());

  // What comes before the league: its comics, each seen once, and Rock's invitation to the first.
  // Some leagues have one more at each rival's place, when the trip ends.
  // The page isn't there until they are over, so that nothing of it is seen between them.
  const comic = $derived(comicDue(id, now));
  const inviting = $derived(invitationDue(id));

  // Rock's lesson comes between two comics: from the first, straight to his table.
  let toTable = $state(false);

  // The leagues already open: what comes after them isn't told.
  const open = $derived(TIER_IDS.filter(isOpen));

  const left = $derived(waitLeft(id, now));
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

{#if comic}
  {#key comic}
    <Comic
      {comic}
      onDone={() => {
        readComic(comic);
        toTable = lessonDue(id);
      }}
    />
  {/key}
{:else if inviting}
  <Invitation {me} />
{:else if classDue(id)}
  <ClassScene {id} onDone={() => hadClass(id)} />
{:else}
  <div class="theme-table mx-auto max-w-6xl">
    <div class="table-panel space-y-4 rounded-2xl p-4 sm:p-6">
      <PageHeader
        title={t(`truco.story.${id}`)}
        back="/truco"
        backLabel={GAMES.find((g) => g.id === "truco")?.name}
      />
      {#if open.length > 1}
        <nav aria-label={t("truco.story.leagues")}>
          <ol class="flex gap-1.5">
            {#each open as each (each)}
              <li class="min-w-0 flex-1">
                <a
                  href="/truco/story/{each}"
                  class="step"
                  aria-current={each === id ? "page" : undefined}
                  title={t(`truco.story.${each}`)}
                  data-testid="tier-{each}"
                >
                  {#if isWon(TIERS[each].rivals.at(-1)!.character)}
                    <Icon name="trophy" class="h-3.5 w-3.5 shrink-0" />
                  {/if}
                  <span class="truncate">{t(`truco.story.${each}.area`)}</span>
                </a>
              </li>
            {/each}
          </ol>
        </nav>
      {/if}
      <div class="grid items-start gap-5 md:grid-cols-2">
        <!-- A league is another one each time: nothing of the last stays. -->
        {#key id}
          {#if lessonDue(id)}<LessonCard now={toTable} onStuck={() => (toTable = false)} />
          {:else}<LeaguePage {id} {me} {left} />{/if}
        {/key}
        <StoryMap {id} {me} waiting={left > 0} />
      </div>
    </div>
  </div>
  {#if toTable}
    <!-- Between the comic and the table: the first deal can take a few seconds. -->
    <div class="cover" role="status" data-testid="story-cover">{t("truco.lesson.dealing")}</div>
  {/if}
{/if}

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
  .step:hover {
    background: rgb(0 0 0 / 0.4);
  }
  .step[aria-current] {
    border-color: var(--color-amber-400);
    color: var(--color-amber-300);
  }
  .cover {
    position: fixed;
    z-index: 50;
    display: grid;
    inset: 0;
    background: #0d0a0a;
    color: #fff4e2;
    font-size: 1.15rem;
    font-weight: 700;
    place-items: center;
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
