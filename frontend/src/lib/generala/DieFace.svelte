<script lang="ts">
  // A die's face, drawn: the flat table's dice, the lessons' and the hint's.
  let { n, class: size = "w-10" }: { n: number; class?: string } = $props();

  const PIPS: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
</script>

<svg viewBox="0 0 40 40" class="{size} shrink-0" role="img" aria-label={String(n)}>
  <rect x="1" y="1" width="38" height="38" rx="8" fill="#efe3c8" stroke="#a8946a" />
  {#each PIPS[n] ?? [] as spot (spot)}
    <circle
      cx={10 + (spot % 3) * 10}
      cy={10 + Math.floor(spot / 3) * 10}
      r={n === 1 ? 5 : 3.8}
      fill="#1c1410"
    />
  {/each}
</svg>
