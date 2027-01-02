<script lang="ts">
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import { goto } from "$app/navigation";
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n.svelte";
  import { versionOf } from "$lib/setup/variants";
  import ClassScene from "./ClassScene.svelte";
  import { openClasses } from "./classes";
  import { dealFriendly, partner, practiceFor } from "./match";
  import type { TierId } from "./tiers";

  // How to get ready for a league: the classes open by now, and a match that counts for nothing,
  // played like the league. Its version of truco is said before it is dealt.
  let { id }: { id: TierId } = $props();

  // svelte-ignore state_referenced_locally
  const scoring = practiceFor(id);
  const version = versionOf(scoring);
  const name = CHARACTER_NAMES[partner().character];

  let studying = $state<TierId | null>(null);
  let busy = $state(false);
  let error = $state<string | null>(null);
  async function play() {
    busy = true;
    error = null;
    const dealt = await dealFriendly(scoring);
    if ("error" in dealt) {
      error = dealt.error;
      busy = false;
    } else await goto(dealt.path);
  }
</script>

<section class="practice" aria-labelledby="story-practice">
  <h3 id="story-practice" class="font-bold text-amber-200">{t("truco.story.invite.classes")}</h3>
  <ul class="grid gap-2">
    {#each openClasses() as each (each)}
      <li>
        <button type="button" class="btn row" onclick={() => (studying = each)}
          ><Icon name="notes" class="h-5 w-5 shrink-0" />{t(`truco.class.${each}`)}</button
        >
      </li>
    {/each}
  </ul>
  <button type="button" class="btn row" disabled={busy} onclick={play}>
    <Icon name="cards" class="h-5 w-5 shrink-0" />
    <span
      >{t("truco.story.practice", { name })}
      <span class="block text-sm font-normal"
        >{version && version !== "rulebook"
          ? `${t("truco.story.version", { version: t(`version.${version}`) })}. `
          : ""}{t("truco.story.to", { target: scoring.target })}</span
      ></span
    >
  </button>
  {#if error}<p class="font-semibold text-red-300" role="alert">{error}</p>{/if}
</section>

{#if studying}<ClassScene id={studying} onDone={() => (studying = null)} />{/if}

<style>
  .practice {
    display: grid;
    gap: 0.6rem;
    border: 1px solid rgb(255 236 200 / 0.18);
    border-radius: 1rem;
    padding: 1rem;
    background: rgb(0 0 0 / 0.25);
  }
  .row {
    display: flex;
    width: 100%;
    min-height: 2.75rem;
    align-items: center;
    gap: 0.6rem;
    text-align: left;
  }
</style>
