<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { avatarPortrait } from "$lib/avatar/avatar";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { GAMES } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";
  import RocaSays from "./RocaSays.svelte";
  import { chooseHero, type Hero } from "./story.svelte";

  // The story's first screen: which of the two the player is, and their name. One tap goes on.
  // TODO: Novata can be chosen once she is drawn.
  const TWO: { id: Hero; name: string; portrait: string | null }[] = [
    { id: "novato", name: "Novato", portrait: avatarPortrait("novato") },
    { id: "novata", name: "Novata", portrait: null },
  ];
  let hero = $state<Hero>("novato");
  let name = $state(untrack(() => profile.name));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    updateProfile({ name });
    chooseHero(hero);
    void goto("/truco/story/barrial");
  }
</script>

<div class="theme-table mx-auto max-w-2xl">
  <form class="table-panel space-y-5 rounded-2xl p-4 sm:p-6" onsubmit={submit}>
    <PageHeader
      title={t("truco.story.title")}
      back="/truco"
      backLabel={GAMES.find((g) => g.id === "truco")?.name}
    />
    <RocaSays text={t("truco.story.start.roca")} />

    <fieldset>
      <legend class="mb-2 text-lg font-black text-amber-200">{t("truco.story.start.title")}</legend>
      <div class="grid grid-cols-2 gap-3">
        {#each TWO as one (one.id)}
          <label class="hero" class:chosen={hero === one.id} class:soon={!one.portrait}>
            <input
              type="radio"
              name="hero"
              class="sr-only"
              value={one.id}
              disabled={!one.portrait}
              bind:group={hero}
            />
            {#if one.portrait}
              <img src={one.portrait} alt="" class="h-40 w-full object-contain sm:h-52" />
            {:else}
              <span class="flex h-40 items-center justify-center text-7xl font-black sm:h-52"
                >?</span
              >
            {/if}
            <span class="text-lg font-bold text-amber-50">{one.name}</span>
            {#if !one.portrait}<span class="text-sm">{t("truco.story.start.soon")}</span>{/if}
          </label>
        {/each}
      </div>
    </fieldset>

    <label class="block">
      <span class="text-sm font-semibold">{t("truco.story.start.name")}</span>
      <input
        class="input mt-1 text-lg"
        name="name"
        maxlength="40"
        autocomplete="nickname"
        bind:value={name}
      />
    </label>
    <button class="btn btn-primary w-full justify-center py-3 text-lg" disabled={!name.trim()}
      >{t("truco.story.start.go")}</button
    >
  </form>
</div>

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
  .hero.soon {
    cursor: default;
    color: rgb(255 236 200 / 0.6);
  }
</style>
