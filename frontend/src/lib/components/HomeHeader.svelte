<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import FullIcon from "$lib/shop/FullIcon.svelte";
  import HomeCorner from "./HomeCorner.svelte";
  import Icon from "./Icon.svelte";

  // The header of the homes on the bar's table (the hub's and truco's): its buttons stay in place
  // over the table, which scrolls under them. Between them it is nothing, neither painted nor in
  // the way of a tap. `back`: the way back to the hub, for a game's home;
  // the hub has Ignitro completo there.
  let { back = false }: { back?: boolean } = $props();
</script>

<header
  class="pointer-events-none sticky top-[env(safe-area-inset-top)] z-20 -mt-3 h-18 *:pointer-events-auto"
>
  {#if back}
    <a
      href="/"
      class="absolute top-4 left-0 z-10 flex min-h-10 items-center gap-1 rounded-full bg-slate-950/45 py-1 pr-4 pl-2 text-sm font-semibold text-white backdrop-blur hover:bg-slate-950/65"
      ><Icon name="chevronLeft" class="h-4 w-4" />{t("hub.back")}</a
    >
  {:else}
    <div class="absolute top-3 left-0 z-20 empty:hidden"><FullIcon /></div>
  {/if}
  <div class="absolute top-0 -right-4 left-0 h-0"><HomeCorner compact={back} /></div>
</header>
