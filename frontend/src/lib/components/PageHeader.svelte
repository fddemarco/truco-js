<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n.svelte";
  import Icon from "./Icon.svelte";

  /**
   * The top of a menu page: a back link (or button) to the level above, the title and an
   * optional line under it. One way back, always in the same place.
   */
  interface Props {
    title: string;
    intro?: string;
    back?: string;
    onBack?: () => void;
    backLabel?: string;
    aside?: Snippet;
  }
  let { title, intro, back, onBack, backLabel, aside }: Props = $props();
  const label = $derived(backLabel ?? t("menu.back"));
  const cls =
    "-ml-2 inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900";
</script>

<header class="space-y-1">
  {#if back}
    <a href={back} class={cls}><Icon name="chevronLeft" class="h-4 w-4" />{label}</a>
  {:else if onBack}
    <button type="button" class={cls} onclick={onBack}
      ><Icon name="chevronLeft" class="h-4 w-4" />{label}</button
    >
  {/if}
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 class="text-2xl font-black text-slate-900">{title}</h1>
      {#if intro}<p class="mt-1 text-sm text-slate-500">{intro}</p>{/if}
    </div>
    {#if aside}{@render aside()}{/if}
  </div>
</header>
