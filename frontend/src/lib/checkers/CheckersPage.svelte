<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { preloadAvatars } from "$lib/avatar/preload";
  import { t } from "$lib/i18n.svelte";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import CheckersTable from "./CheckersTable.svelte";
  import { CheckersSession, legMs } from "./session.svelte";

  // A checkers table: the session keeps it fresh and plays the moves as beats; TableShell draws
  // what every table game shares (the lobby, players who left, ending early).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new CheckersSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
</script>

<TableShell {game} gameName={nameOfGame("checkers")}>
  {#snippet table(view)}
    <CheckersTable
      {view}
      mySeats={game.mySeats}
      events={game.beat?.events ?? []}
      busy={game.busy}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      moving={game.moving}
      slide={legMs()}
      onPlay={(path, made) => game.play(path, made)}
      onHuff={(cell) => game.huff(cell)}
    />
  {/snippet}
</TableShell>
