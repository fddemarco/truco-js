<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import { warmLocalTable } from "$lib/local/localTable";
  import { createRoom } from "$lib/room/room.svelte";
  import type { SetupGame } from "$lib/setup/game";
  import { wayBack } from "$lib/table/left";
  import { profile } from "$lib/profile.svelte";
  import BigChoice from "./BigChoice.svelte";

  import WelcomeDialog from "./WelcomeDialog.svelte";

  // The two ways to play any game, on its home: a room for an online game (one tap: it is set
  // as the last table, and changed inside), or on this device. `choice` draws each of them:
  // truco's home, on the bar's table, has its own (PlaySign). Without online games ($lib/flags)
  // there is only the second.
  let {
    game,
    choice: Choice = BigChoice,
    first,
    shut,
  }: {
    game: Pick<SetupGame, "id" | "load">;
    choice?: typeof BigChoice;
    /** What the game has to play before these, in their place as the main one. */
    first?: { title: string; hint: string; href: string };
    /** What opens Match local, while it can't be played yet. */
    shut?: string | null;
  } = $props();

  // The offline table's engine may take seconds to start: by the time a table is set up, it is on.
  onMount(() => warmLocalTable(game.id));

  /** The game left halfway on this device comes before starting another. */
  const left = $derived(wayBack(game.id));

  let busy = $state(false);
  let error = $state<string | null>(null);
  /** A room shows who made it: the first time, they say who they are. */
  let asking = $state(false);
  async function create() {
    asking = !profile.name;
    if (asking) return;
    busy = true;
    error = null;
    const room = await createRoom(game);
    if ("error" in room) {
      error = room.error;
      busy = false;
    } else await goto(`/play/${room.id}`);
  }
</script>

{#if asking}<WelcomeDialog onDone={create} />{/if}
<div class="space-y-3">
  {#if left}<Choice
      main
      icon="play"
      title={t("home.goOn")}
      hint={t("home.goOnHint")}
      href={left}
    />{/if}
  {#if first}<Choice main={!left} icon="flag" {...first} />{/if}
  {#if flags.online}
    <Choice
      main={!first && !left}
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
    main={!flags.online && !first && !left}
    icon="bot"
    title={t("setup.local")}
    hint={shut ?? t("home.localHint")}
    disabled={!!shut}
    href={shut ? undefined : `/${game.id}/local`}
  />
</div>
