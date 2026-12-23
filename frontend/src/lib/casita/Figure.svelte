<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Card, Text } from "$lib/learn/course";
  import House from "./House.svelte";

  // What the guide draws: casitas side by side, each under its roof with its count.
  let { houses }: { houses: { caption: Text; top: Card | null; count: number }[] } = $props();
</script>

<div class="flex flex-wrap items-end justify-center gap-6">
  {#each houses as { caption, top, count }, i (i)}
    <div class="flex flex-col items-center gap-3">
      <House {top} {count} owner={caption[i18n.locale]} width="3.25rem" />
      <span class="text-xs font-semibold text-amber-100/80">{caption[i18n.locale]}</span>
    </div>
  {/each}
</div>
