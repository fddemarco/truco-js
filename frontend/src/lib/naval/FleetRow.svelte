<script lang="ts">
  import { LENGTH } from "./board";
  import type { ShipKind } from "./types";

  // A fleet at a glance: a bar per ship, as long as the ship; the sunk ones empty and struck.
  let { kinds, sunk }: { kinds: readonly ShipKind[]; sunk: readonly ShipKind[] } = $props();
  const bars = $derived.by(() => {
    const left = [...sunk];
    return kinds.map((kind) => {
      const at = left.indexOf(kind);
      if (at >= 0) left.splice(at, 1);
      return { long: LENGTH[kind], down: at >= 0 };
    });
  });
</script>

<span class="row" aria-hidden="true">
  {#each bars as { long, down }, i (i)}
    <span class="bar" class:down style="--long: {long}"></span>
  {/each}
</span>

<style>
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
  .bar {
    width: calc(var(--long) * var(--cell, 0.34rem));
    height: 0.42rem;
    border: 1px solid #cfdadb;
    border-radius: 1px 99px 99px 1px;
    background: #cfdadb;
  }
  .bar.down {
    border-color: rgb(248 113 113 / 0.8);
    background: linear-gradient(
      to bottom,
      transparent 40%,
      rgb(248 113 113 / 0.9) 40% 60%,
      transparent 60%
    );
  }
</style>
