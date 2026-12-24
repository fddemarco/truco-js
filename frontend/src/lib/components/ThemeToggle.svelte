<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { theme, toggleTheme } from "$lib/theme.svelte";
  import Icon from "./Icon.svelte";

  // Day or night in one tap, in the homes' corner and the bar of every other page. It shows
  // what it switches to. Going back to the device's own is in the settings (ThemeSettings).
  // Every look but the classic one is the same day and night, and hides it (lib/look/).
  let {
    class:
      cls = "flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/45 text-white backdrop-blur hover:bg-slate-950/65",
  }: { class?: string } = $props();

  const label = $derived(t(theme.night ? "theme.toDay" : "theme.toNight"));
</script>

<button
  type="button"
  class="theme-toggle shrink-0 {cls}"
  aria-label={label}
  title={label}
  data-testid="theme-toggle"
  onclick={toggleTheme}><Icon name={theme.night ? "sun" : "moon"} class="h-5 w-5" /></button
>
