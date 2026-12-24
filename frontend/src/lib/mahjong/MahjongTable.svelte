<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import Icon from "$lib/components/Icon.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import Sheet from "$lib/setup/Sheet.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import Board from "./Board.svelte";
  import { clock, unaided } from "./game";
  import LayoutPicker from "./LayoutPicker.svelte";
  import { layoutOf, type LayoutId } from "./layouts";
  import { MAHJONG_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { MahjongSession } from "./session.svelte";
  import { preloadFaces } from "./tiles";

  // The mahjong table, one screen: the time and what is left on top, the tiles on the felt in
  // the middle, as big as they fit, and the buttons at the bottom (at the side when the screen
  // is short). Each button keeps its place and greys out when it can't be used.
  let { session = new MahjongSession() }: { session?: MahjongSession } = $props();

  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);
  const layout = $derived(layoutOf(session.game.layout));
  const sheet = $derived(page.state.sheet);

  // The clock stops while the page is out of sight, and what was played is kept.
  onMount(() => {
    preloadFaces(i18n.locale);
    const timer = setInterval(() => session.tick(), 1000);
    const seen = () => (document.hidden ? session.pause() : undefined);
    const gone = () => session.pause();
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("pagehide", gone);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("pagehide", gone);
      session.pause();
    };
  });

  function onkeydown(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || sheet || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === "z") {
      e.preventDefault();
      session.undo();
    } else if (key === "h" && !e.ctrlKey && !e.metaKey) session.showHint();
  }

  const line = $derived.by(() => {
    if (session.won || session.stuck) return "";
    return (
      session.message ??
      (session.selected !== null ? t("mahjong.pickMatch") : t("mahjong.pickTile"))
    );
  });

  function pick(id: LayoutId) {
    closeSheets();
    session.deal(id);
  }

  const stat = "rounded-full bg-black/35 px-2.5 py-1 font-bold tabular-nums whitespace-nowrap";
</script>

<svelte:window {onkeydown} />

{#snippet tool(
  icon: IconName,
  label: string,
  onclick: () => void,
  disabled = false,
  pressed: boolean | undefined = undefined,
  key = "",
)}
  <button
    type="button"
    class="tool {pressed ? 'on' : ''}"
    {onclick}
    {disabled}
    aria-pressed={pressed}
    title={key ? `${label} (${key})` : label}
  >
    <Icon name={icon} class="h-6 w-6" />
    <span>{label}</span>
  </button>
{/snippet}

