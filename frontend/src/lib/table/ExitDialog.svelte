<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import type { ExitKind } from "./exit";

  // Asked before a game is given up or ended: it can't be undone, and it ends for everyone.
  let { kind, onConfirm, onClose }: { kind: ExitKind; onConfirm: () => void; onClose: () => void } =
    $props();

  let stay = $state<HTMLButtonElement>();
  $effect(() => stay?.focus());

  // The table's keys (cards, cantos) must not play under the question.
  function onkeydown(e: KeyboardEvent) {
    e.stopPropagation();
    if (e.key === "Escape") onClose();
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
  class="fixed inset-0 z-[66] flex items-center justify-center bg-black/70 p-4"
  role="alertdialog"
  aria-modal="true"
  aria-labelledby="exit-title"
  aria-describedby="exit-text"
  tabindex="-1"
  {onkeydown}
  onclick={(e) => e.target === e.currentTarget && onClose()}
>
  <div class="theme-table table-panel w-full max-w-sm space-y-4 rounded-2xl p-5 text-center">
    <h2 id="exit-title" class="text-xl font-black text-amber-200">
      {t(kind === "end" ? "exit.endTitle" : "exit.forfeitTitle")}
    </h2>
    <p id="exit-text" class="text-sm text-amber-50/90">
      {t(kind === "end" ? "exit.endText" : "exit.forfeitText")}
    </p>
    <div class="flex flex-wrap justify-center gap-2">
      <button class="btn" bind:this={stay} onclick={onClose}>{t("exit.keepPlaying")}</button>
      <button class="btn btn-primary" onclick={onConfirm}>
        {t(kind === "end" ? "game.end" : "game.forfeit")}
      </button>
    </div>
  </div>
</div>
