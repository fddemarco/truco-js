<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n.svelte";

  /**
   * A panel over the table: a title, a × and what it holds, which scrolls by itself. Nothing
   * here stops the game under it. The ×, Escape or a tap outside close it: on a phone there is
   * no Escape. It is drawn in the page's body: inside the table's bar, its other controls would
   * cover it. No blur behind it: blurring the live table made every frame under it slow.
   */
  interface Props {
    title: string;
    onClose: () => void;
    /** Always as tall as it can be, so changing what is in it never moves it. */
    tall?: boolean;
    children: Snippet;
  }
  let { title, onClose, tall = false, children }: Props = $props();

  function overTheTable(node: HTMLElement) {
    document.body.append(node);
    return () => node.remove();
  }
</script>

<svelte:window onkeydown={(e) => (e.key === "Escape" || e.code === "Escape") && onClose()} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<div
  {@attach overTheTable}
  class="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-2 text-amber-50 sm:p-4"
  role="dialog"
  aria-modal="true"
  aria-label={title}
  tabindex="-1"
  onclick={(e) => e.target === e.currentTarget && onClose()}
>
  <div
    class="theme-table table-panel flex max-h-[90dvh] w-full max-w-4xl min-w-0 flex-col rounded-2xl {tall
      ? 'h-[44rem]'
      : ''}"
  >
    <div class="flex items-center gap-2 border-b border-amber-100/15 py-2 pl-4">
      <h2 class="min-w-0 flex-1 text-lg font-black text-amber-200">{title}</h2>
      <button
        type="button"
        class="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-amber-100/60 hover:text-amber-50"
        aria-label={t("help.close")}
        onclick={onClose}>×</button
      >
    </div>
    {@render children()}
  </div>
</div>
