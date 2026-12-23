<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { api, errorMessage } from "$lib/api/client";
  import { t } from "$lib/i18n.svelte";
  import { log } from "$lib/log";
  import { goneNotice, leaveNotice } from "$lib/table/notice";
  import { loadRoom } from "$lib/table/storage";
  import type { TableView } from "$lib/table/types";
  import { enterGame } from "$lib/room/room.svelte";
  import { nameTable } from "$lib/look/look.svelte";
  import RoomPage from "$lib/room/RoomPage.svelte";
  import TrucoPage from "$lib/components/TrucoPage.svelte";
  import CanastaPage from "$lib/canasta/CanastaPage.svelte";
  import CasitaPage from "$lib/casita/CasitaPage.svelte";
  import ChanchoPage from "$lib/chancho/ChanchoPage.svelte";
  import ChinchonPage from "$lib/chinchon/ChinchonPage.svelte";
  import DominoPage from "$lib/domino/DominoPage.svelte";
  import EscobaPage from "$lib/escoba/EscobaPage.svelte";
  import GeneralaPage from "$lib/generala/GeneralaPage.svelte";
  import NavalPage from "$lib/naval/NavalPage.svelte";
  import PalabrasPage from "$lib/palabras/PalabrasPage.svelte";
  import PokerPage from "$lib/poker/PokerPage.svelte";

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

{#if kind === "escoba"}
  <EscobaPage {gameId} onRoom={show} />
{:else if kind === "chinchon" || kind === "conga"}
  <ChinchonPage {gameId} game={kind} onRoom={show} />
{:else if kind === "chancho"}
  <ChanchoPage {gameId} onRoom={show} />
{:else if kind === "casita"}
  <CasitaPage {gameId} onRoom={show} />
{:else if kind === "canasta"}
  <CanastaPage {gameId} onRoom={show} />
{:else if kind === "domino"}
  <DominoPage {gameId} onRoom={show} />
{:else if kind === "palabras"}
  <PalabrasPage {gameId} onRoom={show} />
{:else if kind === "generala"}
  <GeneralaPage {gameId} onRoom={show} />
{:else if kind === "naval"}
  <NavalPage {gameId} onRoom={show} />
{:else if kind === "poker"}
  <PokerPage {gameId} onRoom={show} />
{:else if kind === "room"}
  <RoomPage {gameId} onStarted={show} />
{:else if kind !== null}
  <TrucoPage {gameId} onRoom={show} />
{:else if offline}
  <p class="mt-8 text-center text-sm text-red-400" role="alert">{t("game.offline")}</p>
{/if}
