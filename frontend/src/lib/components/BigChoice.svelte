<script lang="ts">
  import type { IconName } from "$lib/icons";
  import Icon from "./Icon.svelte";

  /** One of a home's big ways to play: a link with `href`, a button with `onclick`. */
  interface Props {
    icon: IconName;
    title: string;
    hint: string;
    /** The first choice, in amber. */
    main?: boolean;
    disabled?: boolean;
    href?: string;
    onclick?: () => void;
  }
  let { icon, title, hint, main = false, disabled = false, href, onclick }: Props = $props();

  const cls = $derived(
    `flex w-full items-center gap-4 rounded-2xl px-6 py-4 shadow-lg transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:opacity-60 ${
      main
        ? "bg-amber-400 text-amber-950 hover:bg-amber-300"
        : "bg-[var(--choice,#5e3a1c)] text-amber-50 hover:bg-[var(--choice-lit,#6f4623)]"
    }`,
  );
</script>

{#snippet label()}
  <span
    class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full {main
      ? 'bg-amber-950/10'
      : 'bg-white/10'}"
  >
    <Icon name={icon} class="h-6 w-6" />
  </span>
  <span class="text-left">
    <span class="block text-2xl font-black">{title}</span>
    <span class="block text-sm font-medium">{hint}</span>
  </span>
{/snippet}

{#if href}
  <a {href} class={cls}>{@render label()}</a>
{:else}
  <button type="button" class={cls} {disabled} {onclick}>{@render label()}</button>
{/if}
