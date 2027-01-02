<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { preloadAvatars } from "$lib/avatar/preload";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import NavalTable from "./NavalTable.svelte";
  import { NavalSession } from "./session.svelte";

  // A naval battle table: the session keeps it fresh and plays the moves as beats; TableShell
  // draws what every table game shares (lobby, seat switcher, the curtain between two players
  // on one device).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new NavalSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
</script>

<TableShell {game} gameName={nameOfGame("naval")}>
  {#snippet table(view)}
    <!-- Until the next player's own view comes, what there is has the other one's ships. -->
    {#if game.seat === null || view.me === game.seat}
      {#key view.me}
        <NavalTable
          {view}
          events={game.beat?.events ?? []}
          busy={game.busy}
          thinking={game.thinking}
          beatSeat={game.beat?.seat ?? null}
          onPlace={(ships) => game.place(ships)}
          onFire={(cells) => game.fire(cells)}
        />
      {/key}
    {/if}
  {/snippet}
</TableShell>
