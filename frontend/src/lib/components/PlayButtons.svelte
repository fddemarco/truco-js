<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import { warmLocalTable } from "$lib/local/server";
  import { createRoom } from "$lib/room/room.svelte";
  import type { SetupGame } from "$lib/setup/game";
  import BigChoice from "./BigChoice.svelte";

  // The two ways to play any game, on its home: a room for an online game (one tap: it is set
  // as the last table, and changed inside), or on this device. `choice` draws each of them:
  // truco's home, on the bar's table, has its own (PlaySign). Without online games ($lib/flags)
  // there is only the second.
  let {
    game,
    choice: Choice = BigChoice,
  }: { game: Pick<SetupGame, "id" | "load">; choice?: typeof BigChoice } = $props();

  // The offline table's engine takes seconds to start: by the time a table is set up, it is on.
  onMount(warmLocalTable);

  let busy = $state(false);
  let error = $state<string | null>(null);
  async function create() {
    busy = true;
    error = null;
    const room = await createRoom(game);
    if ("error" in room) {
      error = room.error;
      busy = false;
    } else await goto(`/play/${room.id}`);
  }
</script>

<div class="space-y-3">
  {#if flags.online}
    <Choice
      main
      icon="users"
      title={t("home.create")}
      hint={t("home.onlineHint")}
      disabled={busy}
      onclick={create}
    />
    {#if error}<p class="rounded-lg bg-white/90 px-3 py-1 text-red-700" role="alert">
        {error}
      </p>{/if}
  {/if}
  <Choice
    main={!flags.online}
    icon="bot"
    title={t("setup.local")}
    hint={t("home.localHint")}
    href="/{game.id}/local"
  />
</div>
