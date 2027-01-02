<script lang="ts">
  import { avatarPortrait, type Character } from "$lib/avatar/avatar";
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import { t } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";
  import { clothesName } from "./clothes";

  // The avatars just won. A tap puts one on, for every game.
  let { won }: { won: Character[] } = $props();
</script>

<section class="space-y-2" aria-label={t("truco.story.prizes")}>
  <p class="text-sm">{t("truco.story.prizes")}</p>
  <div class="flex flex-wrap justify-center gap-2">
    {#each won as c (c)}
      <button
        type="button"
        class="prize"
        aria-pressed={profile.character === c}
        onclick={() => updateProfile({ character: c })}
      >
        <img src={avatarPortrait(c)} alt="" class="h-16 w-16 object-contain" />
        <span class="text-xs font-semibold text-amber-50">{CHARACTER_NAMES[c]}</span>
        <span class="text-xs text-amber-100/80 empty:hidden">{clothesName(c) ?? ""}</span>
      </button>
    {/each}
  </div>
</section>

<style>
  .prize {
    display: flex;
    flex-direction: column;
    align-items: center;
    border: 2px solid rgb(255 236 200 / 0.14);
    border-radius: 0.75rem;
    padding: 0.35rem 0.5rem;
    background: rgb(0 0 0 / 0.25);
  }
  .prize[aria-pressed="true"] {
    border-color: var(--color-amber-400);
  }
</style>
