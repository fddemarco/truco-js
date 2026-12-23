<script lang="ts">
  import { tileArt } from "./art";
  import type { Tile } from "./types";

  // A tile, as wide as its place; without one, a tile face down.
  let {
    tile = null,
    class: className = "",
    style,
  }: { tile?: Tile | null; class?: string; style?: string } = $props();
</script>

<svg viewBox="0 0 30 40" class="block {className}" {style} aria-hidden="true"
  >{@html tileArt(tile)}</svg
>
