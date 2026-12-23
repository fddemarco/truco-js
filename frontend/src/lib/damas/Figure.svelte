<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Text } from "$lib/learn/course";
  import Board from "./Board.svelte";
  import type { Marks } from "./marks";
  import Piece from "./Piece.svelte";
  import type { Position } from "./rules";

  // What the lessons and the examples draw: a position, big, or small beside others as an option.
  let {
    at,
    label,
    marks = {},
    gone = [],
    small = false,
  }: {
    at: Position;
    label: Text;
    marks?: Marks;
    /** Pieces being taken: they are drawn faded. */
    gone?: readonly number[];
    small?: boolean;
  } = $props();
  const pieces = $derived(at.flatMap((piece, cell) => (piece ? [{ id: cell, cell, piece }] : [])));
</script>

<div class={small ? "w-36 sm:w-44" : "w-full max-w-80"}>
  <Board name={label[i18n.locale]} {pieces} {marks} still coords={!small}>
    {#snippet piece(p)}
      <Piece white={p.piece > 0} dama={Math.abs(p.piece) > 1} gone={gone.includes(p.cell)} />
    {/snippet}
  </Board>
</div>
