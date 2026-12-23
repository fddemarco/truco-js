<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import Icon from "$lib/components/Icon.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import type { Insets } from "$lib/stage/stage";
  import StageCanvas from "$lib/stage/StageCanvas.svelte";
  import { hasWebGL } from "$lib/stage/webgl";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import FlatCups from "./FlatCups.svelte";
  import { MISSES, type Options } from "./game";
  import NewGame from "./NewGame.svelte";
  import { BOLITA_GUIDE } from "./guide";
  import { SURPRISE_ICONS } from "./party";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { BolitaSession } from "./session.svelte";
  import SpeedCurve from "./SpeedCurve.svelte";

  // The cup game's table: the 3D stage fills the window (the flat table where there is no
  // WebGL), the counts on top and three buttons at the bottom that never move (at the side on
  // a phone lying down). A cup is chosen with a tap or its number.
  let { session = new BolitaSession() }: { session?: BolitaSession } = $props();

  let flat = $state(!hasWebGL());
  let bar = $state<HTMLElement>();
  let barHeight = $state(0);
  let dock = $state<HTMLElement>();

  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);
  const sheet = $derived(page.state.sheet);
  const latest = $derived(session.happened.at(-1));
  const busy = $derived(session.phase === "busy");
  const picking = $derived(session.phase === "pick");
  const going = $derived(session.game.found + session.game.missed > 0 && session.phase !== "over");

  async function open(canvas: HTMLCanvasElement, insets: () => Insets) {
    const { openCups } = await import("./scene");
    return openCups(canvas, {
      insets,
      mutter: session.mutter,
      choose: (place) => void session.choose(place),
    });
  }
  /** The controls are along the bottom, or on the right of a phone lying down. */
  const edges = () => {
    const side = dock !== undefined && dock.offsetLeft > window.innerWidth / 2;
    return {
      top: side ? undefined : bar,
      bottom: side ? undefined : dock,
      right: side ? dock : undefined,
    };
  };

  onMount(() => {
    // A shuffle can't be paused: one that starts over says so by itself (B6.2).
    const keys = (e: KeyboardEvent) => {
      if (sheet || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("dialog, [role=dialog], input"))
        return;
      const key = e.key.toLowerCase();
      if (/^[1-9]$/.test(key)) void session.choose(Number(key) - 1);
      else if (key === "r") void session.replay();
      else if (key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        void session.shuffle();
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });

  function start(options: Options) {
    closeSheets();
    session.start(options);
  }

  const line = $derived(t(...(session.says as [never, never])));
  const stat = "rounded-full bg-black/45 px-2.5 py-1 font-bold tabular-nums whitespace-nowrap";
</script>

{#snippet tool(icon: IconName, label: string, onclick: () => void, disabled: boolean, key = "")}
  <button type="button" class="tool" {onclick} {disabled} title={key ? `${label} (${key})` : label}>
    <Icon name={icon} class="h-6 w-6" />
    <span>{label}</span>
  </button>
{/snippet}

<div class="scene fixed inset-0 z-30 text-amber-50 select-none">
  <div class="board" class:flat>
    {#if flat}
      <FlatCups
        onready={(show) => session.attach(show)}
        onTap={(place) => void session.choose(place)}
      />
    {:else}
      <StageCanvas
        label={t("bolita.table")}
        {open}
        {edges}
        onready={(show) => session.attach(show)}
        onfail={() => (flat = true)}
      />
    {/if}
  </div>
  <div class="vignette"></div>

  <header class="bar" bind:this={bar} bind:offsetHeight={barHeight}>
    <TableMenu home="/bolita" guide={BOLITA_GUIDE} {rules} />
    <div class="stats" data-testid="bolita-stats">
      <span class={stat}>{t("bolita.count", { n: session.game.found })}</span>
      <span class={stat}>{t("bolita.bestShort", { n: session.best })}</span>
      <span
        class={stat}
        role="img"
        aria-label={t("bolita.missesLeft", { n: MISSES - session.game.missed })}
      >
        {#each { length: MISSES } as _, i (i)}<span
            class="life"
            class:lost={i < session.game.missed}
          ></span>{/each}
      </span>
      {#if session.game.options.party}
        <span class={stat} title={t("play.party")}
          ><Icon name="devil" class="h-4 w-4 text-[#ff7a59]" /><span class="sr-only"
            >{t("play.party")}</span
          ></span
        >
      {/if}
      <span class="{stat} speed" title={t("bolita.rate", { n: session.rate.toFixed(1) })}>
        <span class="curve"
          ><SpeedCurve speed={session.game.options.speed} found={session.game.found} /></span
        >
        {t("bolita.rateShort", { n: session.rate.toFixed(1) })}
      </span>
    </div>
    <ScreenButton class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45" />
  </header>

  <!-- Modo Fiesta: what this round has thrown in so far, the last one in words. -->
  {#if latest}
    <div
      class="surprise"
      style="--bar: {barHeight}px"
      role="status"
      aria-label={t("bolita.happened")}
      data-testid="surprises"
    >
      {#each session.happened as id (id)}
        <span class="badge" class:latest={id === latest} title={t(`bolita.party.${id}`)}>
          <Icon name={SURPRISE_ICONS[id]} class="h-5 w-5" />
        </span>
      {/each}
      {#key latest}
        <span class="said">
          <b>{t(`bolita.party.${latest}`)}</b>
          <small>{t(`bolita.party.${latest}Hint`)}</small>
        </span>
      {/key}
    </div>
  {/if}

  <!-- The cups by number, for a keyboard or a screen reader: the drawn ones are not elements. -->
  <div class="picks" role="group" aria-label={t("bolita.where")} inert={!picking}>
    {#each { length: session.choices } as _, i (i)}
      <button
        type="button"
        class="btn"
        aria-pressed={session.picks.includes(i)}
        onclick={() => void session.choose(i)}>{t("bolita.cup", { n: i + 1 })}</button
      >
    {/each}
  </div>

  {#if session.phase === "over"}
    <div
      class="theme-table table-panel result"
      role="dialog"
      tabindex="-1"
      aria-label={t("bolita.over")}
      data-testid="bolita-result"
    >
      <h2 class="text-2xl font-black text-amber-200">{t("bolita.over")}</h2>
      <p class="text-4xl font-black tabular-nums">{session.game.found}</p>
      <p class="text-sm text-amber-100/85">
        {t(session.game.found === 1 ? "bolita.totalOne" : "bolita.total", {
          n: session.game.found,
        })}{" "}
        {session.isBest ? t("bolita.newBest") : t("bolita.best", { n: session.best })}
      </p>
      <div class="flex flex-col gap-2 pt-1">
        <button
          type="button"
          class="btn btn-primary min-h-11 justify-center"
          onclick={() => session.start()}>{t("bolita.playAgain")}</button
        >
        <button
          type="button"
          class="btn min-h-11 justify-center"
          onclick={() => void session.replay()}>{t("bolita.replayLast")}</button
        >
        <a href="/bolita" class="btn min-h-11 justify-center">{t("game.leave")}</a>
      </div>
    </div>
  {/if}

  <footer class="dock" bind:this={dock}>
    <p class="line" role="status">{line}</p>
    <div class="tools">
      {@render tool(
        "eye",
        t("bolita.replay"),
        () => void session.replay(),
        !session.canReplay,
        "R",
      )}
      <button
        type="button"
        class="tool main"
        disabled={session.phase !== "ready"}
        title="{t('bolita.shuffle')} (␣)"
        onclick={() => void session.shuffle()}
        ><Icon name="shuffle" class="h-6 w-6" /><span>{t("bolita.shuffle")}</span></button
      >
      {@render tool("sliders", t("bolita.options"), () => openSheet("bolita"), busy)}
    </div>
  </footer>
</div>

{#if sheet === "bolita"}
  <NewGame
    options={session.game.options}
    records={session.records}
    loses={going}
    onStart={start}
    onClose={closeSheets}
  />
{/if}

<style>
  .scene {
    overflow: clip;
    background: #080403;
  }
  .board,
  .vignette {
    position: absolute;
    inset: 0;
  }
  .board.flat {
    background:
      linear-gradient(rgb(18 9 3 / 0.5), rgb(18 9 3 / 0.5)),
      url("/ui/wood-grain.webp") center / 34rem,
      #2a1d14;
  }
  .vignette {
    pointer-events: none;
    background: radial-gradient(ellipse 75% 75% at 50% 48%, transparent 55%, rgb(5 2 1 / 0.7) 100%);
  }
  .bar {
    position: absolute;
    top: max(0.5rem, env(safe-area-inset-top));
    right: max(0.5rem, env(safe-area-inset-right));
    left: max(0.5rem, env(safe-area-inset-left));
    z-index: 10;
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    pointer-events: none;
  }
  .bar > :global(*) {
    pointer-events: auto;
  }
  .stats {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.3rem;
    font-size: 0.75rem;
    pointer-events: none !important;
  }
  .stats > :global(*) {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    min-height: 1.75rem;
  }
  .life {
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 50%;
    background: #ff8a1f;
  }
  .life.lost {
    background: none;
    box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / 0.35);
  }
  .curve {
    width: 2.8rem;
  }
  .dock {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 10;
    display: grid;
    justify-items: center;
    gap: 0.4rem;
    width: min(100%, 30rem);
    margin-inline: auto;
    padding: 0 0.5rem max(0.6rem, env(safe-area-inset-bottom));
    pointer-events: none;
  }
  .line {
    min-height: 1.4rem;
    padding: 0.3rem 1rem;
    border-radius: 999px;
    background: rgb(16 8 4 / 0.8);
    text-align: center;
    font-size: 0.95rem;
    font-weight: 600;
  }
  .tools {
    display: grid;
    grid-template-columns: 1fr 1.5fr 1fr;
    gap: 0.4rem;
    width: 100%;
    pointer-events: auto;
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
    font-size: 0.75rem;
    font-weight: 700;
  }
  .tool:hover:not(:disabled) {
    background: rgb(84 50 24 / 0.95);
  }
  .tool.main {
    border-color: #b57a12;
    background: #fbbf24;
    color: #2b1602;
    font-size: 0.9rem;
  }
  .tool.main:hover:not(:disabled) {
    background: #fcd34d;
  }
  .tool:focus-visible {
    outline: 2px solid #fde68a;
    outline-offset: 2px;
  }
  .tool:disabled {
    filter: grayscale(1);
    opacity: 0.5;
  }
  .surprise {
    position: absolute;
    top: calc(max(0.5rem, env(safe-area-inset-top)) + var(--bar) + 0.5rem);
    left: 50%;
    z-index: 9;
    display: flex;
    align-items: center;
    gap: 0.35rem;
    width: max-content;
    max-width: 94%;
    padding: 0.35rem 0.9rem 0.35rem 0.4rem;
    border: 1px solid rgb(253 230 138 / 0.35);
    border-radius: 999px;
    background: rgb(28 14 6 / 0.88);
    transform: translateX(-50%);
    pointer-events: none;
  }
  .badge {
    display: grid;
    width: 2rem;
    height: 2rem;
    flex: none;
    place-items: center;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.1);
  }
  .badge.latest {
    background: #ff7a59;
    color: #2b0d04;
  }
  .said {
    display: grid;
    margin-left: 0.2rem;
    line-height: 1.15;
    animation: said 0.25s ease-out;
  }
  .said small {
    color: rgb(254 243 199 / 0.85);
    font-size: 0.8rem;
  }
  @keyframes said {
    from {
      opacity: 0;
      transform: scale(0.9);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .said {
      animation: none;
    }
  }
  /* Out of sight until the keyboard gets there. */
  .picks {
    position: absolute;
    top: 4rem;
    left: 50%;
    z-index: 11;
    display: flex;
    gap: 0.4rem;
    transform: translateX(-50%);
    opacity: 0;
    pointer-events: none;
  }
  .picks:focus-within {
    opacity: 1;
  }
  .result {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 50;
    display: grid;
    gap: 0.5rem;
    width: min(20rem, 92%);
    max-height: 96%;
    overflow-y: auto;
    padding: 1.25rem;
    border-radius: 1.25rem;
    text-align: center;
    transform: translate(-50%, -50%);
  }
  @media (min-width: 640px) and (min-height: 501px) {
    .stats {
      font-size: 1rem;
    }
    .curve {
      width: 4rem;
    }
    .line {
      font-size: 1.1rem;
    }
    .tool {
      font-size: 0.85rem;
    }
    .dock {
      padding-bottom: 1.2rem;
    }
  }
  /* A phone lying down: everything at the right, so the cups get the whole height. */
  @media (max-height: 500px) and (orientation: landscape) {
    .dock {
      top: 0;
      left: auto;
      align-content: end;
      width: 8.5rem;
      margin: 0;
      padding-right: max(0.5rem, env(safe-area-inset-right));
    }
    .bar {
      right: 9rem;
    }
    .surprise {
      left: calc(50% - 4.5rem);
      max-width: calc(100% - 10rem);
    }
    .line {
      border-radius: 0.9rem;
      padding-inline: 0.5rem;
      font-size: 0.8rem;
    }
    .tools {
      grid-template-columns: 1fr;
    }
    .tool {
      min-height: 2.9rem;
    }
  }
</style>
