<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n.svelte";
  import { origin } from "$lib/settings/origin.svelte";
  import { settingsTab } from "$lib/settings/settings";
  import SettingsMenu from "$lib/settings/SettingsMenu.svelte";

  // The settings on a page of their own: the tab is in the address, so a link opens one (the
  // old pages' links open the tab that has theirs now). Changing tabs adds no history. Opened
  // from a game's pages, it has that game's settings too, and back goes there.
  const tab = $derived(settingsTab(page.params.tab));
</script>

<!-- The panel fills what the window leaves under the bar: only a tab's content scrolls. -->
<div class="absolute inset-0 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-6">
  <div
    class="theme-table table-panel mx-auto flex h-full max-h-[52rem] max-w-4xl flex-col rounded-2xl"
  >
    <div class="flex items-center gap-1 border-b border-amber-100/15 py-2 pl-2">
      <a
        href={origin.path}
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-amber-100/80 hover:bg-white/10 hover:text-amber-50"
        aria-label={t("menu.back")}
        title={t("menu.back")}><Icon name="chevronLeft" class="h-6 w-6" /></a
      >
      <h1 class="text-xl font-black text-amber-200">{t("settings.title")}</h1>
    </div>
    <SettingsMenu
      place={{ game: origin.game, table: false }}
      {tab}
      onTab={(id) =>
        goto(`/settings/${id}`, { replaceState: true, noScroll: true, keepFocus: true })}
    />
  </div>
</div>
