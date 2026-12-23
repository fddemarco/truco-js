<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { play } from "$lib/audio.svelte";
  import { preloadAvatars } from "$lib/avatar/preload";
  import { preloadDeck } from "$lib/cardPreload";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import ChanchoTable from "./ChanchoTable.svelte";
  import { ChanchoSession } from "./session.svelte";
  import { CHANCHO } from "./setup";

  // A chancho va table: the session keeps it fresh and plays the moves as beats; TableShell
  // draws what every table game shares (lobby, seat switcher, hot-seat curtain).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new ChanchoSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => preloadDeck("spanish"));
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
  const shuffleAt = $derived(game.plan?.endsAt ?? null);
  $effect(() => {
    if (shuffleAt !== null) play("shuffle");
  });
</script>

<TableShell {game} gameName={CHANCHO.name}>
  {#snippet table(view)}
    <ChanchoTable
      {view}
      events={game.beat?.events ?? []}
      busy={game.busy}
      onPass={(card) => game.pass(card)}
      onChancho={() => game.chancho()}
    />
  {/snippet}
</TableShell>
