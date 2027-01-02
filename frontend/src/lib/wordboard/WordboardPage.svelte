<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { preloadAvatars } from "$lib/avatar/preload";
  import cheers from "./cheers";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import WordboardTable from "./WordboardTable.svelte";
  import { WordboardSession } from "./session.svelte";

  // A table of the word game: the session keeps it fresh and plays the turns as beats;
  // TableShell draws what every table game shares (lobby, seat switcher, hot-seat curtain).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new WordboardSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
</script>

<TableShell {game} {cheers} gameName={nameOfGame("wordboard")}>
  {#snippet table(view)}
    <WordboardTable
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
