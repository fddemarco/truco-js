<script lang="ts">
  import { COMODIN, valueOf } from "./board";
  import type { Lengua } from "./types";

  // A letter tile: cream enamel with a navy letter and its value; a comodín's letter is red
  // and has no value. It fills the box it is put in and its type follows the tile's width.
  let {
    letter,
    lengua,
    comodin = false,
    class: cls = "",
  }: { letter: string; lengua: Lengua; comodin?: boolean; class?: string } = $props();
  const blank = $derived(letter === COMODIN);
</script>

<span class="tile {cls}" class:comodin={comodin || blank}>
  <span class="face">
    <span class="letter">{blank ? "✦" : letter}</span>
    {#if !comodin && !blank}<span class="value">{valueOf(lengua, letter)}</span>{/if}
  </span>
</span>

<style>
  .tile {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    container-type: inline-size;
  }
  .face {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    border-radius: 16cqw;
    background: linear-gradient(160deg, #fffaf0, #f3e3bd 70%, #e3cd9b);
    box-shadow:
      inset 0 0 0 max(1px, 3cqw) rgb(255 255 255 / 0.5),
      0 max(1px, 5cqw) 0 #a88951,
      0 max(1px, 7cqw) 5cqw rgb(0 0 0 / 0.35);
    color: #16294a;
    line-height: 1;
  }
  .letter {
    font-size: 62cqw;
    font-weight: 900;
    transform: translate(-4cqw, -2cqw);
  }
  .value {
    position: absolute;
    right: 9cqw;
    bottom: 8cqw;
    font-size: 25cqw;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
  .comodin .face {
    color: #b3263a;
  }
  .comodin .letter {
    transform: none;
  }
</style>
