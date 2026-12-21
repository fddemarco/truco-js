<script lang="ts">
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import {
    CARD_SCALE_MAX,
    CARD_SCALE_MIN,
    CARD_SCALE_STEP,
    CARD_SIZES,
    cardSizeOf,
    type CardSize,
  } from "$lib/playedCards";
  import { profile, updateProfile } from "$lib/profile.svelte";

  /**
   * How big the played cards are on the felt: three presets, and a slider in 5% steps for
   * anything between. 100% is the biggest the felt takes (see $lib/playedCards).
   */
  const presets = Object.keys(CARD_SIZES) as CardSize[];
  const chosen = $derived(cardSizeOf(profile.cardScale));
  const percent = (scale: number) => Math.round(scale * 100);
</script>

<div class="space-y-4">
  <div class="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("settings.cards")}>
    {#each presets as size (size)}
      {@const on = chosen === size}
      <button
        type="button"
        role="radio"
        aria-checked={on}
        class="rounded-xl border-2 p-3 text-left transition {on
          ? 'border-indigo-500 bg-indigo-50'
          : 'border-slate-200 hover:border-slate-300'}"
        onclick={() => updateProfile({ cardScale: CARD_SIZES[size] })}
      >
        <span class="block font-semibold">{t(`cards.${size}` as MessageKey)}</span>
        <span class="block text-xs text-slate-600">{percent(CARD_SIZES[size])}%</span>
      </button>
    {/each}
  </div>
  <label class="block max-w-sm text-sm">
    <span class="font-semibold">{t("cards.custom", { percent: percent(profile.cardScale) })}</span>
    <input
      class="mt-1 w-full"
      type="range"
      min={percent(CARD_SCALE_MIN)}
      max={percent(CARD_SCALE_MAX)}
      step={percent(CARD_SCALE_STEP)}
      value={percent(profile.cardScale)}
      oninput={(e) => updateProfile({ cardScale: Number(e.currentTarget.value) / 100 })}
    />
  </label>
  <p class="text-xs text-slate-500">{t("cards.note")}</p>
</div>
