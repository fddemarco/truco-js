<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import Earned from "$lib/shop/Earned.svelte";
  import { newGame, tableExit } from "./exit";

  /** Where to go from a finished game: back to its room with the same people, or to set
   * another one up, or the other games. */
  let { view }: { view: { id: string; game: string } } = $props();
  const exit = tableExit();
</script>

<nav class="flex flex-wrap items-center justify-center gap-2">
  <Earned id={view.id} />
  {#if exit?.again}
    <button class="btn btn-primary" onclick={exit.again.go}
      >{t(exit.again.open ? "room.back" : "room.again")}</button
    >
  {:else if exit?.back}
    <a class="btn btn-primary" href={exit.back.href}>{exit.back.label}</a>
  {:else}
    <a class="btn btn-primary" href={newGame(view)}>{t("end.newGame")}</a>
  {/if}
  <a class="btn" href="/">{t("end.games")}</a>
</nav>
