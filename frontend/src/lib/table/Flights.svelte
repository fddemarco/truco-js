<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import type { Suit } from "$lib/cards";
  import { keyframes, spotsIn, type Flight, type Flights } from "./flights";

  // The cards in the air (flights.ts), over the table: each leaves from where it was and the one
  // lying where it lands shows once it is there. Nothing flies for whoever asked for less motion.
  let {
    flights,
    scene,
    face,
  }: { flights: Flights | null; scene: HTMLElement | undefined; face?: Snippet<[Flight]> } =
    $props();

  let flying = $state.raw<{ id: number; ms: number; cards: readonly Flight[] } | null>(null);
  let before = new Map<string, { x: number; y: number; width: number | null }>();
  let frames = new Map<string, NonNullable<ReturnType<typeof keyframes>>>();
  let last = -1;

  const still = () =>
    typeof Element.prototype.animate !== "function" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Before the page changes: where everything was.
  $effect.pre(() => {
    void flights?.id;
    if (scene && !still()) before = spotsIn(scene);
  });
  $effect(() => {
    if (!flights || flights.id === last || !scene || still()) return;
    last = flights.id;
    const now = spotsIn(scene);
    const { id, ms, cards } = flights;
    frames = new Map();
    for (const flight of cards) {
      const made = keyframes(flight, before, now);
      if (made) frames.set(flight.id, made);
    }
    // The card that lies where one lands waits for it.
    for (const { id: key, path } of cards) {
      const landing = frames.has(key) && path.at(-1)!.find((name) => now.has(name));
      if (landing && landing.startsWith("card-"))
        scene
          .querySelector(`[data-spot="${landing}"]`)
          ?.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms });
    }
    untrack(() => (flying = { id, ms, cards: cards.filter((f) => frames.has(f.id)) }));
    const done = setTimeout(() => flying?.id === id && (flying = null), ms);
    return () => clearTimeout(done);
  });

  const fly = (flight: Flight, ms: number) => (el: HTMLElement) => {
    const { width, frames: steps } = frames.get(flight.id)!;
    el.style.width = `${width}px`;
    el.animate(steps, { duration: ms, fill: "both" });
  };
</script>

{#if flying}
  {@const { id, ms, cards } = flying}
  <div class="pointer-events-none fixed inset-0 z-20" aria-hidden="true" data-testid="flights">
    {#each cards as flight (`${id}-${flight.id}`)}
      <div class="absolute top-0 left-0 drop-shadow-lg" {@attach fly(flight, ms)}>
        {#if face}{@render face(flight)}{:else if flight.card}
          <PlayingCard number={flight.card.number} suit={flight.card.suit as Suit} class="w-full" />
        {:else}<PlayingCard faceDown class="w-full" />{/if}
      </div>
    {/each}
  </div>
{/if}
