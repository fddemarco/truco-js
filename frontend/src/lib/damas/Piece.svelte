<script lang="ts">
  // A piece, in a square box: a turned wooden disc, and for a dama one on top of another with a
  // gold crown, so it can't be missed on a phone.
  let {
    white,
    dama = false,
    gone = false,
  }: { white: boolean; dama?: boolean; gone?: boolean } = $props();
</script>

{#snippet disc(y: number)}
  <ellipse cx="50" cy={y + 7} rx="38" ry="36" class="edge" />
  <ellipse cx="50" cy={y} rx="38" ry="36" class="top" />
  <ellipse cx="50" cy={y} rx="30" ry="28.4" class="groove" />
  <ellipse cx="50" cy={y} rx="22" ry="20.8" class="groove" />
{/snippet}

<svg viewBox="0 0 100 100" class:white class:gone aria-hidden="true">
  <ellipse cx="51" cy="60" rx="40" ry="36" class="shadow" />
  {@render disc(50)}
  {#if dama}
    {@render disc(38)}
    <path d="M32 50 28 27l13 10 9-16 9 16 13-10-4 23Z" class="crown" />
  {/if}
</svg>

<style>
  svg {
    --top: #4a3a36;
    --edge: #171010;
    --groove: #7d6861;
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    transition: opacity 0.15s;
  }
  .white {
    --top: #fbf0d9;
    --edge: #b08d5c;
    --groove: #cfae7c;
  }
  .gone {
    opacity: 0.35;
  }
  .shadow {
    fill: rgb(20 8 2 / 0.4);
  }
  .edge {
    fill: var(--edge);
  }
  .top {
    fill: var(--top);
    stroke: var(--edge);
    stroke-width: 1.5;
  }
  .groove {
    fill: none;
    stroke: var(--groove);
    stroke-width: 2.5;
  }
  .crown {
    fill: #fbbf24;
    stroke: #6b3d05;
    stroke-width: 3;
    stroke-linejoin: round;
  }
</style>
