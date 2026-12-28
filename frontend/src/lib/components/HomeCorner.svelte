<script lang="ts">
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import PurseChip from "$lib/shop/PurseChip.svelte";
  import Icon from "./Icon.svelte";
  import LanguageToggle from "./LanguageToggle.svelte";
  import ProfileChip from "./ProfileChip.svelte";
  import ThemeToggle from "./ThemeToggle.svelte";

  // A home screen's top-right corner (the hub and each game's home): the language, day or night,
  // the fósforos where there is a shop, or else the player's own profile (with a shop it is a tab
  // of the bar at the bottom, TabBar), and last the settings.
  // `compact`, for a home with a back link in the other corner: on a phone, no language (the hub
  // and the settings have it) and the profile without its name.
  let { compact = false }: { compact?: boolean } = $props();
</script>

<div
  class="absolute top-4 right-4 z-10 flex items-center justify-end gap-2 {compact ? '' : 'left-0'}"
>
  <div class={compact ? "max-sm:hidden" : ""}><LanguageToggle /></div>
  <ThemeToggle />
  {#if flags.shop}<PurseChip />{:else}<ProfileChip {compact} />{/if}
  <a
    href="/settings"
    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-950/45 text-white backdrop-blur hover:bg-slate-950/65"
    aria-label={t("home.settings")}
    title={t("home.settings")}><Icon name="gear" class="h-5 w-5" /></a
  >
</div>
