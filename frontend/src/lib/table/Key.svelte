<script lang="ts">
  import { keysShown } from "./keys.svelte";

  // A key, written on the corner of its button (keys.svelte.ts). The button is `relative`.
  // `corner` is for a button with an icon over its label, which the middle would cover.
  let { k, corner = false }: { k: string; corner?: boolean } = $props();
</script>

{#if keysShown()}
  <kbd
    class="pointer-events-none absolute -top-2 z-10 rounded bg-slate-950/85 px-1.5 font-mono text-[0.65rem] leading-4 font-semibold text-white/85 {corner
      ? 'right-1.5'
      : 'left-1/2 -translate-x-1/2'}"
    aria-hidden="true"
    data-testid="key">{k}</kbd
  >
{/if}
