<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { appScreen, toggleFullscreen } from "$lib/screen.svelte";
  import Icon from "./Icon.svelte";

  // Full screen on a phone: one tap in, one tap out. Only where the browser allows it and the
  // app isn't already installed (lib/screen.svelte.ts); nothing on a computer.
  let {
    class: cls = "rounded-full bg-slate-950/45 p-2 text-white backdrop-blur hover:bg-slate-950/65",
  }: { class?: string } = $props();

  const label = $derived(t(appScreen.fullscreen ? "screen.exitFullscreen" : "screen.fullscreen"));
</script>

{#if appScreen.canFullscreen}
  <button
    type="button"
    class="shrink-0 {cls}"
    aria-label={label}
    title={label}
    aria-pressed={appScreen.fullscreen}
    data-testid="fullscreen"
    onclick={() => void toggleFullscreen()}
  >
    <Icon name={appScreen.fullscreen ? "shrink" : "expand"} class="h-5 w-5" />
  </button>
{/if}
