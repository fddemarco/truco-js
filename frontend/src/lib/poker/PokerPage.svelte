<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { preloadAvatars } from "$lib/avatar/preload";
  import { preloadDeck } from "$lib/cardPreload";
  import cheers from "./cheers";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import PokerTable from "./PokerTable.svelte";
  import { PokerSession } from "./session.svelte";
  import { POKER } from "./setup";

  // A poker table: the session keeps it fresh and plays the moves as beats; TableShell draws
  // what every table game shares (lobby, seat switcher, hot-seat curtain).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new PokerSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => preloadDeck("english"));
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
</script>

<TableShell {game} {cheers} gameName={POKER.name}>
  {#snippet table(view)}
    <PokerTable
      {view}
      events={game.beat?.events ?? []}
      busy={game.busy}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      onMove={(move) => game.play(move)}
    />
  {/snippet}
</TableShell>