<div class="table fixed inset-0 z-30 text-amber-50 select-none">
  <MascotFloor game="mahjong" gameId={String(session.game.seed)} over={session.won} />
  <header class="bar">
    <TableMenu home="/mahjong" guide={MAHJONG_GUIDE} {rules} />
    <div class="stats" data-testid="mahjong-stats">
      <span class={stat}>{clock(session.ms)}</span>
      <span class={stat}>{t("mahjong.tiles", { n: session.board.left })}</span>
      <span class={stat} title={t("mahjong.pairsHint")}
        >{t(session.pairs === 1 ? "mahjong.onePair" : "mahjong.pairs", { n: session.pairs })}</span
      >
    </div>
    <ScreenButton class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45" />
  </header>

  <div class="room">
    <div data-solid class="felt">
      <Board
        places={layout.places}
        faces={session.board.faces}
        present={session.board.present}
        shape={session.board.shape}
        selected={session.selected}
        hint={session.hint}
        leaving={session.leaving}
        refused={session.refused}
        assisted={session.options.assisted}
        onTap={(tile) => session.tap(tile)}
      />
    </div>
    {#if session.won || (session.stuck && !session.leaving.length)}
      <div
        class="theme-table table-panel result"
        role="dialog"
        tabindex="-1"
        aria-label={t(session.won ? "mahjong.won" : "mahjong.stuck")}
        data-testid="mahjong-result"
      >
        {#if session.won}
          <h2 class="text-2xl font-black text-amber-200">{t("mahjong.won")}</h2>
          <p class="text-4xl font-black tabular-nums">{clock(session.ms)}</p>
          <p class="text-sm text-amber-100/85">
            {#if session.isBest}
              {t("mahjong.newBest", { layout: t(layout.name) })}
            {:else if !unaided(session.game)}
              {t("mahjong.aided")}
            {:else if session.record.best !== null}
              {t("mahjong.best", { time: clock(session.record.best) })}
            {/if}
          </p>
          <div class="flex flex-col gap-2 pt-1">
            <button
              type="button"
              class="btn btn-primary min-h-11 justify-center"
              onclick={() => session.deal()}>{t("mahjong.playAgain")}</button
            >
            <button
              type="button"
              class="btn min-h-11 justify-center"
              onclick={() => openSheet("layouts")}>{t("mahjong.otherLayout")}</button
            >
            <a href="/mahjong" class="btn min-h-11 justify-center">{t("game.leave")}</a>
          </div>
        {:else}
          <h2 class="text-2xl font-black text-amber-200">{t("mahjong.stuck")}</h2>
          <p class="text-sm text-amber-100/85">{t("mahjong.stuckHint")}</p>
          <div class="flex flex-col gap-2 pt-1">
            <button
              type="button"
              class="btn btn-primary min-h-11 justify-center"
              onclick={() => session.shuffle()}>{t("mahjong.shuffleLeft")}</button
            >
            <button
              type="button"
              class="btn min-h-11 justify-center"
              disabled={!session.canUndo}
              onclick={() => session.undo()}>{t("mahjong.undoLast")}</button
            >
            <button
              type="button"
              class="btn min-h-11 justify-center"
              onclick={() => session.restart()}>{t("mahjong.restart")}</button
            >
          </div>
          {#if session.message}<p class="text-sm text-rose-200">{session.message}</p>{/if}
        {/if}
      </div>
    {/if}
  </div>

  <footer class="dock">
    <p class="line" role="status">{line}</p>
    <div class="tools">
      {@render tool(
        "undo",
        t("mahjong.undo"),
        () => session.undo(),
        !session.canUndo,
        undefined,
        "Z",
      )}
      {@render tool(
        "bulb",
        t("mahjong.hintButton"),
        () => session.showHint(),
        session.won || session.stuck,
        undefined,
        "H",
      )}
      {@render tool("shuffle", t("mahjong.shuffle"), () => session.shuffle(), session.won)}
      {@render tool(
        "eye",
        t("mahjong.assisted"),
        () => session.setAssisted(!session.options.assisted),
        false,
        session.options.assisted,
      )}
      {@render tool("plus", t("mahjong.new"), () => openSheet("layouts"))}
    </div>
  </footer>
</div>

{#if sheet === "layouts"}
  <Sheet title={t("mahjong.newGame")} wide onClose={closeSheets}>
    {#if session.game.moves.length && !session.won}
      <button
        type="button"
        class="btn mb-3 min-h-11 w-full justify-center"
        onclick={() => {
          closeSheets();
          session.restart();
        }}><Icon name="restart" class="h-5 w-5" />{t("mahjong.restart")}</button
      >
      <p class="mb-3 text-sm text-amber-100/80">{t("mahjong.loses")}</p>
    {/if}
    <LayoutPicker records={session.records} current={session.game.layout} onPick={pick} />
  </Sheet>
{/if}

<style>
  /* The floor of every table (docs/table-design.md, Scenery), and three rows over it. */
  .table {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    overflow: clip;
    padding: max(0.5rem, env(safe-area-inset-top)) max(0.5rem, env(safe-area-inset-right))
      max(0.5rem, env(safe-area-inset-bottom)) max(0.5rem, env(safe-area-inset-left));
    gap: 0.4rem;
    background:
      radial-gradient(ellipse 75% 70% at 50% 42%, transparent 30%, rgb(6 3 1 / 0.92) 100%),
      linear-gradient(rgb(18 9 3 / 0.5), rgb(18 9 3 / 0.5)),
      url("/ui/wood-grain.webp") center / 34rem,
      #2a1d14;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    position: relative;
    z-index: 10;
  }
  .stats {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.3rem;
    font-size: 0.75rem;
  }
  .room {
    container-type: size;
    position: relative;
    isolation: isolate;
    display: grid;
    place-items: center;
    min-width: 0;
    min-height: 0;
  }
  /* A phone's felt fills the screen; a computer's wraps the tiles. */
  .felt {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
  }
  .felt::before {
    content: "";
    position: absolute;
    inset: -8rem -0.5rem -12rem;
    z-index: -1;
    background:
      radial-gradient(ellipse at 50% 40%, rgb(255 255 255 / 0.08), transparent 70%),
      radial-gradient(ellipse at 50% 40%, #236b39, #12482a 80%);
  }
  .dock {
    display: grid;
    gap: 0.3rem;
    position: relative;
    z-index: 10;
  }
  .line {
    min-height: 1.4rem;
    text-align: center;
    font-size: 0.9rem;
    font-weight: 600;
    text-shadow: 0 1px 3px rgb(0 0 0 / 0.7);
  }
  .tools {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.35rem;
    width: 100%;
    max-width: 32rem;
    margin-inline: auto;
  }
  .tool {
    display: flex;
    min-height: 3.25rem;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.1rem;
    border-radius: 0.9rem;
    border: 1px solid rgb(253 230 138 / 0.22);
    background: rgb(42 24 11 / 0.92);
    font-size: 0.72rem;
    font-weight: 700;
    transition: background 0.15s;
  }
  .tool:hover:not(:disabled) {
    background: rgb(84 50 24 / 0.95);
  }
  .tool:focus-visible {
    outline: 2px solid #fde68a;
    outline-offset: 2px;
  }
  .tool:disabled {
    filter: grayscale(1);
    opacity: 0.5;
  }
  .tool.on {
    border-color: #fbbf24;
    color: #fcd34d;
  }
  .result {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 50;
    display: grid;
    gap: 0.5rem;
    width: min(20rem, 92%);
    max-height: 100%;
    overflow-y: auto;
    padding: 1.25rem;
    border-radius: 1.25rem;
    text-align: center;
    transform: translate(-50%, -50%);
  }

  @media (min-width: 640px) and (min-height: 501px) {
    .felt {
      width: auto;
      height: auto;
      /* The board leaves this much of its room to the felt around it. */
      --pad-x: 4rem;
      --pad-y: 3rem;
      padding: 1.5rem 2rem;
      border-radius: 2.5rem;
      background:
        radial-gradient(ellipse at 50% 40%, rgb(255 255 255 / 0.08), transparent 70%),
        radial-gradient(ellipse at 50% 40%, #236b39, #12482a 80%);
      box-shadow:
        inset 0 0 24px rgb(0 0 0 / 0.5),
        0 0 0 0.6rem #3f2613,
        0 0 0 0.7rem rgb(214 170 90 / 0.4),
        0 24px 60px rgb(0 0 0 / 0.6);
    }
    .felt::before {
      content: none;
    }
    .room {
      margin: 0.8rem;
    }
    .stats,
    .line {
      font-size: 1rem;
    }
    .tool {
      font-size: 0.8rem;
    }
  }

  /* A phone on its side: the bars go to the sides, so the tiles get the whole height. */
  @media (max-height: 500px) and (orientation: landscape) {
    .table {
      grid-template-rows: minmax(0, 1fr);
      grid-template-columns: 6.5rem minmax(0, 1fr) 5.5rem;
    }
    .felt::before {
      inset: -0.5rem -8rem;
    }
    .bar,
    .stats {
      flex-direction: column;
    }
    .bar {
      z-index: 20;
    }
    .stats {
      flex: none;
      flex-wrap: nowrap;
      font-size: 0.68rem;
    }
    .dock {
      grid-template-rows: auto minmax(0, 1fr);
    }
    .line {
      font-size: 0.7rem;
      min-height: 3.2rem;
      line-height: 1.05rem;
      overflow: hidden;
    }
    .tools {
      grid-template-columns: 1fr;
      align-content: end;
      gap: 0.25rem;
    }
    .tool {
      min-height: 2.75rem;
      font-size: 0.65rem;
    }
  }
</style>
