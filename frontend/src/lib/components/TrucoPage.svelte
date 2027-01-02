<script lang="ts">
  import { nameOfGame } from "$lib/games";
  import { onMount, untrack } from "svelte";
  import { goto } from "$app/navigation";
  import GameTable from "$lib/components/GameTable.svelte";
  import { TrucoSession } from "$lib/gameSession.svelte";
  import { play } from "$lib/audio.svelte";
  import { profile } from "$lib/profile.svelte";
  import { preloadAvatars } from "$lib/avatar/preload";
  import { preloadDeck } from "$lib/cardPreload";
  import cheers from "$lib/truco/cheers";
  import { t } from "$lib/i18n.svelte";
  import { Lesson } from "$lib/story/lesson/lesson.svelte";
  import RockTalk from "$lib/story/lesson/RockTalk.svelte";
  import { leagueOf, tell, tellsAt } from "$lib/story/match";
  import { momentOf } from "$lib/story/tells.svelte";
  import { leaveRock, story, taught } from "$lib/story/story.svelte";
  import TableShell from "$lib/table/TableShell.svelte";
  import type { TableView } from "$lib/table/types";

  // The table: networking, beats and the deal live in the session; TableShell lays out what
  // every table game shares (the lobby, giving up, who is away) and this page draws
  // truco's table inside it.
  let { gameId, onRoom }: { gameId: string; onRoom?: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const game = new TrucoSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  game.onTurned = onRoom ?? null;
  onMount(() => preloadDeck("spanish"));
  onMount(() => game.start());

  // A match of the story mode goes back to it, and tells it how it ended.
  const league = leagueOf(game.gameId);
  $effect(() => {
    const { view } = game;
    if (league && view) untrack(() => void tell(view));
  });

  // A rival alone against the player lets a signal slip now and then, before moving.
  const tells = tellsAt(game);
  if (tells) game.holds = (latest) => tells.holds(latest);
  onMount(() => () => tells?.stop());
  $effect(() => {
    const { view, busy } = game;
    if (tells?.due && !busy && view && momentOf(view) === tells.due.at)
      untrack(() => tells.show(profile.timing.signalMs));
  });

  // Rock's lesson: he speaks between the moves, and at match point the story goes on.
  const CLUB = "/truco/story/neighborhood";
  const lesson = story().lesson === game.gameId ? new Lesson() : null;
  if (lesson) {
    game.holds = (latest) => lesson.holds(latest);
    // What he says about a hand is said over its cards.
    game.holdsDeal = ({ started, phase }) =>
      started && !phase && (game.busy || lesson.lines.length > 0);
  }
  $effect(() => {
    const { beat, thinking } = game;
    if (lesson && beat && !thinking) untrack(() => lesson.saw(beat));
  });
  $effect(() => {
    const { view, busy } = game;
    if (!lesson || !view || busy) return;
    if (view.ended) leaveRock();
    else untrack(() => lesson.settled(view));
  });
  $effect(() => {
    if (lesson && !lesson.lines.length) untrack(() => void game.refresh());
  });
  $effect(() => {
    if (lesson?.over) untrack(endLesson);
  });
  function endLesson() {
    taught();
    void goto(CLUB, { replaceState: true });
  }
  const shown = $derived.by(() => {
    const view = game.display ?? game.view;
    return lesson && view ? { ...view, actions: lesson.allowed(view) } : view;
  });

  // Fetch every seated character's faces and signals while the lobby fills and the deck is
  // shuffled, so the first signal at the table is already decoded.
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
  gameName={nameOfGame("truco")}
  seatNote={teamOf}
  back={league || lesson ? { href: league ?? CLUB, label: t("truco.story.goOn") } : null}
>
  {#snippet table(view)}
    <GameTable
      view={shown ?? view}
      viewer={view.me ?? game.seat ?? 0}
      mates={game.mates}
      onMate={(s) => game.choose(s)}
      offset={game.offset}
      beat={game.beat}
      thinking={game.thinking}
      swept={game.swept}
      busy={game.busy}
      onAct={(a) => game.act(a)}
      nextDeal={lesson ? null : game.plan}
      onSignal={view.mode === "interactive" ? (s, spot, ms) => game.signal(s, spot, ms) : undefined}
      face={tells?.signal && tells.seat !== null
        ? { seat: tells.seat, signal: tells.signal }
        : null}
      onFace={(s, ms) => tells?.copy(s, ms)}
      onLook={(s) => game.setLook(s)}
    />
    {#if lesson}<RockTalk {lesson} onSkip={endLesson} />{/if}
  {/snippet}
</TableShell>
