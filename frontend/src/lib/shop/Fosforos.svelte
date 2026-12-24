<script lang="ts">
  import { t } from "$lib/i18n.svelte";

  /** An amount of fósforos: the match, and the number. */
  let { n }: { n: number } = $props();
</script>

<span
  class="inline-flex items-center gap-1.5 font-black tabular-nums"
  aria-label={t("shop.matches", { n })}
>
  <img src="/ui/fosforo.svg" alt="" class="h-[1.5em] w-auto rotate-12" /><span aria-hidden="true"
    >{n}</span
  >
</span>
