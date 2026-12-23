<script lang="ts">
  import type { Snippet } from "svelte";
  /** A chart's answer for the situation marked on it: the move, then the two numbers behind it. */
  let { move, color, children }: { move: string; color: string; children: Snippet } = $props();
</script>

<p
  class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-black/30 px-3 py-2 text-sm"
  aria-live="polite"
  data-testid="verdict"
>
  <span class="flex items-center gap-2 text-base font-black text-amber-50">
    <span class="h-3 w-3 rounded-full" style="background: {color}" aria-hidden="true"
    ></span>{move}</span
  >
  <span class="text-amber-100/85">{@render children()}</span>
</p>
