<script lang="ts">
  import { page } from "$app/state";
  import { api, type ScoringInfo } from "$lib/api/client";
  import ScoringEditor from "$lib/components/ScoringEditor.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { ScoringPrefs } from "$lib/scoring";
  import OptionButton from "./OptionButton.svelte";
  import PartySheet from "./PartySheet.svelte";
  import Segmented from "./Segmented.svelte";
  import Sheet from "./Sheet.svelte";
  import { SIZES, versus, type TableSetup } from "./setup";
  import { backSheet, closeSheets, openSheet } from "./sheets";

  /**
   * How a truco table plays: the number of players in sight, everything else in two floating
   * menus (Personalizar and Modo Fiesta) whose buttons say what is set.
   */
  interface Props {
    setup: TableSetup;
    scoring: ScoringPrefs;
    onSetup: (changes: Partial<TableSetup>) => void;
    onScoring: (scoring: ScoringPrefs) => void;
    /** The champion's whispers, where a table can have them: on or off. */
    whispers?: { on: boolean; onChange: (on: boolean) => void };
  }
  let { setup, scoring, onSetup, onScoring, whispers }: Props = $props();

  const sheet = $derived(page.state.sheet);
  const sizes = SIZES.map((size) => ({ value: size, label: versus(size) }));
  // The usual lengths, and the one set in the points page when it is another.
  const targets = $derived(
    [...new Set([15, 30, scoring.target])]
      .sort((a, b) => a - b)
      .map((n) => ({ value: n, label: String(n) })),
  );
  const onlyRedondas = $derived(setup.size > 2 && setup.soloRedondas);
  const summary = $derived(
    [
      ...(onlyRedondas ? [t("setup.onlyRedondas")] : []),
      t(onlyRedondas ? "setup.alsoTo" : "setup.to", { target: scoring.target }),
      t(`play.modeTitle.${setup.mode}`).toLocaleLowerCase(i18n.locale),
    ].join(", "),
  );
  const customized = $derived(
    onlyRedondas || setup.mode !== "strict" || scoring.target !== 30 || scoring.chains.length > 0,
  );

  let info = $state<ScoringInfo | null>(null);
  $effect(() => {
    if (sheet === "points" && !info)
      void api.GET("/api/games/scoring").then(
        (r) => (info = r.data ?? null),
        () => {},
      );
  });
</script>

{#snippet toggle(label: string, on: boolean, onChange: (on: boolean) => void)}
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    class="flex h-8 w-14 shrink-0 items-center rounded-full border border-amber-100/25 p-1 transition {on
      ? 'justify-end bg-amber-400'
      : 'justify-start bg-black/45'}"
    onclick={() => onChange(!on)}
  >
    <span class="h-6 w-6 rounded-full {on ? 'bg-amber-950' : 'bg-amber-50'}"></span>
  </button>
{/snippet}

<div class="space-y-3">
  <Segmented
    name="size"
    label={t("setup.players")}
    options={sizes}
    value={setup.size}
    onChange={(size) => onSetup({ size })}
    large
  />
  <div class="grid grid-cols-2 gap-3">
    <OptionButton
      icon="sliders"
      title={t("setup.customize")}
      hint={summary}
      active={customized}
      onclick={() => openSheet("customize")}
    />
    <OptionButton
      icon="devil"
      iconClass="text-[#ff7a59]"
      title={t("play.party")}
      hint={t(`play.party.${setup.party}`)}
      active={setup.party !== "off"}
      onclick={() => openSheet("party")}
    />
  </div>
</div>

{#if sheet === "customize"}
  <Sheet title={t("setup.customize")} onClose={closeSheets}>
    <div class="divide-y divide-amber-100/15">
      {#if setup.size > 2}
        <div class="flex items-center justify-between gap-4 py-4">
          <div>
            <p class="font-bold text-amber-50">{t("setup.onlyRedondas")}</p>
            <p class="text-sm text-amber-100/75">{t("setup.onlyRedondasHint")}</p>
          </div>
          {@render toggle(t("setup.onlyRedondas"), setup.soloRedondas, (soloRedondas) =>
            onSetup({ soloRedondas }),
          )}
        </div>
      {/if}
      <div class="flex items-center justify-between gap-4 py-4">
        <p class="font-bold text-amber-50">{t("setup.target")}</p>
        <Segmented
          name="target"
          label={t("setup.target")}
          options={targets}
          value={scoring.target}
          onChange={(target) => onScoring({ ...scoring, target })}
        />
      </div>
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
        <div class="min-w-36 flex-1">
          <p class="font-bold text-amber-50">{t("setup.rules")}</p>
          <p class="text-sm text-amber-100/75">{t(`setup.rules.${setup.mode}`)}</p>
        </div>
        <Segmented
          name="mode"
          label={t("setup.rules")}
          options={(["strict", "interactive"] as const).map((m) => ({
            value: m,
            label: t(`play.modeTitle.${m}`),
          }))}
          value={setup.mode}
          onChange={(mode) => onSetup({ mode })}
        />
      </div>
      {#if whispers}
        <div class="flex items-center justify-between gap-4 py-4">
          <div>
            <p class="font-bold text-amber-50">{t("play.whispers")}</p>
            <p class="text-sm text-amber-100/75">{t("setup.whispersHint")}</p>
          </div>
          {@render toggle(t("play.whispers"), whispers.on, whispers.onChange)}
        </div>
      {/if}
      <button
        type="button"
        class="flex w-full items-center justify-between gap-4 py-4 text-left"
        onclick={() => openSheet("points")}
      >
        <span>
          <span class="block font-bold text-amber-50">{t("setup.points")}</span>
          <span class="block text-sm text-amber-100/75"
            >{scoring.chains.length ? t("setup.pointsOwn") : "Reglamento"}</span
          >
        </span>
        <span class="text-2xl text-amber-100/75" aria-hidden="true">›</span>
      </button>
    </div>
  </Sheet>
{:else if sheet === "points"}
  <Sheet title={t("setup.points")} wide onClose={closeSheets} onBack={backSheet}>
    {#if info}
      <ScoringEditor {info} value={scoring} onChange={onScoring} />
    {:else}
      <p class="py-8 text-center text-amber-100/70">…</p>
    {/if}
  </Sheet>
{:else if sheet === "party"}
  <PartySheet
    value={setup.party}
    onPick={(party) => {
      onSetup({ party });
      closeSheets();
    }}
    onClose={closeSheets}
  />
{/if}
