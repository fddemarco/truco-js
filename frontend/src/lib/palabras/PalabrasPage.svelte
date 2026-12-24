<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { preloadAvatars } from "$lib/avatar/preload";
  import cheers from "./cheers";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import PalabrasTable from "./PalabrasTable.svelte";
  import { PalabrasSession } from "./session.svelte";
  import { NAME } from "./types";

  // A table of the word game: the session keeps it fresh and plays the turns as beats;
  // TableShell draws what every table game shares (lobby, seat switcher, hot-seat curtain).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new PalabrasSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
</script>

<TableShell {game} {cheers} gameName={NAME}>
  {#snippet table(view)}
    <PalabrasTable
      {view}
      events={game.beat?.events ?? []}
      busy={game.busy}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      onPlay={(placed) => game.play(placed)}
      onSwap={(letters) => game.swap(letters)}
      onPass={() => game.pass()}
    />
  {/snippet}
</TableShell>
