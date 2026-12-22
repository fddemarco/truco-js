<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { PIPS } from "./pips";

  // A tile, drawn: ivory with black pips and a brass pin, or its ebony back. Upright, `a` is on
  // top; `flat` lays it on its side, `a` to the left. The size is the caller's (`class`).
  let {
    a = 0,
    b = 0,
    flat = false,
    back = false,
    class: cls = "",
  }: { a?: number; b?: number; flat?: boolean; back?: boolean; class?: string } = $props();

  const label = $derived(back ? t("domino.faceDown") : t("domino.tile", { a, b }));
</script>

<svg
  viewBox={flat ? "0 0 104 56" : "0 0 52 108"}
  class="block drop-shadow-[0_2px_2px_rgb(0_0_0/0.45)] {cls}"
  role="img"
  aria-label={label}
  data-tile={back ? undefined : `${a}-${b}`}
>
  <!-- the tile's thickness, under it whichever way it lies -->
  <rect
    x="1"
    y="5"
    width={flat ? 102 : 50}
    height={flat ? 50 : 102}
    rx="8"
    fill={back ? "#0c0a09" : "#a68a5b"}
  />
  <g transform={flat ? "translate(1 51) rotate(-90)" : "translate(1 1)"}>
    <rect
      width="50"
      height="102"
      rx="8"
      fill={back ? "#292524" : "#fbf5e4"}
      stroke={back ? "#57534e" : "#d8c79f"}
      stroke-width="1"
    />
    {#if back}
      <rect x="7" y="7" width="36" height="88" rx="4" fill="none" stroke="#78716c" />
    {:else}
      <line x1="7" y1="51" x2="43" y2="51" stroke="#6b5836" stroke-width="2" />
      {#each [a, b] as n, half (half)}
        {#each PIPS[n] as [x, y], i (i)}
          <circle cx={x} cy={y + half * 52} r="4.9" fill="#1c1917" />
        {/each}
      {/each}
    {/if}
    <circle cx="25" cy="51" r="3.6" fill="#c9973f" stroke="#7c5a1e" />
  </g>
</svg>
