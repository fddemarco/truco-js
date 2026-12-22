<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import Segmented from "$lib/setup/Segmented.svelte";
  import Sheet from "$lib/setup/Sheet.svelte";
  import type { DeckSize, DrawSize, Options } from "./game";

  // Setting up a new game, as a floating menu over the home or the table: how many cards each
  // turn of the mazo shows and the deck. `onRestart` offers the deal on the table over again.
  let {
    options,
    onDeal,
    onClose,
    onRestart,
  }: {
    options: Options;
    onDeal: (options: Options) => void;
    onClose: () => void;
    onRestart?: () => void;
  } = $props();

  // svelte-ignore state_referenced_locally
  let draw = $state<DrawSize>(options.draw);
  // svelte-ignore state_referenced_locally
  let deck = $state<DeckSize>(options.deck);

  const draws = $derived([
    { value: 1 as const, label: t("solitario.draw.1") },
    { value: 3 as const, label: t("solitario.draw.3") },
  ]);
  const decks = $derived([
    { value: 40 as const, label: t("solitario.deck.n", { n: 40 }) },
    { value: 48 as const, label: t("solitario.deck.n", { n: 48 }) },
  ]);
</script>

<Sheet title={t("solitario.new")} icon="cards" iconClass="text-amber-300" {onClose}>
  <div class="space-y-5 pt-1">
    <section class="space-y-2">
      <h3 class="font-bold text-amber-100">{t("solitario.draw")}</h3>
      <Segmented
        name="draw"
        label={t("solitario.draw")}
        options={draws}
        value={draw}
        onChange={(v) => (draw = v)}
      />
      <p class="text-sm text-amber-100/80">{t(`solitario.drawHint.${draw}`)}</p>
    </section>
    <section class="space-y-2">
      <h3 class="font-bold text-amber-100">{t("solitario.deck")}</h3>
      <Segmented
        name="deck"
        label={t("solitario.deck")}
        options={decks}
        value={deck}
        onChange={(v) => (deck = v)}
      />
      <p class="text-sm text-amber-100/80">{t(`solitario.deckHint.${deck}`)}</p>
    </section>
  </div>
  {#snippet footer()}
    <div class="space-y-2">
      <button
        type="button"
        class="min-h-13 w-full rounded-2xl bg-amber-400 px-4 text-lg font-black text-amber-950 hover:bg-amber-300"
        onclick={() => onDeal({ deck, draw })}>{t("solitario.deal")}</button
      >
      {#if onRestart}
        <button
          type="button"
          class="min-h-11 w-full rounded-2xl px-4 font-semibold text-amber-100 hover:bg-white/10"
          onclick={onRestart}>{t("solitario.restart")}</button
        >
      {/if}
    </div>
  {/snippet}
</Sheet>
