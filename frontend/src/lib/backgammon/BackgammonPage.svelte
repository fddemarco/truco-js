<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { preloadAvatars } from "$lib/avatar/preload";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import BackgammonTable from "./BackgammonTable.svelte";
  import { BackgammonSession } from "./session.svelte";

  // A backgammon table: the session keeps it fresh and plays the moves as beats; TableShell
  // draws what every table game shares (lobby, seat switcher).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new BackgammonSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
</script>

<TableShell {game} gameName={nameOfGame("backgammon")}>
  {#snippet table(view)}
    <BackgammonTable
      {view}
      near={game.mySeats[0] === 1 ? 1 : 0}
      events={game.beat?.events ?? []}
      busy={game.busy}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      onRoll={() => game.roll()}
      onMove={(moves) => game.move(moves)}
      onCube={(kind) => game.play(kind)}
    />
  {/snippet}
</TableShell>
