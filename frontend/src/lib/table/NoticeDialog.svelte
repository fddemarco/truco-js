<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { LOCAL_KEEP } from "$lib/local/localTable";
  import type { TableNotice } from "./notice";

  // Why a table sent the player to this page.
  let { notice, onClose }: { notice: TableNotice; onClose: () => void } = $props();

  let ok = $state<HTMLButtonElement>();
  $effect(() => ok?.focus());
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && onClose()} />

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
  class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
  role="alertdialog"
  aria-modal="true"
  aria-labelledby="notice-title"
  aria-describedby="notice-text"
  tabindex="-1"
  onclick={(e) => e.target === e.currentTarget && onClose()}
>
  <div class="theme-table table-panel w-full max-w-sm space-y-4 rounded-2xl p-5 text-center">
    <h2 id="notice-title" class="text-xl font-black text-amber-200">
      {t(`notice.${notice}.title`)}
    </h2>
    <p id="notice-text" class="text-sm text-amber-50/90">
      {t(`notice.${notice}.text`, { n: LOCAL_KEEP })}
    </p>
    <button class="btn btn-primary" bind:this={ok} onclick={onClose}>{t("notice.ok")}</button>
  </div>
</div>
