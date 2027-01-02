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
  import ChinchonTable from "./ChinchonTable.svelte";
  import { READING, ChinchonSession } from "./session.svelte";
  import { VARIANTS, type ChinchonGame } from "./variants";

  // A chinchón or conga table: the session keeps it fresh and plays the moves as beats; TableShell
  // draws what every table game shares (lobby, seat switcher, hot-seat curtain).
  let {
    gameId,
    game: played = "chinchon",
    onRoom,
  }: { gameId: string; game?: ChinchonGame; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new ChinchonSession(gameId, () => goto("/", { replaceState: true }));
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

<TableShell {game} gameName={nameOfGame(played)} {cheers}>
  {#snippet table(view)}
    <ChinchonTable
      {view}
      events={game.beat?.events ?? []}
      busy={game.busy && game.beat?.kind !== READING}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      flights={game.flights}
      onDraw={(source) => game.draw(source)}
      onThrow={(card) => game.throwCard(card)}
      onCut={(card) => game.cut(card)}
    />
  {/snippet}
</TableShell>
