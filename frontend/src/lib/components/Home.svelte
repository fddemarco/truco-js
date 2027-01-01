<script lang="ts">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { lookAt } from "$lib/look/look.svelte";
  import type BigChoice from "./BigChoice.svelte";
  import GameHome from "./GameHome.svelte";
  import HomeMenu from "./HomeMenu.svelte";

  // A game's home: on the bar's table in the classic look, and in any other look the plain one.
  let { game, play }: { game: string; play?: Snippet<[typeof BigChoice]> } = $props();
</script>

{#if lookAt(page.url.pathname) === "classic"}
  <HomeMenu {game} {play} />
{:else}
  <GameHome {game} {play} />
{/if}
