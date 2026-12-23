<script lang="ts">
  import type { Snippet } from "svelte";

  /** A card's picture, any deck's: its size, and what shows when the art doesn't load. */
  type Props = {
    src: string;
    alt: string;
    class?: string;
    style?: string;
    /** Instead of the card's name when the art is missing. */
    fallback?: Snippet;
  };

  let { src, alt, class: className = "", style, fallback }: Props = $props();

  // A width from the caller replaces the default one (both would set `width`, and the
  // default would win in the stylesheet's order).
  const size = $derived(/(^|\s)w-/.test(className) || style ? "" : "w-24");

  let failedSrc = $state<string | null>(null);
  const failed = $derived(failedSrc === src);

  function onError() {
    failedSrc = src;
    console.error(`Could not load card image ${src}`);
  }
</script>

{#if failed}
  <!-- The art is missing: still show which card it is. -->
  <div
    role="img"
    aria-label={alt}
    {style}
    class="flex aspect-[2/3] {size} items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-slate-400 bg-white p-0.5 text-center text-[0.55rem] leading-tight text-slate-700 {className}"
  >
    {#if fallback}{@render fallback()}{:else}{alt}{/if}
  </div>
{:else}
  <!-- Drawn together with what moves it (decoding="sync"): a played card is a new element, and
       an image decoded on the side leaves its first frames blank. -->
  <img
    {src}
    {alt}
    decoding="sync"
    width="200"
    height="300"
    draggable="false"
    onerror={onError}
    {style}
    class="card-face aspect-[2/3] h-auto {size} select-none {className}"
  />
{/if}
