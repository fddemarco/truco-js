<script lang="ts">
  import { t } from "$lib/i18n.svelte";

  /** A lesson's two buttons: back, and the one that goes on, there once the step is answered. */
  let { onback, onnext }: { onback?: () => void; onnext?: () => void } = $props();
</script>

<div class="flex min-h-12 items-stretch justify-between gap-3 pt-1">
  {#if onback}
    <button type="button" class="btn min-h-12 px-5" onclick={onback}>{t("learn.previous")}</button>
  {/if}
  {#if onnext}
    <button
      type="button"
      class="btn btn-primary ml-auto min-h-12 justify-center px-8 text-base font-bold max-sm:flex-1"
      data-testid="lesson-next"
      onclick={onnext}>{t("learn.continue")}</button
    >
  {/if}
</div>
