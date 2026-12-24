<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import { GAMES } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import { off } from "$lib/view";
  import { settingsAt, type SettingsPlace, type SettingsTab } from "./settings";

  /**
   * The settings, in tabs: down the left side on a computer, with icons across the top on a
   * phone, all of them always in sight. It fills the panel it is in, and only the open tab's
   * content scrolls. Changes apply as they are made: there is nothing to save.
   */
  interface Props {
    place: SettingsPlace;
    tab: SettingsTab;
    onTab: (tab: SettingsTab) => void;
  }
  let { place, tab, onTab }: Props = $props();

  const uid = $props.id();
  const tabs = $derived(settingsAt(place));
  // A tab this place doesn't have (a link, or another game's) opens the first.
  const open = $derived(tabs.find((x) => x.id === tab) ?? tabs[0]);
  const gameName = (id: string) => GAMES.find((g) => g.id === id)?.name ?? id;

  /** The arrows, Home and End move between tabs, as in any list of them. */
  function keydown(e: KeyboardEvent & { currentTarget: HTMLElement }) {
    const at = tabs.indexOf(open);
    const to = {
      ArrowDown: at + 1,
      ArrowRight: at + 1,
      ArrowUp: at - 1,
      ArrowLeft: at - 1,
      Home: 0,
      End: tabs.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + tabs.length) % tabs.length;
    onTab(tabs[next].id);
    e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  }
</script>

<div class="flex min-h-0 flex-1 flex-col sm:flex-row">
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <div class="tabs" role="tablist" aria-label={t("settings.title")} onkeydown={keydown}>
    {#each tabs as x (x.id)}
      <button
        type="button"
        role="tab"
        id="{uid}-{x.id}"
        aria-selected={x === open}
        aria-controls="{uid}-panel"
        tabindex={x === open ? 0 : -1}
        onclick={() => onTab(x.id)}
      >
        <Icon name={x.icon} class="h-6 w-6 shrink-0" />
        <span class="max-w-full truncate">{t(x.title)}</span>
      </button>
    {/each}
  </div>

  {#key open.id}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class="min-h-0 min-w-0 flex-1 space-y-7 overflow-y-auto overscroll-contain bg-black/25 p-4 sm:p-5"
      role="tabpanel"
      id="{uid}-panel"
      aria-labelledby="{uid}-{open.id}"
      tabindex="0"
    >
      {#each open.blocks as block (block.title)}
        {@const Setting = block.component}
        <section class="space-y-3" aria-labelledby="{uid}-{block.title}">
          <div class="flex min-h-8 items-center gap-2">
            <h3 id="{uid}-{block.title}" class="text-base font-black text-amber-200">
              {t(block.title)}
            </h3>
            {#if block.only && place === "page"}
              <span
                class="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600"
                >{t("settings.only", { game: gameName(block.only) })}</span
              >
            {/if}
            {#if block.defaults}
              <button
                type="button"
                class="ml-auto flex min-h-8 min-w-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                aria-label={t("settings.reset")}
                title={t("settings.reset")}
                {...off(!block.defaults.changed())}
                onclick={block.defaults.reset}
              >
                <Icon name="restart" class="h-4 w-4" /><span class="max-sm:hidden"
                  >{t("settings.reset")}</span
                >
              </button>
            {/if}
          </div>
          <Setting {...block.props} />
        </section>
      {/each}
    </div>
  {/key}
</div>

<style>
  .tabs {
    display: grid;
    flex-shrink: 0;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 0.25rem;
    padding: 0.5rem;
    border-bottom: 1px solid var(--color-slate-200);
    background: rgb(0 0 0 / 0.12);
  }
  .tabs button {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
    padding: 0.5rem 0.1rem 0.4rem;
    border-radius: 0.75rem;
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--color-slate-500);
    transition: background-color 0.12s;
  }
  .tabs button:hover {
    background: var(--color-slate-100);
  }
  .tabs button[aria-selected="true"] {
    background: var(--color-indigo-600);
    box-shadow: 0 3px 0 rgb(0 0 0 / 0.35);
    color: #451a03;
  }
  .tabs button:focus-visible {
    outline: 2px solid var(--color-indigo-500);
    outline-offset: 2px;
  }
  @media (min-width: 40rem) {
    .tabs {
      width: 12rem;
      grid-auto-flow: row;
      grid-auto-rows: min-content;
      gap: 0.375rem;
      overflow-y: auto;
      padding: 0.75rem;
      border-right: 1px solid var(--color-slate-200);
      border-bottom: 0;
    }
    .tabs button {
      flex-direction: row;
      gap: 0.75rem;
      padding: 0.6rem 0.75rem;
      font-size: 0.95rem;
    }
  }
</style>
