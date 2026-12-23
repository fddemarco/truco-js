<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import HomeCorner from "./HomeCorner.svelte";
  import Icon from "./Icon.svelte";
  import ScreenButton from "./ScreenButton.svelte";

  // The header of the homes on the bar's table (the hub's and truco's): its buttons stay in place
  // over the table, which scrolls under them. Between them it is nothing, neither painted nor in
  // the way of a tap. `back`: the way back to the hub, for a game's home.
  let { back = false }: { back?: boolean } = $props();
</script>

<header
  class="pointer-events-none sticky top-[env(safe-area-inset-top)] z-20 -mt-3 h-18 *:pointer-events-auto"
>
  <div class="absolute top-4 left-0 z-10 flex gap-2">
    {#if back}
      <a
        href="/"
        class="flex min-h-10 items-center gap-1 rounded-full bg-slate-950/45 py-1 pr-4 pl-2 text-sm font-semibold text-white backdrop-blur hover:bg-slate-950/65"
        ><Icon name="chevronLeft" class="h-4 w-4" />{t("hub.back")}</a
      >
    {/if}
    <ScreenButton
      class="rounded-full bg-slate-950/45 p-2.5 text-white backdrop-blur hover:bg-slate-950/65"
    />
  </div>
  <div class="absolute top-0 -right-4 left-0 h-0"><HomeCorner compact={back} /></div>
</header>
