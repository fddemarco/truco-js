<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { preloadAvatars } from "$lib/avatar/preload";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import LudoTable from "./LudoTable.svelte";
  import { LudoSession } from "./session.svelte";

  // A ludo table: the session keeps it fresh and plays the moves as beats; TableShell draws
  // what every table game shares (lobby, seat switcher).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new LudoSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
</script>

<TableShell {game} gameName={nameOfGame("ludo")}>
  {#snippet table(view)}
    <LudoTable
      {view}
      home={view.seats[game.mySeats[0] ?? 0].arm}
      events={game.beat?.events ?? []}
      busy={game.busy}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      onRoll={() => game.roll()}
      onMove={(token) => game.advance(token)}
    />
  {/snippet}
</TableShell>
