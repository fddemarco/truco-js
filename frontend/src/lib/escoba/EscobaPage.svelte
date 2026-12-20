<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { play } from "$lib/audio.svelte";
  import { preloadAvatars } from "$lib/avatar/preload";
  import TableShell from "$lib/table/TableShell.svelte";
  import EscobaTable from "./EscobaTable.svelte";
  import { EscobaSession } from "./session.svelte";

  // An escoba table: the session keeps it fresh and plays the moves as beats; TableShell
  // draws what every table game shares (lobby, seat switcher, hot-seat curtain).
  let { gameId }: { gameId: string } = $props();

  // svelte-ignore state_referenced_locally
  const game = new EscobaSession(gameId, () => goto("/", { replaceState: true }));
  onMount(() => game.start());

  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });
  const shuffleAt = $derived(game.plan?.endsAt ?? null);
  $effect(() => {
    if (shuffleAt !== null) play("shuffle");
  });
</script>

<TableShell {game} gameName="escoba de 15">
  {#snippet table(view)}
    <EscobaTable
      {view}
      events={game.beat?.events ?? []}
      busy={game.busy}
      thinking={game.thinking}
      beatSeat={game.beat?.seat ?? null}
      onPlay={(card, take) => game.play(card, take)}
    />
  {/snippet}
</TableShell>
