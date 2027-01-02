<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { play } from "$lib/audio.svelte";
  import { preloadAvatars } from "$lib/avatar/preload";
  import { preloadDeck } from "$lib/cardPreload";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import cheers from "./cheers";
  import EscobaTable from "./EscobaTable.svelte";
  import { READING, EscobaSession } from "./session.svelte";
  import { ESCOBA } from "./setup";

  // An escoba table: the session keeps it fresh and plays the moves as beats; TableShell
  // draws what every table game shares (lobby, seat switcher, hot-seat curtain).
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new EscobaSession(gameId, () => goto("/", { replaceState: true }));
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

<TableShell {game} gameName={nameOfGame("escoba")} {cheers}>
  {#snippet table(view)}
    <EscobaTable
      {view}
      events={game.beat?.events ?? []}
      busy={game.busy && game.beat?.kind !== READING}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      flights={game.flights}
      onPlay={(card, take) => game.play(card, take)}
    />
  {/snippet}
</TableShell>
