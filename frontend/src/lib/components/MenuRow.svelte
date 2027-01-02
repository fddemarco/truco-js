<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";
  import Icon from "./Icon.svelte";
  import Waiting from "./Waiting.svelte";

  /**
   * One row of a menu: icon, title, a line under it (what it holds or is set to now) and a
   * chevron. A link with `href`, a button with `onclick`, or, with `soon`, a marked row that
   * goes nowhere yet. Large enough to tap; inside `.theme-table` it takes the table's colours.
   */
  interface Props {
    title: string;
    hint?: string;
    icon?: IconName;
    href?: string;
    onclick?: () => void;
    soon?: boolean;
    /** What waits for the player behind it, said by a mark on its icon. */
    waiting?: string;
    /** Replaces the icon, e.g. the player's portrait. */
    lead?: Snippet;
  }
  let { title, hint, icon, href, onclick, soon = false, waiting, lead }: Props = $props();

  const base =
    "group flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500";
</script>

{#snippet body()}
  {#if lead}
    {@render lead()}
  {:else if icon}
    <span
      class="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700"
    >
      <Icon name={icon} />
      {#if waiting}<Waiting label={waiting} />{/if}
    </span>
  {/if}
  <span class="min-w-0 flex-1">
    <span class="block font-semibold text-slate-900">{title}</span>
    {#if hint}<span class="block text-sm text-slate-600">{hint}</span>{/if}
  </span>
  {#if soon}
    <span
      class="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600"
      >{t("menu.soon")}</span
    >
  {:else}
    <Icon
      name="chevronRight"
      class="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-600"
    />
  {/if}
{/snippet}

{#if soon}
  <div class="{base} cursor-default opacity-80" aria-disabled="true">{@render body()}</div>
{:else if href}
  <a {href} class="{base} hover:bg-slate-50">{@render body()}</a>
{:else}
  <button type="button" class="{base} hover:bg-slate-50" {onclick}>{@render body()}</button>
{/if}
