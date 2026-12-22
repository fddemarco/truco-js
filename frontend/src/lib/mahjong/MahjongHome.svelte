<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import BigChoice from "$lib/components/BigChoice.svelte";
  import GameHome from "$lib/components/GameHome.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import Sheet from "$lib/setup/Sheet.svelte";
  import { clock, newGame } from "./game";
  import LayoutPicker from "./LayoutPicker.svelte";
  import { layoutOf, type LayoutId } from "./layouts";
  import { gameSave, loadOptions, optionsSave, recordsSave } from "./store";
  import { preloadFaces } from "./tiles";

  // Mahjong's home, with its own ways to play: go on with the game left halfway (or deal one
  // of the last layout), or choose another layout.
  const saved = gameSave.load();
  const going = saved?.moves.length ? saved : null;
  const options = loadOptions();
  const layout = layoutOf(going?.layout ?? options.layout);

  onMount(() => preloadFaces(i18n.locale));

  function pick(id: LayoutId) {
    optionsSave.save({ ...options, layout: id });
    gameSave.save(newGame(id));
    // Over the menu's own history entry: going back from the table lands on this page.
    void goto("/mahjong/play", { replaceState: true });
  }
</script>

<GameHome game="mahjong">
  {#snippet play()}
    <div class="space-y-3">
      <BigChoice
        main
        icon="play"
        title={t(going ? "mahjong.resume" : "mahjong.play")}
        hint={going
          ? t("mahjong.resumeHint", {
              layout: t(layout.name),
              n: layout.places.length - going.moves.length * 2,
              time: clock(going.ms),
            })
          : t("mahjong.playHint", { layout: t(layout.name), n: layout.places.length })}
        href="/mahjong/play"
      />
      <BigChoice
        icon="shapes"
        title={t("mahjong.choose")}
        hint={t("mahjong.chooseHint")}
        onclick={() => openSheet("layouts")}
      />
    </div>
  {/snippet}
</GameHome>

{#if page.state.sheet === "layouts"}
  <Sheet title={t("mahjong.newGame")} wide onClose={closeSheets}>
    {#if going}<p class="mb-3 text-sm text-amber-100/80">{t("mahjong.loses")}</p>{/if}
    <LayoutPicker records={recordsSave.load() ?? {}} current={layout.id} onPick={pick} />
  </Sheet>
{/if}
