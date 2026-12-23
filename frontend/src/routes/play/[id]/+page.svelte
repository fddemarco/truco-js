<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { api, errorMessage } from "$lib/api/client";
  import { t } from "$lib/i18n.svelte";
  import { log } from "$lib/log";
  import { goneNotice, leaveNotice } from "$lib/table/notice";
  import { TABLES } from "$lib/table/pages";
  import { loadRoom } from "$lib/table/storage";
  import type { TableView } from "$lib/table/types";
  import { enterGame } from "$lib/room/room.svelte";
  import { nameTable } from "$lib/look/look.svelte";
  import RoomPage from "$lib/room/RoomPage.svelte";

  // The table of any game: one look at the game (as a spectator) says which, then its page
  // takes over (its session polls from there).
  const gameId = page.params.id ?? "";
  let kind = $state<string | null>(null);

  /** What a view shows: a game by its name, or the room it is set up in (ADR 0011). */
  async function show(next: TableView) {
    nameTable(next.game ?? "truco");
    if ("room" in next) kind = "room";
    else {
      const token = loadRoom(gameId);
      if (token) await enterGame(gameId, token);
      kind = next.game ?? "truco";
    }
  }
  const Table = $derived(TABLES[kind ?? "truco"] ?? TABLES.truco);
  let offline = $state(false);

  onMount(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const ask = async () => {
      const res = await api
        .GET("/api/games/{game_id}", { params: { path: { game_id: gameId } } })
        .catch(() => null);
      if (stopped) return;
      if (res?.data) {
        offline = false;
        await show(res.data);
      } else if (res?.response.status === 404) {
        log.warn("game.not_found", { game_id: gameId });
        // A wrong link, or a game already deleted: the hub says why.
        leaveNotice(goneNotice(gameId, errorMessage(res.error)));
        void goto("/", { replaceState: true });
      } else {
        offline = true;
        timer = setTimeout(ask, 1000);
      }
    };
    void ask();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  });
</script>

{#if kind === "room"}
  <RoomPage {gameId} onStarted={show} />
{:else if kind !== null}
  <Table {gameId} game={kind} onRoom={show} />
{:else if offline}
  <p class="mt-8 text-center text-sm text-red-400" role="alert">{t("game.offline")}</p>
{/if}
