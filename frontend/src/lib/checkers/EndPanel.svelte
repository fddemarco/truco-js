<script lang="ts">
  import NextGame from "$lib/table/NextGame.svelte";
  import { outcome, why } from "./text";
  import type { CheckersView } from "./types";

  // The match is over: who won and why, low enough to leave most of the board in sight.
  let { view, mySeats }: { view: CheckersView; mySeats: readonly number[] } = $props();
</script>

<div
  class="fixed inset-0 z-40 flex items-end justify-center bg-black/35 p-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
  role="dialog"
  aria-labelledby="checkers-end"
>
  <section
    class="theme-table table-panel w-full max-w-md space-y-2 rounded-2xl p-4 text-center text-amber-50"
    data-testid="end"
  >
    <h2 id="checkers-end" class="text-2xl font-black text-amber-300">{outcome(view, mySeats)}</h2>
    <p class="text-sm">{why(view)}</p>
    <div class="pt-2"><NextGame {view} /></div>
  </section>
</div>
