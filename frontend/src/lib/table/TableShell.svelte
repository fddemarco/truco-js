<script lang="ts" generics="V extends TableView, B extends Beat<V>">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import type { Beat } from "./beats";
  import { setReportView } from "./debugReport";
  import Lobby from "./Lobby.svelte";
  import type { TableSession } from "./session.svelte";
  import type { TableView } from "./types";

  // Everything around a game's table, for any table game: the error banner, the lobby while
  // seats are open, the host's "free seat" for players away, the seat switcher of local
  // multiplayer and the hot-seat curtain. `table` draws the game once it has started.
  let {
    game,
    gameName,
    table,
    seatNote,
  }: {
    game: TableSession<V, B>;
    /** The game's name, as the invite to the table says it. */
    gameName: string;
    table: Snippet<[V]>;
    seatNote?: (seat: number) => string | null;
  } = $props();

  let joinName = $state(profile.name);

  // A bug report (the table's menu, `window.__trucoReport()`) has the last view drawn.
  $effect(() => setReportView(game.view, game.seat));
  $effect(() => () => setReportView(null));

  // During the game the host sees seats whose player is away, to free them.
  const away = $derived(
    game.host && game.view?.started
      ? game.view.seats.filter(
          (s) => s.kind === "human" && s.joined && !s.online && !game.mySeats.includes(s.seat),
        )
      : [],
  );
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

{#if game.view}
  {@const view = game.view}
  {#if showLobby}
    <Lobby
      {view}
      mySeats={game.mySeats}
      isHost={game.host !== null}
      url={page.url.href}
      {gameName}
      bind:name={joinName}
      onJoin={(s) => game.join(s, joinName, profile.character)}
      onReset={(s) => game.resetSeat(s)}
      {seatNote}
    />
  {:else if !game.mySeats.length}
    <p class="mb-3 text-center text-sm text-slate-400">{t("game.noSeats")}</p>
  {/if}

  {#if away.length}
    <div
      class="theme-table table-glass fixed right-3 bottom-3 z-[55] space-y-1 rounded-xl p-3 text-sm"
    >
      {#each away as s (s.seat)}
        <p class="flex items-center gap-2">
          <span>{s.name} · <span class="text-red-400">{t("game.away")}</span></span>
          <button class="btn" title={t("game.resetHint")} onclick={() => game.resetSeat(s.seat)}>
            {t("game.resetSeat")}
          </button>
        </p>
      {/each}
    </div>
  {/if}

  {#if game.local}
    <div class="mb-3 flex items-center gap-2 text-sm">
      <span class="font-semibold">{t("game.mySeats")}:</span>
      {#each game.mySeats as s (s)}
        <button class="btn {s === game.seat ? 'btn-primary' : ''}" onclick={() => game.choose(s)}>
          {view.seats[s].name}
        </button>
      {/each}
    </div>
  {/if}

  {#if game.seat !== null && !game.revealed}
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
    {@render table(view)}
  {/if}
{/if}
