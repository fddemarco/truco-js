<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { newGame, tableExit } from "./exit";

  /** Where to go from a finished game: back to its room with the same people, or to set
   * another one up, or the other games. */
  let { view }: { view: { id: string; game: string } } = $props();
  const exit = tableExit();
</script>

<nav class="flex flex-wrap justify-center gap-2">
  {#if exit?.again}
    <button class="btn btn-primary" onclick={exit.again.go}
      >{t(exit.again.open ? "room.back" : "room.again")}</button
    >
  {:else}
    <a class="btn btn-primary" href={newGame(view)}>{t("end.newGame")}</a>
  {/if}
  <a class="btn" href="/">{t("end.games")}</a>
</nav>
