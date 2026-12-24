<script lang="ts" module>
  export type GameSettingsTab =
    "howto" | "keys" | "look" | "inputs" | "speed" | "cards" | "sound" | "language";
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import type { RulesView } from "$lib/api/client";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import ControlScheme from "./ControlScheme.svelte";
  import HowToPlay from "./HowToPlay.svelte";
  import KeyBindings from "./KeyBindings.svelte";
  import LanguageSettings from "./LanguageSettings.svelte";
  import LookSettings from "./LookSettings.svelte";
  import SoundSettings from "./SoundSettings.svelte";
  import VoiceCameraSettings from "./VoiceCameraSettings.svelte";

  import SpeedSettings from "./SpeedSettings.svelte";
  import CardSizeSettings from "./CardSizeSettings.svelte";

  const TABS: GameSettingsTab[] = ["keys", "look", "inputs", "speed", "cards", "sound", "language"];

  /**
   * Settings over the table: nothing here leaves the game. Bots, the profile and the scoring
   * are set before a game starts, so they are not here. How to play has its own row in the
   * table's menu: opened as "howto", the panel shows only it, without the settings' tabs.
   */
  interface Props {
    onClose: () => void;
    tab?: GameSettingsTab;
    /** The variants this table plays by, for how to play. */
    rules?: RulesView;
  }
  let { onClose, tab: first = "keys", rules }: Props = $props();
  let tab = $state(untrack(() => first));
  const howto = untrack(() => first === "howto");
</script>

<svelte:window onkeydown={(e) => e.code === "Escape" && onClose()} />

<!-- A tap outside the panel closes it, like Escape and the ×: on a phone there is no Escape. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<div
  class="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-2 sm:p-4"
  role="dialog"
  aria-modal="true"
  aria-label={t(howto ? "settings.howto" : "nav.settings")}
  tabindex="-1"
  onclick={(e) => e.target === e.currentTarget && onClose()}
>
  <div
    class="theme-table table-panel flex max-h-[90dvh] w-full max-w-4xl min-w-0 flex-col rounded-2xl"
  >
    <div class="flex min-w-0 items-center gap-2 border-b border-amber-100/15 pt-3 pl-2 sm:pl-4">
      <!-- The tabs scroll sideways when they don't fit (a phone): the × never leaves the screen.
           No blur behind the panel: blurring the live table under it made every frame, and so
           every tab change, slow. -->
      {#if howto}
        <h2 class="min-w-0 flex-1 px-2 pb-2 text-lg font-black text-amber-200">
          {t("settings.howto")}
        </h2>
      {:else}
        <div class="tabs flex min-w-0 flex-1 gap-1 overflow-x-auto" role="tablist">
          {#each TABS as id (id)}
            <button
              role="tab"
              aria-selected={tab === id}
              class="-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-semibold whitespace-nowrap {tab ===
              id
                ? 'border-amber-400 text-amber-200'
                : 'border-transparent text-amber-100/60 hover:text-amber-50'}"
              onclick={() => (tab = id)}
              {@attach (el) => {
                if (tab === id) el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
              }}>{t(`settings.${id}` as MessageKey)}</button
            >
          {/each}
        </div>
      {/if}
      <button
        class="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-amber-100/60 hover:text-amber-50"
        aria-label={t("help.close")}
        onclick={onClose}>×</button
      >
    </div>
    <div class="min-h-0 overflow-y-auto p-4">
      {#if tab === "howto"}<HowToPlay {rules} />
      {:else if tab === "keys"}
        <div class="space-y-5">
          <KeyBindings />
          <section class="space-y-2">
            <h3 class="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {t("controls.touchTitle")}
            </h3>
            <ControlScheme />
          </section>
        </div>
      {:else if tab === "inputs"}<VoiceCameraSettings />
      {:else if tab === "speed"}<SpeedSettings />
      {:else if tab === "look"}<LookSettings />
      {:else if tab === "cards"}<CardSizeSettings />
      {:else if tab === "sound"}<SoundSettings />
      {:else}<LanguageSettings />{/if}
    </div>
  </div>
</div>

<style>
  .tabs {
    scrollbar-width: none;
  }
</style>
