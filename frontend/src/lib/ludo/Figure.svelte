<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Text } from "$lib/learn/course";
  import DieFace from "$lib/stage/dice/DieFace.svelte";
  import Board from "./Board.svelte";
  import { placed, spotOf, type Offer, type Spot } from "./board";
  import { landing, type Side } from "./rules";

  // What the lessons and the examples draw: the board, or a part of it, with the die beside it
  // and where the first side's tokens would go with it.
  let {
    sides,
    die = null,
    show = [],
    blockades = true,
    crop,
    caption,
  }: {
    sides: Side[];
    die?: number | null;
    /** The first side's tokens whose move is marked. */
    show?: number[];
    blockades?: boolean;
    crop?: { at: Spot; w: number; h: number };
    caption?: Text;
  } = $props();

  const offers = $derived.by((): Offer[] => {
    const standing = placed(sides, 0);
    return show.flatMap((token) => {
      const end = landing(sides, 0, token, die ?? 0, blockades);
      if (end === null) return [];
      const to = spotOf(sides[0].arm, end, token);
      return [{ seat: 0, token, from: standing[token].at, to, eats: false }];
    });
  });
</script>

<div class="flex w-full flex-col items-center gap-2">
  {#if caption}
    <p class="text-sm font-semibold opacity-80">{caption[i18n.locale]}</p>
  {/if}
  <div class="flex w-full items-center justify-center gap-3">
    {#if die}<DieFace n={die} class="w-11" />{/if}
    <div class="min-w-0 overflow-hidden rounded-lg {crop ? 'w-72' : 'w-64'}">
      <Board {sides} {offers} {crop} />
    </div>
  </div>
</div>
