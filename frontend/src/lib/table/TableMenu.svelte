<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import PanelDialog from "$lib/components/PanelDialog.svelte";
  import { DEVELOPER } from "$lib/flags";
  import type { Guide } from "$lib/guide/guide";
  import GuideView from "$lib/guide/GuideView.svelte";
  import type { IconName } from "$lib/icons";
  import { t } from "$lib/i18n.svelte";
  import { gameAt } from "$lib/look/look.svelte";
  import SettingsDialog from "$lib/settings/SettingsDialog.svelte";
  import { downloadReport } from "./debugReport";
  import { tableExit } from "./exit";

  /**
   * The table's menu for any game (truco has its own, richer one): how to play (the
   * controls, examples and the reglamento) and the settings over the table, a bug report (for developers), giving
   * the game up (or ending it) and leaving. Nothing here stops the game: the panels open over
   * it, without blur (docs/table-design.md), and leaving keeps the seat's token, so the link
   * brings this device back.
   *
   * `home` is the game's home, where Salir goes; `guide` its controls and examples, and `rules`
   * its reglamento in the reader's language (our own markdown).
   */
  let {
    home,
    guide,
    rules,
    class: cls = "",
  }: { home: string; guide: Guide; rules: string; class?: string } = $props();

  const exit = tableExit();
  let open = $state(false);
  let panel = $state<"rules" | "settings" | null>(null);

  type Item = "rules" | "settings" | "report" | "forfeit" | "end";
  const all: { id: Item; label: () => string; icon: IconName }[] = [
    { id: "rules", label: () => t("settings.howto"), icon: "help" },
    { id: "settings", label: () => t("nav.settings"), icon: "gear" },
    { id: "report", label: () => t("game.debugReport"), icon: "download" },
    { id: "forfeit", label: () => t("game.forfeit"), icon: "flag" },
    { id: "end", label: () => t("game.end"), icon: "stop" },
  ];
  const items = $derived(
    all.filter((x) =>
      x.id === "report" ? DEVELOPER : (x.id !== "forfeit" && x.id !== "end") || exit?.can(x.id),
    ),
  );

  function choose(id: Item) {
    open = false;
    if (id === "report") downloadReport();
    else if (id === "forfeit" || id === "end") exit?.ask(id);
    else panel = id;
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Escape") open = false;
  }
</script>

<svelte:window {onkeydown} />

<div class="relative {cls}">
  <button
    type="button"
    class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45"
    aria-label={t("game.menu")}
    aria-expanded={open}
    aria-haspopup="menu"
    data-testid="table-menu"
    onclick={() => (open = !open)}
  >
    <Icon name="menu" class="h-5 w-5" />
  </button>
  {#if open}
    <!-- A tap anywhere else closes it. -->
    <button
      type="button"
      class="fixed inset-0 z-40 cursor-default"
      aria-label={t("help.close")}
      tabindex="-1"
      onclick={() => (open = false)}
    ></button>
    <div
      class="absolute top-full left-0 z-50 mt-2 flex min-w-56 flex-col divide-y divide-white/15 overflow-hidden rounded-xl bg-slate-900/90 text-white shadow-lg ring-1 ring-white/20"
      role="menu"
    >
      {#each items as item (item.id)}
        <button
          type="button"
          role="menuitem"
          class="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm font-semibold hover:bg-white/15"
          onclick={() => choose(item.id)}
        >
          {item.label()}
          <Icon name={item.icon} class="h-4 w-4 opacity-80" />
        </button>
      {/each}
      <a
        href={home}
        role="menuitem"
        class="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm font-semibold text-rose-200 hover:bg-white/15"
      >
        {t("game.leave")}
        <Icon name="leave" class="h-4 w-4 opacity-80" />
      </a>
    </div>
  {/if}
</div>

{#if panel === "rules"}
  <PanelDialog title={t("settings.howto")} onClose={() => (panel = null)}>
    <div class="min-h-0 overflow-y-auto p-4">
      <GuideView {guide} {rules} prose="prose-invert prose-sm" />
    </div>
  </PanelDialog>
{:else if panel === "settings"}
  <SettingsDialog game={gameAt(home)} onClose={() => (panel = null)} />
{/if}
