<script lang="ts">
  import type { GameOptions } from "$lib/api/client";
  import { t } from "$lib/i18n.svelte";
  import { FALTA_RULES } from "$lib/scoring";
  import { playsPicaPica, read, withScoring } from "./options";
  import Toggle from "./Toggle.svelte";
  import { envidoFlat, setEnvidoFlat } from "./variants";

  /** Truco's variants one by one, a page inside Personalizar. */
  interface Props {
    options: GameOptions;
    onChange: (options: GameOptions) => void;
  }
  let { options, onChange }: Props = $props();

  const table = $derived(read(options));
  const scoring = $derived(table.scoring);
  const set = (changes: Partial<typeof scoring>) =>
    onChange(withScoring(options, { ...scoring, ...changes }));
</script>

{#snippet toggle(label: string, hint: string, on: boolean, change: (on: boolean) => void)}
  <div class="flex items-center justify-between gap-4 py-4">
    <div>
      <p class="font-bold text-amber-50">{label}</p>
      <p class="text-sm text-amber-100/75">{hint}</p>
    </div>
    <Toggle {label} {on} onChange={change} />
  </div>
{/snippet}

<div class="divide-y divide-amber-100/15">
  {@render toggle("Flor", t("variant.flor"), scoring.flor, (flor) => set({ flor }))}

  <fieldset class="py-4">
    <legend class="float-left mb-2 w-full font-bold text-amber-50">Falta envido</legend>
    <div class="clear-both space-y-2">
      {#each FALTA_RULES as rule (rule)}
        <label
          class="flex cursor-pointer items-start gap-3 rounded-2xl border px-3 py-2.5 transition has-focus-visible:outline-2 has-focus-visible:outline-amber-200 {scoring.falta ===
          rule
            ? 'border-amber-400 bg-amber-400/20'
            : 'border-amber-100/15 bg-black/35 hover:border-amber-300/60'}"
        >
          <input
            class="mt-1 accent-amber-400"
            type="radio"
            name="falta"
            value={rule}
            checked={scoring.falta === rule}
            onchange={() => set({ falta: rule })}
          />
          <span>
            <span class="block font-bold text-amber-50">{t(`variant.falta.${rule}.name`)}</span>
            <span class="block text-sm text-amber-100/75">{t(`variant.falta.${rule}`)}</span>
          </span>
        </label>
      {/each}
    </div>
  </fieldset>

  {@render toggle(t("variant.flat.name"), t("variant.flat"), envidoFlat(scoring), (on) =>
    onChange(withScoring(options, setEnvidoFlat(scoring, on))),
  )}
  {@render toggle(t("variant.mazo.name"), t("variant.mazo"), scoring.early_mazo === 2, (on) =>
    set({ early_mazo: on ? 2 : 1 }),
  )}
  {#if playsPicaPica(table.setup)}
    {@render toggle(
      t("variant.diferencia.name"),
      t("variant.diferencia"),
      scoring.pica_pica === "diferencia",
      (on) => set({ pica_pica: on ? "diferencia" : "suma" }),
    )}
  {/if}
</div>
