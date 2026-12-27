<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { goto } from "$app/navigation";
  import GameTable from "$lib/components/GameTable.svelte";
  import { TrucoSession } from "$lib/gameSession.svelte";
  import { play } from "$lib/audio.svelte";
  import { preloadAvatars } from "$lib/avatar/preload";
  import { preloadDeck } from "$lib/cardPreload";
  import ChampionHint from "$lib/components/tutorial/ChampionHint.svelte";
  import ChampionWhisper from "$lib/components/tutorial/ChampionWhisper.svelte";
  import { CHAMPION } from "$lib/bots/roster";
  import cheers from "$lib/truco/cheers";
  import { t } from "$lib/i18n.svelte";
  import { leagueOf, tell } from "$lib/story/partido";
  import TableShell from "$lib/table/TableShell.svelte";
  import { loadAssisted } from "$lib/table/storage";
  import type { TableView } from "$lib/table/types";
  import { Assistant, httpSeatState } from "$lib/tutorial/assisted.svelte";

  // The table: networking, beats and the deal live in the session; TableShell lays out what
  // every table game shares (lobby, seat switcher, hot-seat curtain) and this page draws
  // truco's table inside it.
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new TrucoSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => preloadDeck("spanish"));
  onMount(() => game.start());

  // Assisted mode: the champion suggests this seat's move on its turn, as the tutorial's coach
  // (a pop-up with the move) or casual play's whispers (an aside).
  const assist = loadAssisted(game.gameId);
  const assistant = assist ? new Assistant(httpSeatState(game.gameId, () => game.token)) : null;
  $effect(() => {
    void assistant?.update(game.view, game.busy);
  });

  // A partido of the story mode goes back to it, and tells it how it ended.
  const league = leagueOf(game.gameId);
  $effect(() => {
    const { view } = game;
    if (league && view) untrack(() => void tell(view));
  });

  // Fetch every seated character's faces and señas while the lobby fills and the deck is
  // shuffled, so the first seña at the table is already decoded.
  $effect(() => {
    if (game.view) preloadAvatars(game.view.seats.map((s) => s.character));
  });

  // The table shuffles while it waits to deal (the server deals at `deal_at`).
  const shuffleAt = $derived(game.plan?.endsAt ?? null);
  $effect(() => {
    if (shuffleAt !== null) play("shuffle");
  });

  const teamOf = (seat: number) =>
    game.view ? game.view.team_names[game.view.seats[seat].team] : null;
</script>

<TableShell
  {game}
  {cheers}
  gameName="truco"
  seatNote={teamOf}
  back={league ? { href: league, label: t("truco.story.goOn") } : null}
>
  {#snippet table(view)}
    <GameTable
      view={game.display ?? view}
      viewer={view.me ?? game.seat ?? 0}
      mates={game.mates}
      onMate={(s) => game.choose(s)}
      offset={game.offset}
      beat={game.beat}
      thinking={game.thinking}
      swept={game.swept}
      busy={game.busy}
      onAct={(a) => game.act(a)}
      nextDeal={game.plan}
      onSena={view.mode === "interactive" ? (s, spot, ms) => game.sena(s, spot, ms) : undefined}
      onLook={(s) => game.setLook(s)}
    />
    {#if assist === "whisper"}
      <ChampionWhisper
        line={assistant?.hint?.line ?? null}
        name={CHAMPION.label}
        marker={CHAMPION.marker}
      />
    {:else if assistant}
      <ChampionHint
        action={assistant.hint?.action ?? null}
        name={CHAMPION.label}
        marker={CHAMPION.marker}
        elo={CHAMPION.elo}
        onAct={(a) => game.act(a)}
      />
    {/if}
  {/snippet}
</TableShell>
