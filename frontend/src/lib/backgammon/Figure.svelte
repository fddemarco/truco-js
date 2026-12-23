<script lang="ts">
  import DieFace from "$lib/stage/dice/DieFace.svelte";
  import Board from "./Board.svelte";
  import type { BoardTable } from "./show";

  // What the lessons and the examples draw: a board, with the dice rolled over it.
  let { table, dice = [] }: { table: BoardTable; dice?: readonly number[] } = $props();
</script>

<div class="flex w-full max-w-md flex-col items-center gap-2">
  {#if dice.length}
    <div class="flex gap-2">
      {#each dice as n, i (i)}<DieFace {n} class="w-9" />{/each}
    </div>
  {/if}
  <Board {table} />
</div>
