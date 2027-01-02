<script lang="ts">
  import type { Swap } from "./game";

  // A row of cups in how to play: where the ball starts (its cup lifted) and the swaps, one line
  // under the other, each an arrow between the two places that trade.
  let {
    cups,
    ball,
    swaps = [],
  }: { cups: number; ball?: number; swaps?: readonly Swap[] } = $props();

  const GAP = 44;
  const x = (place: number) => 30 + place * GAP;
  const width = $derived(60 + (cups - 1) * GAP);
  const row = (i: number) => 86 + i * 24;
</script>

<svg
  viewBox="0 0 {width} {78 + swaps.length * 24}"
  class="mx-auto w-full max-w-xs"
  aria-hidden="true"
>
  <rect {width} height="70" rx="10" fill="#14522f" />
  {#each { length: cups } as _, i (i)}
    {#if i === ball}<circle cx={x(i)} cy="54" r="8" fill="#ff8a1f" />{/if}
    <g transform="translate({x(i)} {i === ball ? 38 : 62}) rotate({i === ball ? 10 : 0})">
      <path d="M-11-30h22l4 28h-30z" fill="#f4ecda" />
      <path d="M-11-30h22l.5 4h-23z" fill="#1e3a8a" />
      <rect x="-16" y="-4" width="32" height="4" rx="2" fill="#1e3a8a" />
    </g>
  {/each}
  {#each swaps as { a, b }, i (i)}
    <g stroke="#fbbf24" stroke-width="2" fill="#fbbf24">
      <path d="M{x(a) + 7} {row(i)}H{x(b) - 7}" />
      <path d="M{x(a)} {row(i)}l9-5v10z" stroke="none" />
      <path d="M{x(b)} {row(i)}l-9-5v10z" stroke="none" />
    </g>
    <text x="4" y={row(i) + 4} font-size="11" font-weight="700" fill="currentColor">{i + 1}</text>
  {/each}
</svg>
