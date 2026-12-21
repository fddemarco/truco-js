<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { play } from "$lib/audio.svelte";
  import { preloadAvatars } from "$lib/avatar/preload";
  import TableShell from "$lib/table/TableShell.svelte";
  import ChinchonTable from "./ChinchonTable.svelte";
  import { ChinchonSession } from "./session.svelte";

  // A chinchón table: the session keeps it fresh and plays the moves as beats; TableShell
  // draws what every table game shares (lobby, seat switcher, hot-seat curtain).
  let { gameId }: { gameId: string } = $props();

  // svelte-ignore state_referenced_locally
  const game = new ChinchonSession(gameId, () => goto("/", { replaceState: true }));
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
  const shuffleAt = $derived(game.plan?.endsAt ?? null);
  $effect(() => {
    if (shuffleAt !== null) play("shuffle");
  });
</script>

<TableShell {game} gameName="chinchón">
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
