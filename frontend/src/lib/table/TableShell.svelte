<script lang="ts" generics="V extends TableView, B extends Beat<V>">
  import { untrack, type Snippet } from "svelte";
  import { page } from "$app/state";
  import { cheers as words } from "$lib/cheers/cheer.svelte";
  import CheerLayer from "$lib/cheers/CheerLayer.svelte";
  import type { GameCheers } from "$lib/cheers/grade";
  import { t } from "$lib/i18n.svelte";
  import { DEVELOPER, flags, readChosen } from "$lib/flags";
  import { awardFor } from "$lib/achievements/award";
  import { unlocked } from "$lib/achievements/notices.svelte";
  import { paceOf } from "$lib/animation";
  import { profile } from "$lib/profile.svelte";
  import { stage } from "$lib/victory/stage";
  import { off } from "$lib/view";
  import type { Beat } from "./beats";
  import { setReportView } from "./debugReport";
  import AwayPlayers from "./AwayPlayers.svelte";
  import { canExit, provideTableExit, running, type ExitKind, type TableBack } from "./exit";
  import ExitDialog from "./ExitDialog.svelte";
  import Lobby from "./Lobby.svelte";
  import MatchEnded from "./MatchEnded.svelte";
  import { isLocalGame } from "$lib/local/localTable";
  import { loadRoom, savePlaying } from "./storage";
  import type { TableSession } from "./session.svelte";
  import type { TableView } from "./types";

  // Everything around a game's table, for any table game: the error banner, the ping, the lobby while
  // seats are open, the wait for players who left (and the host's "free seat"), giving the
  // game up or ending it and the screen after, the seat switcher of local multiplayer and the
  // hot-seat curtain. `table` draws the game once it has started.
  let {
    game,
    gameName,
    table,
    seatNote,
    cheers,
    back = null,
  }: {
    game: TableSession<V, B>;
    /** The game's name, as the invite to the table says it. */
    gameName: string;
    table: Snippet<[V]>;
    seatNote?: (seat: number) => string | null;
    /** How great the game's moves are, if its rules can say: a rare one earns a word. */
    cheers?: GameCheers<B>;
    /** What this game is a part of, if anything: leaving it goes back there. */
    back?: TableBack | null;
  } = $props();

  // /dev's "Probar" puts a panel at the tables to set how long each event is shown.
  let tuning = $state(DEVELOPER && readChosen().tuning === true);

  // A bug report (the table's menu, `window.__trucoReport()`) has the last view drawn.
  $effect(() => setReportView(game.view, game.seat));
  $effect(() => () => setReportView(null));

  // A game that is over on screen counts for the player's achievements, once.
  $effect(() => {
    const { view, mySeats, mates } = game;
    if (flags.achievements && view) untrack(() => void awardFor(view, mySeats, mates));
  });
  // They are said once the MVP's scene, which has nothing written on it, is over.
  $effect(() => {
    unlocked.held = game.finale !== null;
    return () => (unlocked.held = false);
  });

  // A game on this device can be gone back to from its home, unless it is a part of something
  // else, which has its own way back.
  const playing = $derived(
    game.latest && isLocalGame(game.gameId) && game.mySeats.length && !back
      ? running(game.latest)
      : null,
  );
  $effect(() => {
    if (playing !== null)
      savePlaying(game.gameId, playing ? untrack(() => game.latest!.game) : null);
  });

  // The MVP's scene comes at the end, so its drawings are fetched while the game is on, once the
  // table has had time for its own pictures.
  const SCENES_MS = 8000;
  const cast = $derived(
    flags.victories && profile.victories && game.view && running(game.view)
      ? [...new Set(game.view.seats.map((s) => s.character))].join()
      : "",
  );
  $effect(() => {
    if (!cast) return;
    const characters = cast.split(",");
    const later = setTimeout(() => {
      void import("$lib/victory/Finale.svelte").catch(() => {});
      for (const character of characters) void stage(character);
    }, SCENES_MS);
    return () => clearTimeout(later);
  });

  // The players the game waits for, and for the host any other one away, to free their seat.
  // From the newest view: a step's own, shown while moves play, has no countdown.
  const away = $derived(
    game.latest && running(game.latest)
      ? game.latest.seats.filter(
          (s) =>
            s.kind === "human" &&
            s.joined &&
            !game.mySeats.includes(s.seat) &&
            (s.forfeit_at || (game.host && !s.online)),
        )
      : [],
  );
  // Giving the game up or ending it: the table's menu asks, after a confirmation it happens.
  let asking = $state<ExitKind | null>(null);
  const can = (kind: ExitKind) =>
    canExit(kind, game.latest, game.seat, game.mySeats, game.host !== null);
  // svelte-ignore state_referenced_locally
  const inRoom = loadRoom(game.gameId) !== null;
  provideTableExit({
    can,
    ask: (kind) => (asking = kind),
    get again() {
      return inRoom ? { go: () => void game.again(), open: game.roomOpen } : null;
    },
    get back() {
      return back;
    },
  });
  function exit(kind: ExitKind) {
    asking = null;
    void (kind === "end" ? game.end() : game.forfeit());
  }
  const showLobby = $derived(
    game.view !== null &&
      (!game.view.started || (!game.mySeats.length && game.openSeats.length > 0)),
  );
