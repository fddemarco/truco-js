<script lang="ts">
  import { t } from "$lib/i18n.svelte";

  /** An amount of matchsticks: the matches, and the number. */
  let { n }: { n: number } = $props();
</script>

<span
  class="inline-flex items-center gap-[0.35em] font-black tabular-nums"
  aria-label={t("shop.matches", { n })}
>
  <img src="/ui/matchsticks.svg" alt="" class="-my-[0.15em] size-[1.8em]" /><span aria-hidden="true"
    >{n}</span
  >
</span>
