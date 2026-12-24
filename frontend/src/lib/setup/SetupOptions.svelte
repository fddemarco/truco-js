<script lang="ts" generics="O extends RoomOptions">
  import { page } from "$app/state";
  import type { RoomOptions } from "$lib/api/client";
  import { t } from "$lib/i18n.svelte";
  import { partyOf, withParty, type SetupGame } from "./game";
  import OptionButton from "./OptionButton.svelte";
  import PartySheet from "./PartySheet.svelte";
  import Segmented from "./Segmented.svelte";
  import Sheet from "./Sheet.svelte";
  import { backSheet, closeSheets, openSheet } from "./sheets";
  import Toggle from "./Toggle.svelte";

  /**
   * How a table of any game plays: how many in sight, everything else in floating menus
   * (Personalizar and, where the game has it, Modo Fiesta) whose buttons say what is set.
   */
  interface Props {
    game: SetupGame<O>;
    options: O;
    onChange: (options: O) => void;
    /** A game on this device. */
    local?: boolean;
  }
  let { game, options, onChange, local = false }: Props = $props();

  const sheet = $derived(page.state.sheet);
  const sizes = $derived(game.sizes());
  const sizeLabel = $derived(game.sizeLabel?.());
  const sizeHint = $derived(game.sizeHint?.(options));
  const fields = $derived(game.fields(options, local));
  const inner = $derived(fields.find((f) => f.kind === "page" && sheet === `option:${f.id}`));
  const party = $derived(partyOf(options));
</script>

<div class="space-y-3">
  <div>
    {#if sizeLabel || sizes.every((s) => s.label === String(s.value))}
      <!-- Bare numbers say what they count. -->
      <p class="mb-1.5 font-bold text-amber-50" aria-hidden="true">
        {sizeLabel ?? t("setup.players")}
      </p>
    {/if}
    <Segmented
      name="size"
      label={sizeLabel ?? t("setup.players")}
      options={sizes}
      value={game.size(options)}
      onChange={(size) => onChange(game.resize(options, size))}
      large
    />
    {#if sizeHint}<p class="mt-1.5 text-sm text-amber-100/75">{sizeHint}</p>{/if}
  </div>
  <div class="grid gap-3 {game.party ? 'grid-cols-2' : ''}">
    <OptionButton
      icon="sliders"
      title={t("setup.customize")}
      hint={game.facts(options).join(", ")}
      active={fields.some((f) => f.changed)}
      onclick={() => openSheet("customize")}
    />
    {#if game.party}
      <OptionButton
        icon="devil"
        iconClass="text-[#ff7a59]"
        title={t("play.party")}
        hint={t(`play.party.${party}`)}
        active={party !== "off"}
        onclick={() => openSheet("party")}
      />
    {/if}
  </div>
</div>

{#if sheet === "customize"}
  <Sheet title={t("setup.customize")} onClose={closeSheets}>
    <div class="divide-y divide-amber-100/15">
      {#each fields as f (f.id)}
        {#if f.kind === "page"}
          <button
            type="button"
            class="flex w-full items-center justify-between gap-4 py-4 text-left"
            onclick={() => openSheet(`option:${f.id}`)}
          >
            <span>
              <span class="block font-bold text-amber-50">{f.label}</span>
              <span class="block text-sm text-amber-100/75">{f.hint}</span>
            </span>
            <span class="text-2xl text-amber-100/75" aria-hidden="true">›</span>
          </button>
        {:else if f.kind === "presets"}
          <div class="py-4">
            <p class="font-bold text-amber-50">{f.label}</p>
            <div class="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={f.label}>
              {#each f.options as o (o.value)}
                <label
                  class="flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-bold transition has-focus-visible:outline-2 has-focus-visible:outline-amber-200 {o.value ===
                  f.value
                    ? 'border-amber-400 bg-amber-400 text-amber-950'
                    : 'border-amber-100/15 bg-black/35 text-amber-100/80 hover:text-amber-50'}"
                >
                  <input
                    class="sr-only"
                    type="radio"
                    name={f.id}
                    value={o.value}
                    checked={o.value === f.value}
                    onchange={() => onChange(f.set(o.value))}
                  />
                  {o.label}
                </label>
              {/each}
            </div>
            {#if f.hint}<p class="mt-2 text-sm text-amber-100/75">{f.hint}</p>{/if}
          </div>
        {:else}
          <div
            class="flex items-center justify-between gap-x-4 gap-y-2 py-4 {f.kind === 'choice'
              ? 'flex-wrap'
              : ''}"
          >
            <div class={f.kind === "choice" && f.hint ? "min-w-36 flex-1" : ""}>
              <p class="font-bold text-amber-50">{f.label}</p>
              {#if f.hint}<p class="text-sm text-amber-100/75">{f.hint}</p>{/if}
            </div>
            {#if f.kind === "toggle"}
              <Toggle label={f.label} on={f.on} onChange={(on) => onChange(f.set(on))} />
            {:else}
              <Segmented
                name={f.id}
                label={f.label}
                options={f.options}
                value={f.value}
                onChange={(value) => onChange(f.set(value))}
              />
            {/if}
          </div>
        {/if}
      {/each}
    </div>
  </Sheet>
{:else if inner?.kind === "page"}
  <Sheet title={inner.label} wide onClose={closeSheets} onBack={backSheet}>
    <inner.page {options} {onChange} />
  </Sheet>
{:else if sheet === "party" && game.party}
  <PartySheet
    value={party}
    intro={game.party.intro(options)}
    note={game.party.note?.()}
    onPick={(level) => {
      onChange(withParty(options, level));
      closeSheets();
    }}
    onClose={closeSheets}
  />
{/if}
