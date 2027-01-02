<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import Segmented from "$lib/setup/Segmented.svelte";
  import Sheet from "$lib/setup/Sheet.svelte";
  import type { DrawSize, Options } from "./game";

  // Setting up a new game, as a floating menu over the home or the table: how many cards each
  // turn of the stock shows. `onRestart` offers the deal on the table over again.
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

  const draws = $derived([
    { value: 1 as const, label: t("solitaire.draw.1") },
    { value: 3 as const, label: t("solitaire.draw.3") },
  ]);
</script>

<Sheet title={t("solitaire.new")} icon="cards" iconClass="text-amber-300" {onClose}>
  <div class="space-y-5 pt-1">
    <section class="space-y-2">
      <h3 class="font-bold text-amber-100">{t("solitaire.draw")}</h3>
      <Segmented
        name="draw"
        label={t("solitaire.draw")}
        options={draws}
        value={draw}
        onChange={(v) => (draw = v)}
      />
      <p class="text-sm text-amber-100/80">{t(`solitaire.drawHint.${draw}`)}</p>
    </section>
  </div>
  {#snippet footer()}
    <div class="space-y-2">
      <button
        type="button"
        class="min-h-13 w-full rounded-2xl bg-amber-400 px-4 text-lg font-black text-amber-950 hover:bg-amber-300"
        onclick={() => onDeal({ draw })}>{t("solitaire.deal")}</button
      >
      {#if onRestart}
        <button
          type="button"
          class="min-h-11 w-full rounded-2xl px-4 font-semibold text-amber-100 hover:bg-white/10"
          onclick={onRestart}>{t("solitaire.restart")}</button
        >
      {/if}
    </div>
  {/snippet}
</Sheet>
