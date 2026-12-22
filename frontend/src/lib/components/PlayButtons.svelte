<script lang="ts">
  import { goto } from "$app/navigation";
  import { t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";
  import { createRoom } from "$lib/room/room.svelte";
  import type { SetupGame } from "$lib/setup/game";
  import Icon from "./Icon.svelte";

  // The two ways to play any game, on its home: a room for an online game (one tap: it is set
  // as the last table, and changed inside), or on this device.
  let { game }: { game: Pick<SetupGame, "id" | "load"> } = $props();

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
  const big = (main: boolean) =>
    `flex w-full items-center gap-4 rounded-2xl px-6 py-4 shadow-lg transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:opacity-60 ${
      main
        ? "bg-amber-400 text-amber-950 hover:bg-amber-300"
        : "bg-[#5e3a1c] text-amber-50 hover:bg-[#6f4623]"
    }`;
</script>

{#snippet label(icon: IconName, title: string, hint: string, main: boolean)}
  <span
    class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full {main
      ? 'bg-amber-950/10'
      : 'bg-white/10'}"
  >
    <Icon name={icon} class="h-6 w-6" />
  </span>
  <span class="text-left">
    <span class="block text-2xl font-black">{title}</span>
    <span class="block text-sm font-medium">{hint}</span>
  </span>
{/snippet}

<div class="space-y-3">
  <button type="button" class={big(true)} disabled={busy} onclick={create}>
    {@render label("users", t("home.create"), t("home.onlineHint"), true)}
  </button>
  {#if error}<p class="rounded-lg bg-white/90 px-3 py-1 text-red-700" role="alert">{error}</p>{/if}
  <a href="/{game.id}/local" class={big(false)}>
    {@render label("bot", t("setup.local"), t("home.localHint"), false)}
  </a>
</div>
