<script lang="ts" module>
  export const PARTY_LEVELS = ["off", "suave", "normal", "caos"] as const;
  export type PartyLevel = (typeof PARTY_LEVELS)[number];
</script>

<script lang="ts">
  import { t } from "$lib/i18n.svelte";

  // Modo Fiesta on a card game's setup page (docs/party-mode.md §11): off, or the intensity
  // of the hidden deck. The game says when its modifiers turn up (`intro`); browser bots
  // don't play it, so `swapped` warns that they'll sit as a server level.
  let {
    value = $bindable(),
    intro,
    swapped = false,
  }: { value: PartyLevel; intro: string; swapped?: boolean } = $props();
</script>

<fieldset data-testid="party-setup">
  <legend class="mb-1 text-sm font-semibold">{t("play.party")}</legend>
  <p class="mb-2 text-xs text-amber-100/70">{intro}</p>
  <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
    {#each PARTY_LEVELS as level (level)}
      <label
        class="flex cursor-pointer flex-col rounded-xl border-2 p-2.5 transition hover:border-amber-300/60 {value ===
        level
          ? 'border-amber-400 bg-amber-400/15'
          : 'border-amber-100/15 bg-black/20'}"
      >
        <input class="sr-only" type="radio" name="party" value={level} bind:group={value} />
        <span class="font-bold text-amber-50">{t(`play.party.${level}`)}</span>
        <span class="text-xs text-amber-100/70">{t(`play.party.${level}Hint`)}</span>
      </label>
    {/each}
  </div>
  {#if value !== "off" && swapped}
    <p class="mt-2 text-xs text-amber-200">{t("table.party.swapped")}</p>
  {/if}
</fieldset>
