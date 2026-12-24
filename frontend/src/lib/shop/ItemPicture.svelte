<script lang="ts">
  import MascotDrawing from "$lib/mascots/MascotDrawing.svelte";
  import type { Stay } from "$lib/mascots/visits";
  import type { Item } from "./items";
  import { usedCoat } from "./purse.svelte";

  /** What an item looks like: the card back, or the pet as it would be at home. */
  let { item }: { item: Item } = $props();
  const sitting = (mood: Stay["mood"]): Stay => ({ pose: "sit", mood, ms: 0 });
</script>

<span class="picture" class:back={item.kind === "back"} aria-hidden="true">
  {#if item.kind === "back"}
    <img src={item.src} alt="" />
  {:else if item.kind === "coat"}
    <MascotDrawing who={item.of} coat={item.coat} step={sitting("gaze")} />
  {:else if item.pet}
    <MascotDrawing who={item.pet} coat={usedCoat(item.pet)} step={sitting("gaze")} />
  {:else}
    <span class="pair">
      <MascotDrawing who="cat" coat={usedCoat("cat")} step={sitting("gaze")} />
      <MascotDrawing who="dog" coat={usedCoat("dog")} step={sitting("gaze")} />
    </span>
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
  .pair {
    display: grid;
    width: 100%;
    grid-template-columns: 1fr 1fr;
  }
  .pair :global(.mascot) {
    width: 150%;
    margin-left: -25%;
  }
</style>
