<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import WelcomeDialog from "$lib/components/WelcomeDialog.svelte";
  import { t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import { setupOf } from "$lib/setup/games";
  import type { TableView } from "$lib/table/types";
  import { RoomSession } from "./room.svelte";
  import RoomScreen from "./RoomScreen.svelte";

  // An online game's link before it starts: the session keeps the room fresh, whoever opens
  // the link comes in by themselves, and RoomScreen draws it for the game being set up.
  let { gameId, onStarted }: { gameId: string; onStarted: (next: TableView) => void } = $props();

  // svelte-ignore state_referenced_locally
  const room = new RoomSession(gameId, () => goto("/", { replaceState: true }));
  // svelte-ignore state_referenced_locally
  room.onTurned = onStarted;
  onMount(() => room.start());

  // Come in as soon as the player has a name (the welcome dialog asks on a first visit), but
  // not again after being taken out.
  let entered = $state(room.token !== undefined);
  $effect(() => {
    if (entered || !room.view || !profile.name) return;
    entered = true;
    void room.enter(profile.name, profile.character);
  });
</script>

{#if room.error || room.offline}
  <p
    class="fixed top-3 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-white shadow-lg"
    role="alert"
  >
    {room.error ?? t("game.offline")}
  </p>
{/if}

{#if !profile.name}<WelcomeDialog />{/if}
{#if room.view}
  <RoomScreen {room} view={room.view} game={setupOf(room.view.game)} {entered} />
{/if}
