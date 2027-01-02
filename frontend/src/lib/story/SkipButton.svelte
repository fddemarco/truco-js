<script lang="ts">
  import { t } from "$lib/i18n.svelte";

  // The story's only button to skip a scene: in the lower right corner when the scene begins, and
  // gone for good a few seconds later. Escape skips at any time.
  let {
    onSkip,
    away = false,
    low = false,
    label = t("truco.comic.skip"),
  }: {
    onSkip: () => void;
    /** Something else is there now. Its time runs all the same. */
    away?: boolean;
    /** In the corner itself, and not over the dialog box. */
    low?: boolean;
    label?: string;
  } = $props();

  const SHOWN_MS = 8000;
  let late = $state(false);
  /** Whoever got to it with the keyboard doesn't lose it from under them. */
  let held = $state(false);
  $effect(() => {
    const timer = setTimeout(() => (late = true), SHOWN_MS);
    return () => clearTimeout(timer);
  });
</script>

{#if !away && (!late || held)}
  <button
    type="button"
    class:low
    onfocus={() => (held = true)}
    onblur={() => (held = false)}
    onclick={(event) => {
      event.stopPropagation(); // a tap anywhere else goes on
      onSkip();
    }}>{label}</button
  >
{/if}

<style>
  button {
    position: fixed;
    z-index: 58;
    right: calc(0.75rem + env(safe-area-inset-right));
    bottom: calc(9.6rem + env(safe-area-inset-bottom));
    min-height: 2.75rem;
    border: 1px solid rgb(255 244 226 / 0.35);
    border-radius: 0.75rem;
    padding-inline: 1rem;
    background: rgb(13 10 10 / 0.75);
    color: #fff4e2;
    font-weight: 700;
  }
  @media (max-height: 480px) {
    button {
      bottom: calc(6.8rem + env(safe-area-inset-bottom));
    }
  }
  .low {
    bottom: calc(0.75rem + env(safe-area-inset-bottom));
  }
</style>
