<script lang="ts">
  import { JOKER, valueOf } from "./board";
  import type { Language } from "./types";

  // A letter tile: cream enamel with a navy letter and its value; a joker's letter is red
  // and has no value. It fills the box it is put in and its type follows the tile's width.
  let {
    letter,
    language,
    joker = false,
    class: cls = "",
  }: { letter: string; language: Language; joker?: boolean; class?: string } = $props();
  const blank = $derived(letter === JOKER);
</script>

<span class="tile {cls}" class:joker={joker || blank}>
  <span class="face">
    <span class="letter">{blank ? "✦" : letter}</span>
    {#if !joker && !blank}<span class="value">{valueOf(language, letter)}</span>{/if}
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
  .joker .face {
    color: #b3263a;
  }
  .joker .letter {
    transform: none;
  }
</style>
