<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { PARTY_LEVELS, type PartyLevel } from "./game";
  import Sheet from "./Sheet.svelte";

  /** Modo Fiesta's intensity: one tap picks it and closes the menu. */
  interface Props {
    value: PartyLevel;
    intro: string;
    note?: string;
    onPick: (value: PartyLevel) => void;
    onClose: () => void;
  }
  let { value, intro, note, onPick, onClose }: Props = $props();
</script>

<Sheet title={t("play.party")} icon="devil" iconClass="text-[#ff7a59]" {onClose}>
  <p class="mb-3 text-sm text-amber-100/80">{intro}</p>
  <div class="space-y-2">
    {#each PARTY_LEVELS as level (level)}
      {@const chosen = level === value}
      <button
        type="button"
        class="flex w-full items-center gap-3 rounded-xl border p-3 text-left transition hover:border-amber-300/60 {chosen
          ? 'border-amber-400 bg-amber-400/20'
          : 'border-amber-100/15 bg-black/35'}"
        aria-pressed={chosen}
        onclick={() => onPick(level)}
      >
        <span
          class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 {chosen
            ? 'border-amber-400 bg-amber-400'
            : 'border-amber-100/40'}"
        >
          {#if chosen}<span class="h-2 w-2 rounded-full bg-amber-950"></span>{/if}
        </span>
        <span>
          <span class="block font-bold text-amber-50">{t(`play.party.${level}`)}</span>
          <span class="block text-sm text-amber-100/75">{t(`play.party.${level}Hint`)}</span>
        </span>
      </button>
    {/each}
  </div>
  {#if note}<p class="mt-3 text-sm text-amber-100/75">{note}</p>{/if}
</Sheet>
