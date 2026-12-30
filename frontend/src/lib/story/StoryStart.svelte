<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { avatarPortrait } from "$lib/avatar/avatar";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { GAMES } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import { chooseHero, heroes, type Hero } from "./story.svelte";

  // The story's first screen: which of the two the player is. One tap goes on.
  // With only one to be there is nothing to choose, and the story starts at once.
  const NAMES: Record<Hero, string> = { novato: "Novato", novata: "Novata" };
  const all = heroes();
  let hero = $state<Hero>(all[0]);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    chooseHero(hero);
    void goto("/truco/story/barrial");
  }

  // Not in the page's `load`, which also runs when a link to it is only pointed at. It waits for
  // the username: whoever came by a link is still choosing it, in a dialog over this page.
  $effect(() => {
    if (all.length > 1 || !profile.name) return;
    untrack(() => chooseHero(all[0]));
    void goto("/truco/story/barrial", { replaceState: true });
  });
</script>

{#if all.length > 1}
  <div class="theme-table mx-auto max-w-2xl">
    <form class="table-panel space-y-5 rounded-2xl p-4 sm:p-6" onsubmit={submit}>
      <PageHeader
        title={t("truco.story.title")}
        back="/truco"
        backLabel={GAMES.find((g) => g.id === "truco")?.name}
      />

      <fieldset>
        <legend class="mb-2 text-lg font-black text-amber-200"
          >{t("truco.story.start.title")}</legend
        >
        <div class="grid grid-cols-2 gap-3">
          {#each all as one (one)}
            <label class="hero" class:chosen={hero === one}>
              <input type="radio" name="hero" class="sr-only" value={one} bind:group={hero} />
              <img src={avatarPortrait(one)} alt="" class="h-40 w-full object-contain sm:h-52" />
              <span class="text-lg font-bold text-amber-50">{NAMES[one]}</span>
            </label>
          {/each}
        </div>
      </fieldset>

      <button class="btn btn-primary w-full justify-center py-3 text-lg"
        >{t("truco.story.start.go")}</button
      >
    </form>
  </div>
{/if}

<style>
  .hero {
    display: flex;
    cursor: pointer;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
    border: 2px solid rgb(255 236 200 / 0.14);
    border-radius: 1rem;
    padding: 0.75rem;
    background: rgb(0 0 0 / 0.25);
  }
  .hero.chosen {
    border-color: var(--color-amber-400);
  }
  .hero:has(:focus-visible) {
    outline: 3px solid var(--color-amber-200);
    outline-offset: 2px;
  }
</style>
