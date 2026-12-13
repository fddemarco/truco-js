<script lang="ts">
  import type { Snippet } from "svelte";

  /** A titled group of MenuRows on one card, divided by hairlines. */
  let { title, children }: { title?: string; children: Snippet } = $props();
</script>

<section>
  {#if title}
    <h2 class="mb-1.5 px-1 text-xs font-bold tracking-wider text-slate-500 uppercase">{title}</h2>
  {/if}
  <div
    class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
  >
    {@render children()}
  </div>
</section>