</script>

<!-- Above the full-screen table too. -->
{#if game.error || game.offline}
  <p
    class="fixed top-3 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-white shadow-lg"
    role="alert"
  >
    {game.error ?? t("game.offline")}
  </p>
{/if}

{#if cheers}
  <CheerLayer {cheers} beat={game.beat} thinking={game.thinking} mySeats={game.mySeats} />
{/if}

<!-- Not over a great last play's word: that one first. -->
{#if game.finale && !words.shown}
  {@const finale = game.finale}
  {#await import("$lib/victory/Finale.svelte") then { default: Finale }}
    <Finale {finale} onDone={() => game.endFinale()} />
  {:catch}
    <!-- No connection: straight to the results. -->
    <span hidden {@attach () => game.endFinale()}></span>
  {/await}
{/if}

{#if tuning && game.view}
  {#await import("$lib/components/TimesPanel.svelte") then { default: TimesPanel }}
    <TimesPanel {game} onClose={() => (tuning = false)} />
  {/await}
{/if}

<!-- The polls' round trip, at the very top: tells a slow network from a slow server. -->
<p
  class="ping ping-{game.ping?.level ??
    'good'} pointer-events-auto fixed top-0.5 left-1/2 z-[59] flex -translate-x-1/2 items-center gap-1.5 rounded-full px-2 py-px text-[11px] font-semibold tabular-nums"
  title={game.ping
    ? game.ping.server === null
      ? t("game.pingTotal", { total: game.ping.total })
      : t("game.pingDetail", {
          total: game.ping.total,
          network: game.ping.network ?? 0,
          server: game.ping.server,
        })
    : undefined}
  data-testid="ping"
  {...off(!game.ping || !!game.error || game.offline)}
>
  <span class="ping-dot size-1.5 rounded-full" aria-hidden="true"></span>
  <span>{t("game.ping", { ms: game.ping?.total ?? 0 })}</span>
</p>

{#if game.view}
  {@const view = game.view}
  {#if showLobby}
    <Lobby
      {view}
      offset={game.offset}
      mySeats={game.mySeats}
      isHost={game.host !== null}
      url={page.url.href}
      {gameName}
      onJoin={(s) => game.join(s, profile.name, profile.character)}
      onReset={(s) => game.resetSeat(s)}
      {seatNote}
    />
  {:else if !game.mySeats.length}
    <p class="mb-3 text-center text-sm text-slate-400">{t("game.noSeats")}</p>
  {/if}

  <AwayPlayers
    seats={away}
    offset={game.offset}
    isHost={game.host !== null}
    onReset={(s) => game.resetSeat(s)}
  />
  {#if view.ended}
    <MatchEnded {view} mySeats={game.mySeats} />
  {:else if asking && can(asking)}
    {@const kind = asking}
    <ExitDialog {kind} onConfirm={() => exit(kind)} onClose={() => (asking = null)} />
  {/if}

  {#if game.local && !game.mates.length}
    <div class="mb-3 flex items-center gap-2 text-sm">
      <span class="font-semibold">{t("game.mySeats")}:</span>
      {#each game.mySeats as s (s)}
        <button class="btn {s === game.seat ? 'btn-primary' : ''}" onclick={() => game.choose(s)}>
          {view.seats[s].name}
        </button>
      {/each}
    </div>
  {/if}

  {#if game.seat !== null && !game.revealed && !view.ended}
    <!-- Hot-seat curtain: hide the previous player's cards until the next one is ready. -->
    <section class="card flex flex-col items-center gap-3 py-16 text-center" role="dialog">
      <p class="text-xl font-semibold">{t("game.turnOf", { name: view.seats[game.seat].name })}</p>
      <p class="text-sm text-slate-600">
        {t("game.passDevice", { name: view.seats[game.seat].name })}
      </p>
      <button class="btn btn-primary" onclick={() => (game.revealed = true)}>
        {t("game.reveal")}
      </button>
    </section>
  {:else if view.started}
    <!-- How long a table's own animations last, next to the slowest-looking ×1. -->
    <div class="contents" style:--pace={paceOf(profile.timing)}>{@render table(view)}</div>
  {/if}
{/if}

<style>
  .ping {
    background: rgb(0 0 0 / 0.45);
    color: rgb(255 255 255 / 0.85);
  }
  .ping-good .ping-dot {
    background: #4ade80;
  }
  .ping-fair .ping-dot {
    background: #facc15;
  }
  .ping-bad .ping-dot {
    background: #f87171;
  }
  .ping-bad {
    color: #fecaca;
  }
  /* A phone's table has its score strip at the very top (MOBILE_QUERY): the ping goes on the
     left, under the menu button, where the strip leaves room. */
  @media (max-width: 767px), (pointer: coarse) and (max-height: 500px) {
    .ping {
      top: 3.5rem;
      left: 0.75rem;
      translate: none;
    }
  }
</style>
