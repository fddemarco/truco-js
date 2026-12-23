<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { play } from "$lib/audio.svelte";
  import { preloadAvatars } from "$lib/avatar/preload";
  import { preloadDeck } from "$lib/cardPreload";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";
  import ChinchonTable from "./ChinchonTable.svelte";
  import { ChinchonSession } from "./session.svelte";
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

<TableShell {game} gameName={VARIANTS[played].name}>
  {#snippet table(view)}
    <ChinchonTable
      {view}
      events={game.beat?.events ?? []}
      busy={game.busy}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      onDraw={(source) => game.draw(source)}
      onThrow={(card) => game.throwCard(card)}
      onCut={(card) => game.cut(card)}
    />
  {/snippet}
</TableShell>
