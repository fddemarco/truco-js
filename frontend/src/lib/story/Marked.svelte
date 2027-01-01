<script lang="ts">
  import { parts } from "./marks";

  // A text of the story with its bold and its italics (`marks.ts`). What isn't written yet keeps
  // its room.
  let { text, written = Infinity }: { text: string; written?: number } = $props();

  const shown = $derived.by(() => {
    let from = 0;
    return parts(text).map(({ as, text }) => {
      const here = Math.max(0, written - from);
      from += text.length;
      return { as, now: text.slice(0, here), later: text.slice(here) };
    });
  });
</script>

{#snippet letters(now: string, later: string)}{now}{#if later}<span class="unwritten">{later}</span
    >{/if}{/snippet}
{#each shown as { as, now, later }, n (n)}{#if as}<svelte:element this={as}
      >{@render letters(now, later)}</svelte:element
    >{:else}{@render letters(now, later)}{/if}{/each}

<style>
  .unwritten {
    visibility: hidden;
  }
  strong {
    font-weight: 900;
  }
  em {
    font-style: italic;
  }
</style>
