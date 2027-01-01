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
   * its reglamento in the reader's language (our own markdown). `more`: what only that game has.
   */
  let {
    home,
    guide,
    rules,
    more = [],
    class: cls = "",
  }: {
    home: string;
    guide: Guide;
    rules: string;
    more?: readonly Row[];
    class?: string;
  } = $props();

  interface Row {
    label: string;
    icon: IconName;
    disabled?: boolean;
    choose: () => void;
  }

  const exit = tableExit();
  let open = $state(false);
  let hovered = $state(false); // open because a mouse is over it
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
    open = hovered = false;
    if (id === "report") downloadReport();
    else if (id === "forfeit" || id === "end") exit?.ask(id);
    else panel = id;
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Escape") open = false;
  }
</script>

<svelte:window {onkeydown} />

<!-- On a computer it opens under the pointer, as truco's; a finger or the keyboard open it with a press. -->
<div
  class="relative {cls}"
  role="presentation"
  onpointerenter={(e) => e.pointerType === "mouse" && (open = hovered = true)}
  onpointerleave={() => hovered && (open = hovered = false)}
>
  <button
    type="button"
    class="table-corner"
    aria-label={t("game.menu")}
    aria-expanded={open}
    aria-haspopup="menu"
    data-testid="table-menu"
    onclick={() => (open = hovered || !open)}
  >
    <Icon name="menu" class="h-5 w-5" />
  </button>
  {#if open}
    {#if !hovered}
      <!-- A tap anywhere else closes it. -->
      <button
        type="button"
        class="fixed inset-0 z-40 cursor-default"
        aria-label={t("help.close")}
        tabindex="-1"
        onclick={() => (open = false)}
      ></button>
    {/if}
    <div class="absolute top-full left-0 z-50 pt-2">
      <div class="menu" role="menu">
        {#each more as row (row.label)}
          <button
            type="button"
            role="menuitem"
            class="row"
            disabled={row.disabled}
            onclick={() => ((open = hovered = false), row.choose())}
          >
            {row.label}
            <Icon name={row.icon} class="h-4 w-4 opacity-80" />
          </button>
        {/each}
        {#each items as item (item.id)}
          <button type="button" role="menuitem" class="row" onclick={() => choose(item.id)}>
            {item.label()}
            <Icon name={item.icon} class="h-4 w-4 opacity-80" />
          </button>
        {/each}
        <a href={home} role="menuitem" class="row leave">
          {t("game.leave")}
          <Icon name="leave" class="h-4 w-4 opacity-80" />
        </a>
      </div>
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

<style>
  /* The table's own colours: Tailwind's slate and white are others inside `.theme-table`. */
  .menu {
    display: flex;
    min-width: 14rem;
    flex-direction: column;
    overflow: hidden;
    border-radius: 0.75rem;
    background: color-mix(in srgb, var(--panel-dark) 96%, transparent);
    color: var(--table-bright);
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--table-line) 25%, transparent),
      0 10px 24px rgb(0 0 0 / 0.45);
  }
  .row {
    display: flex;
    min-height: 2.75rem;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem;
    text-align: left;
    font-size: 0.875rem;
    font-weight: 600;
  }
  .row + .row {
    border-top: 1px solid color-mix(in srgb, var(--table-line) 18%, transparent);
  }
  .row:disabled {
    opacity: 0.5;
  }
  .row:is(:hover, :focus-visible) {
    background: color-mix(in srgb, var(--table-line) 16%, transparent);
  }
  .leave {
    color: #fecdd3;
  }
</style>
