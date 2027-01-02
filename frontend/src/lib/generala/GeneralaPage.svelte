<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { preloadAvatars } from "$lib/avatar/preload";
  import cheers from "./cheers";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import GeneralaTable from "./GeneralaTable.svelte";
  import { GeneralaSession } from "./session.svelte";

  // A generala table: the session keeps it fresh and plays the moves as beats; TableShell draws
  // what every table game shares (lobby, seat switcher).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new GeneralaSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
</script>

<TableShell {game} {cheers} gameName={nameOfGame("generala")}>
  {#snippet table(view)}
    <GeneralaTable
      {view}
      events={game.beat?.events ?? []}
      busy={game.busy}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      onRoll={(keep) => game.roll(keep)}
      onWrite={(box) => game.write(box)}
    />
  {/snippet}
</TableShell>
