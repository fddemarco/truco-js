<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import BigChoice from "$lib/components/BigChoice.svelte";
  import GameHome from "$lib/components/GameHome.svelte";
  import { t } from "$lib/i18n.svelte";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import type { Options } from "./game";
  import NewGame from "./NewGame.svelte";
  import { inPlay, loadGame, loadOptions, statsOf } from "./records";
  import { newGame } from "./session.svelte";
  import { timeText } from "$lib/timeText";

  // The solitario's home: go on with the game left half way (or play one like the last), or set
  // up a new one, with this device's records of the way it was last played.
  const saved = loadGame();
  const going = inPlay(saved);
  const options = loadOptions();
  const stats = statsOf(options);

  async function deal(next: Options) {
    newGame(next);
    // In place of the menu's history entry, so going back lands here with it closed.
    await goto("/solitario/play", { replaceState: true });
  }
</script>

<GameHome game="solitario">
  {#snippet play()}
    <div class="space-y-3">
      <BigChoice
        href="/solitario/play"
        icon="play"
        main
        title={t(going ? "solitario.continue" : "solitario.play")}
        hint={going && saved
          ? t("solitario.status", { time: timeText(saved.ms), n: saved.moves.length })
          : t("solitario.way", {
              draw: t(`solitario.draw.${options.draw}`),
              deck: options.deck,
            })}
      />
      <BigChoice
        icon="cards"
        title={t("solitario.new")}
        hint={t("solitario.newHint")}
        onclick={() => openSheet("solitario")}
      />
      {#if stats.played}
        <p class="text-center text-sm font-semibold text-amber-100/85" data-testid="records">
          {t("solitario.record", {
            won: stats.won,
            played: stats.played,
          })}{#if stats.bestMs !== null}
            {" · "}{t("solitario.bestTime", { time: timeText(stats.bestMs) })}{/if}
        </p>
      {/if}
    </div>
  {/snippet}
</GameHome>

{#if page.state.sheet === "solitario"}
  <NewGame {options} onDeal={deal} onClose={closeSheets} />
{/if}
