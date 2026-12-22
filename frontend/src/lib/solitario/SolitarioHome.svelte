<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import GameHome from "$lib/components/GameHome.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import type { Options } from "./game";
  import NewGame from "./NewGame.svelte";
  import { inPlay, loadGame, loadOptions, statsOf } from "./records";
  import { newGame } from "./session.svelte";
  import { timeText } from "./text";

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

  const big = (main: boolean) =>
    `flex w-full items-center gap-4 rounded-2xl px-6 py-4 shadow-lg transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 ${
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

<GameHome game="solitario">
  {#snippet play()}
    <div class="space-y-3">
      <a href="/solitario/play" class={big(true)}>
        {#if going && saved}
          {@render label(
            "play",
            t("solitario.continue"),
            t("solitario.status", { time: timeText(saved.ms), n: saved.moves.length }),
            true,
          )}
        {:else}
          {@render label(
            "play",
            t("solitario.play"),
            t("solitario.way", { draw: t(`solitario.draw.${options.draw}`), deck: options.deck }),
            true,
          )}
        {/if}
      </a>
      <button type="button" class={big(false)} onclick={() => openSheet("solitario")}>
        {@render label("cards", t("solitario.new"), t("solitario.newHint"), false)}
      </button>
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
