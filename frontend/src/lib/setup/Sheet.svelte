<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";

  /**
   * A floating menu over a setup screen: from the bottom edge on a phone, centered on wider
   * screens. A native modal dialog, so the focus stays in it and Escape closes it; so do the ×
   * and a tap outside. With `onBack` it is a page inside another menu.
   */
  interface Props {
    title: string;
    icon?: IconName;
    iconClass?: string;
    /** Room for a grid instead of a short list. */
    wide?: boolean;
    onClose: () => void;
    onBack?: () => void;
    children: Snippet;
    /** Stays in sight under the scrolling part. */
    footer?: Snippet;
  }
  let {
    title,
    icon,
    iconClass = "",
    wide = false,
    onClose,
    onBack,
    children,
    footer,
  }: Props = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  class="theme-table sheet fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col items-center justify-end bg-transparent open:flex sm:justify-center sm:p-4"
  aria-label={title}
  {@attach (el) => el.showModal()}
  oncancel={(e) => {
    e.preventDefault();
    (onBack ?? onClose)();
  }}
  onclick={(e) => e.target === e.currentTarget && onClose()}
>
  <div
    class="flex max-h-[88dvh] w-full flex-col rounded-t-3xl border border-amber-300/40 bg-[var(--panel-solid,#3a2413)] shadow-2xl sm:rounded-3xl {wide
      ? 'sm:max-w-3xl'
      : 'sm:max-w-md'} {onBack ? '' : 'rise'}"
  >
    <header class="flex items-center gap-2 px-4 pt-3 pb-2">
      {#if onBack}
        <button
          type="button"
          class="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-amber-100 hover:bg-white/10"
          aria-label={t("menu.back")}
          onclick={onBack}><Icon name="chevronLeft" class="h-6 w-6" /></button
        >
      {:else if icon}
        <Icon name={icon} class="h-7 w-7 shrink-0 {iconClass}" />
      {/if}
      <h2 class="min-w-0 flex-1 text-xl font-black text-amber-50">{title}</h2>
      <button
        type="button"
        class="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-amber-100 hover:bg-white/10"
        aria-label={t("help.close")}
        onclick={onClose}><Icon name="close" class="h-6 w-6" /></button
      >
    </header>
    <div class="min-h-0 overflow-y-auto overscroll-contain px-4 pb-5">{@render children()}</div>
    {#if footer}
      <div class="border-t border-amber-100/15 px-4 py-3">{@render footer()}</div>
    {/if}
  </div>
</dialog>

<style>
  .sheet::backdrop {
    background: rgb(0 0 0 / 0.6);
  }
  .rise {
    animation: rise 0.18s ease-out;
  }
  @keyframes rise {
    from {
      transform: translateY(1.5rem);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .rise {
      animation: none;
    }
  }
</style>
