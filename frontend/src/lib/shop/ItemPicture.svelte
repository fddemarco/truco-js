<script lang="ts">
  import MascotDrawing from "$lib/mascots/MascotDrawing.svelte";
  import type { Stay } from "$lib/mascots/visits";
  import { avatarPortrait } from "$lib/avatar/avatar";
  import type { Item } from "./items";
  import { usedCoat } from "./purse.svelte";

  /** What an item looks like: the card back, the avatar with the skin on, or the pet at home. */
  let { item }: { item: Item } = $props();
  const sitting = (mood: Stay["mood"]): Stay => ({ pose: "sit", mood, ms: 0 });
</script>

<span class="picture" class:back={item.kind === "back"} aria-hidden="true">
  {#if item.kind === "back"}
    <img src={item.src} alt="" />
  {:else if item.kind === "skin"}
    <img src={avatarPortrait(item.character)} alt="" />
  {:else if item.kind === "coat"}
    <MascotDrawing who={item.of} coat={item.coat} step={sitting("gaze")} />
  {:else}
    <MascotDrawing who={item.pet} coat={usedCoat(item.pet)} step={sitting("gaze")} />
  {/if}
</span>

<style>
  .picture {
    display: grid;
    width: 100%;
    place-items: center;
  }
  /* As the pets stand: wide enough for the drawing, which leaves room at its sides. */
  .picture :global(.mascot) {
    width: 100%;
    pointer-events: none;
  }
  .back img {
    width: min(58%, 11rem);
    border-radius: 5.5%/3.7%;
    box-shadow: 0 0.3rem 0.7rem rgb(0 0 0 / 0.45);
  }
</style>
