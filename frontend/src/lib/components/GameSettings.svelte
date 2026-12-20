<script lang="ts" module>
  export type GameSettingsTab =
    "howto" | "keys" | "inputs" | "speed" | "cards" | "sound" | "language";
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import ControlScheme from "./ControlScheme.svelte";
  import HowToPlay from "./HowToPlay.svelte";
  import KeyBindings from "./KeyBindings.svelte";
  import LanguageSettings from "./LanguageSettings.svelte";
  import SoundSettings from "./SoundSettings.svelte";
  import VoiceCameraSettings from "./VoiceCameraSettings.svelte";

  import SpeedSettings from "./SpeedSettings.svelte";
  import CardSizeSettings from "./CardSizeSettings.svelte";

  const TABS: GameSettingsTab[] = [
    "howto",
    "keys",
    "inputs",
    "speed",
    "cards",
    "sound",
    "language",
  ];

  /**
   * Settings over the table: nothing here leaves the game. Bots, the profile and the scoring
   * are set before a game starts, so they are not here.
   */
  let {
    onClose,
    tab: first = "howto",
    players,
  }: { onClose: () => void; tab?: GameSettingsTab; players: number } = $props();
  let tab = $state(untrack(() => first));
</script>

<svelte:window onkeydown={(e) => e.code === "Escape" && onClose()} />

<div
  class="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-[max(1rem,3dvh)] backdrop-blur-sm"
  role="dialog"
  aria-modal="true"
  aria-label={t("nav.settings")}
>
  <div class="theme-table table-panel flex max-h-full w-full max-w-4xl flex-col rounded-2xl">
    <div class="flex items-center gap-2 border-b border-amber-100/15 px-4 pt-3">
      <div class="flex min-w-0 gap-1 overflow-x-auto" role="tablist">
        {#each TABS as id (id)}
          <button
            role="tab"
            aria-selected={tab === id}
            class="-mb-px shrink-0 border-b-2 px-3 whitespace-nowrap py-2 text-sm font-semibold {tab ===
            id
              ? 'border-amber-400 text-amber-200'
              : 'border-transparent text-amber-100/60 hover:text-amber-50'}"
            onclick={() => (tab = id)}>{t(`settings.${id}` as MessageKey)}</button
          >
        {/each}
      </div>
      <button
        class="ml-auto rounded-full px-2 text-2xl leading-none text-amber-100/60 hover:text-amber-50"
        aria-label={t("help.close")}
        onclick={onClose}>×</button
      >
    </div>
    <div class="min-h-0 overflow-y-auto overscroll-contain p-4">
      {#if tab === "howto"}<HowToPlay />
      {:else if tab === "keys"}
        <div class="space-y-5">
          <ControlScheme part="scheme" />
          <KeyBindings />
          <section class="space-y-2">
            <h3 class="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {t("controls.touchTitle")}
            </h3>
            <ControlScheme part="touch" />
          </section>
        </div>
      {:else if tab === "inputs"}<VoiceCameraSettings />
      {:else if tab === "speed"}<SpeedSettings {players} />
      {:else if tab === "cards"}<CardSizeSettings />
      {:else if tab === "sound"}<SoundSettings />
      {:else}<LanguageSettings />{/if}
    </div>
  </div>
</div>
