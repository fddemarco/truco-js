<script lang="ts">
  import { untrack } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import type { Insets } from "$lib/stage/stage";
  import StageCanvas from "$lib/stage/StageCanvas.svelte";
  import { hasWebGL } from "$lib/stage/webgl";
  import Key from "$lib/table/Key.svelte";
  import { tableKeys } from "$lib/table/keys.svelte";
  import Summary from "$lib/table/Summary.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import Boxes from "./Boxes.svelte";
  import FlatDice from "./FlatDice.svelte";
  import ScoreSheet from "./ScoreSheet.svelte";
  import { GENERALA_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { paceAt } from "./session.svelte";
  import type { DiceShow } from "./show";
  import { summaryOf } from "./summary";
  import { boxName, eventText } from "./text";
  import { DICE, type Box, type GeneralaEvent, type GeneralaView } from "./types";

  // Generala's table, inside the table kit's shell: the dice on the 3D bar table (or flat,
  // where there is no WebGL), and the sheet: beside the dice on a wide screen, and on an
  // upright phone this player's boxes under them, with everyone's a tap away. A box is chosen
  // first and written with the button, since writing can't be undone.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    onRoll,
    onWrite,
    flat: wantsFlat = !hasWebGL(),
  }: {
    view: GeneralaView;
    /** The events of the move on screen (the beat), else none. */
    events: GeneralaEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onRoll: (keep: number[]) => Promise<void>;
    onWrite: (box: Box) => Promise<void>;
    flat?: boolean;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);

  // svelte-ignore state_referenced_locally
  let flat = $state(wantsFlat);
  let show = $state.raw<DiceShow | null>(null);
  let bar = $state<HTMLElement>();
  let dock = $state<HTMLElement>();
  let side = $state<HTMLElement>();
  let sheetOpen = $state(false);

  const me = $derived(view.me ?? null);
  const turn = $derived(busy && beatSeat !== null ? beatSeat : (view.to_act ?? null));
  const running = $derived(!view.finished && !view.ended);
  let sending = $state(false); // a move is on its way: nothing else until it is answered
  let rolling = $state(false); // dice in the air: their numbers aren't told yet
  const myTurn = $derived(
    running && !busy && !sending && !rolling && me !== null && view.to_act === me,
  );
  const rolls = $derived(view.rolls ?? 0);
  const left = $derived(view.rolls_left ?? 0);
  const dice = $derived(view.dice ?? []);

  // --- the choice: dice to keep, or a box ---------------------------------------------------

  let kept = $state.raw<readonly number[]>([]);
  let chosen = $state<Box | null>(null);
  let hinted = $state(false);
  const moment = $derived(`${view.turn}.${rolls}.${me}`);
  $effect(() => {
    void moment;
    untrack(() => {
      kept = view.kept ?? [];
      chosen = null;
      hinted = false;
    });
  });

  const canKeep = $derived(myTurn && rolls > 0 && left > 0);
  const canRoll = $derived(myTurn && left > 0 && kept.length < DICE.length);
  const canWrite = $derived(myTurn && rolls > 0);
  const worth = $derived(rolling || sending ? {} : (view.worth ?? {}));

  function pick(die: number) {
    if (!canKeep) return;
    kept = kept.includes(die) ? kept.filter((i) => i !== die) : [...kept, die];
  }
  function choose(box: Box) {
    if (canWrite) chosen = chosen === box ? null : box;
  }
  async function send(move: Promise<void>) {
    sending = true;
    try {
      await move;
    } finally {
      sending = false;
    }
  }
  function roll() {
    if (!canRoll) return;
    const keep = rolls ? [...kept].sort() : [];
    show?.shake(keep);
    chosen = null;
    void send(onRoll(keep));
  }
  function write() {
    if (!canWrite || !chosen) return;
    sheetOpen = false;
    void send(onWrite(chosen));
  }
  function hint() {
    if (!canWrite || !view.hint) return;
    hinted = true;
    if (view.hint.box) chosen = view.hint.box;
    else kept = view.hint.keep ?? [];
  }

  // --- the dice -----------------------------------------------------------------------------

  const thrown = $derived(busy && !thinking ? events.find((e) => e.kind === "roll") : undefined);
  $effect(() => {
    if (!show || !thrown) return;
    const [stage, e] = [show, thrown];
    untrack(async () => {
      rolling = true;
      await stage.roll({ dice: e.dice ?? [], kept: e.kept ?? [], seed: e.seed ?? 0 });
      if (thrown && thrown !== e) return; // another throw is already in the air
      rolling = false;
      if (new Set(e.dice).size === 1) stage.cheer();
    });
  });
  $effect(() => {
    if (show && !busy && !sending) show.set(dice, kept);
  });

  async function open(canvas: HTMLCanvasElement, insets: () => Insets) {
    const { openDice } = await import("./scene");
    return openDice(canvas, {
      insets,
      mutter,
      pick,
      throwIt: () => rolls === 0 && roll(),
      pace: () => paceAt(view),
    });
  }
  const edges = () => ({
    top: side?.offsetWidth ? undefined : bar,
    right: side?.offsetWidth ? side : undefined,
    bottom: dock,
  });

  // What a tapped thing of the bar says, over the game's own line for a moment.
  let muttered = $state<MessageKey | null>(null);
  let quiet: ReturnType<typeof setTimeout> | undefined;
  function mutter(text: MessageKey) {
    clearTimeout(quiet);
    muttered = text;
    quiet = setTimeout(() => (muttered = null), 2200);
  }

  // --- words --------------------------------------------------------------------------------

  const news = $derived.by(() => {
    if (thinking || rolling) return null;
    return events.map((e) => eventText(e, view)).findLast((x) => x !== null) ?? null;
  });
  const line = $derived.by(() => {
    if (muttered) return t(muttered);
    if (rolling && turn !== null)
      return turn === me ? t("generala.rolling") : t("generala.rolls", { name: nameOf(turn) });
    if (busy && news) return news;
    if (chosen && canWrite)
      return t((worth[chosen] ?? 0) ? "generala.willWrite" : "generala.willCross", {
        box: boxName(chosen),
        n: worth[chosen] ?? 0,
      });
    if (hinted && myTurn)
      return kept.length
        ? t("generala.hint.keep", { dice: [...kept].map((i) => dice[i]).join(" ") })
        : t("generala.hint.all");
    if (myTurn)
      return t(!rolls ? "generala.yourTurn" : left ? "generala.keepOrWrite" : "generala.write");
    if (turn !== null && running) return t("generala.turnOf", { name: nameOf(turn) });
    return "";
  });
  const nameOf = (seat: number) => view.seats[seat]?.name ?? "";

  const last = $derived(view.events?.findLast((e) => e.kind === "write"));
  const fresh = $derived(
    last && last === view.events?.at(-1) && last.box ? { seat: last.seat!, box: last.box } : null,
  );
  /** Whose boxes an upright phone shows: this player's, or for who only watches, the turn's. */
  const own = $derived(view.seats[me ?? turn ?? 0]);

  /** The next open box, or the one before. */
  function step(by: number) {
    const open = view.boxes.filter((box) => worth[box] !== undefined);
    if (!canWrite || !open.length) return;
    const at = chosen ? open.indexOf(chosen) + by : by > 0 ? 0 : -1;
    chosen = open.at(at % open.length)!;
  }
  const keydown = tableKeys(() =>
    running
      ? {
          ...Object.fromEntries(DICE.map((i) => [String(i + 1), () => pick(i)])),
          " ": roll,
          enter: write,
          arrowright: () => step(1),
          arrowdown: () => step(1),
          arrowleft: () => step(-1),
          arrowup: () => step(-1),
          escape: () => ([chosen, sheetOpen] = [null, false]),
        }
      : {},
  );
</script>

<svelte:window onkeydown={keydown} />

<div class="table-panel stage fixed inset-0 z-30 text-amber-50 select-none">
  <MascotFloor game="generala" gameId={view.id} over={view.finished} ceiling={dock} />
  <div class="board" class:flat>
    {#if flat}
      <FlatDice onready={(made) => (show = made)} {pick} pace={() => paceAt(view)} />
    {:else}
      <StageCanvas
        label={t("generala.table")}
        {open}
        {edges}
        onready={(made) => (show = made)}
        onfail={() => ((show = null), (flat = true))}
      />
      <div class="vignette" aria-hidden="true"></div>
      {#if canKeep}
        <!-- The 3D dice for the keyboard and screen readers. -->
        <div class="picks">
          {#each dice as n, i (i)}
            <button
              type="button"
              class="btn"
              aria-pressed={kept.includes(i)}
              aria-label={t("generala.die", { i: i + 1, n })}
              onclick={() => pick(i)}>{n}</button
            >
          {/each}
        </div>
      {/if}
    {/if}
  </div>

  <header class="bar" bind:this={bar}>
    <TableMenu home="/generala" guide={GENERALA_GUIDE} {rules} />
    <ScreenButton class="table-corner" />
    <button
      type="button"
      class="scores"
      class:crowd={view.seats.length > 3}
      aria-label={t("generala.openSheet")}
      onclick={() => (sheetOpen = true)}
      data-testid="scores"
    >
      {#each view.seats as s (s.seat)}
        <span class="score" class:on={running && turn === s.seat} class:me={s.seat === me}>
          <Avatar
            character={s.character}
            label={s.name}
            class="{view.seats.length > 3 ? 'w-6' : 'w-7'} shrink-0"
          />
          <b>{s.total}</b>
        </span>
      {/each}
      {#if view.seats.length <= 3}<Icon
          name="chevronRight"
          class="h-4 w-4 shrink-0 opacity-70"
        />{/if}
    </button>
  </header>

  <aside class="side" bind:this={side}>
    <ScoreSheet
      view={{ ...view, worth }}
      turn={running ? turn : null}
      {chosen}
      {fresh}
      onChoose={canWrite ? choose : undefined}
    />
  </aside>

  <footer class="dock" bind:this={dock}>
    <p class="line" role="status" data-testid="line">{line}</p>
    <div class="mine">
      <Boxes
        boxes={view.boxes}
        sheet={own.sheet}
        worth={turn === own.seat ? worth : {}}
        {chosen}
        onChoose={canWrite ? choose : undefined}
      />
    </div>
    {#if me !== null && running}
      <div class="tools" data-testid="actions">
        {#if view.assisted}
          <button
            type="button"
            class="tool hint"
            aria-label={t("table.hint")}
            title={t("table.hint")}
            disabled={!canWrite}
            onclick={hint}>💡</button
          >
        {/if}
        <button
          type="button"
          class="tool"
          class:main={!chosen && left > 0}
          disabled={!canRoll}
          onclick={roll}
        >
          {t("generala.roll")}
          {#if rolls > 0 && left > 0}<small>{t("generala.left", { n: left })}</small>{/if}
          {#if canRoll}<Key k="␣" />{/if}
        </button>
        <button
          type="button"
          class="tool"
          class:main={!!chosen}
          class:cross={!!chosen && !worth[chosen]}
          disabled={!canWrite || !chosen}
          onclick={write}
        >
          {chosen && !worth[chosen] ? t("generala.crossOut") : t("generala.writeIt")}
          {#if chosen}<small>{boxName(chosen)} · {worth[chosen] ?? 0}</small>{/if}
          {#if canWrite && chosen}<Key k="↵" />{/if}
        </button>
      </div>
    {/if}
  </footer>
</div>

{#if sheetOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <div
    class="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-2 sm:items-center"
    role="dialog"
    aria-modal="true"
    aria-label={t("generala.sheet")}
    tabindex="-1"
    onclick={(e) => e.target === e.currentTarget && (sheetOpen = false)}
  >
    <div class="theme-table table-glass max-h-full w-full max-w-xl overflow-y-auto rounded-2xl p-3">
      <div class="mb-2 flex items-center justify-between">
        <h2 class="font-bold text-amber-100">{t("generala.sheet")}</h2>
        <button
          type="button"
          class="rounded-full p-1.5 text-amber-100/70 hover:text-amber-50"
          aria-label={t("help.close")}
          onclick={() => (sheetOpen = false)}><Icon name="close" class="h-5 w-5" /></button
        >
      </div>
      <ScoreSheet view={{ ...view, worth }} turn={running ? turn : null} {fresh} />
    </div>
  </div>
{/if}

{#if view.finished && !view.ended && !busy && !rolling}
  <div class="theme-table fixed inset-0 z-40">
    <Summary
      {view}
      end={summaryOf(view)}
      cards={false}
      more={{ label: t("generala.sheet"), body: everySheet }}
    />
  </div>
{/if}
{#snippet everySheet()}<ScoreSheet {view} turn={null} />{/snippet}

<style>
  .stage {
    overflow: clip;
    background: #080403;
  }
  .board,
  .vignette {
    position: absolute;
    inset: 0;
  }
  .board.flat {
    display: grid;
    place-items: center;
    padding: 4rem 0 14rem;
    background: var(--table-floor);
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
    gap: 0.4rem;
    pointer-events: none;
  }
  .bar > :global(*) {
    pointer-events: auto;
  }
  .scores {
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    padding: 0.2rem 0.4rem;
    border-radius: 0.9rem;
    background: var(--table-plate);
  }
  /* More than three: two rows, so that nobody's points are cut. */
  .scores.crowd {
    flex-wrap: wrap;
  }
  .crowd .score {
    flex-basis: 30%;
  }
  .score {
    display: flex;
    flex: 0 1 5rem;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    min-width: 0;
    padding: 0.15rem;
    border-radius: 0.6rem;
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
  }
  .score.me b {
    color: #fcd34d;
  }
  .score.on {
    box-shadow: 0 0 0 2px #fcd34d;
  }
  .side {
    display: none;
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
    width: min(100%, 32rem);
    margin-inline: auto;
    padding: 0 0.5rem max(0.6rem, env(safe-area-inset-bottom));
    pointer-events: none;
  }
  .dock > :not(.line) {
    pointer-events: auto;
  }
  .line {
    min-height: 1.4rem;
    padding: 0.3rem 1rem;
    border-radius: 999px;
    background: var(--table-plate);
    text-align: center;
    font-size: 0.95rem;
    font-weight: 600;
  }
  .line:empty {
    visibility: hidden;
  }
  .mine {
    width: 100%;
  }
  .tools {
    display: flex;
    gap: 0.4rem;
    width: 100%;
  }
  .tool {
    position: relative;
    display: flex;
    min-height: 3.1rem;
    min-width: 0;
    flex: 1 1 0;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 1px solid color-mix(in srgb, var(--table-line) 22%, transparent);
    border-radius: 0.9rem;
    background: var(--table-tool);
    font-size: 1rem;
    font-weight: 800;
    line-height: 1.15;
  }
  .tool small {
    font-size: 0.72rem;
    font-weight: 600;
    opacity: 0.85;
  }
  .tool.hint {
    flex: none;
    width: 3.1rem;
  }
  .tool:hover:not(:disabled) {
    background: var(--table-tool-lit);
  }
  .tool.main:not(:disabled) {
    border-color: #b57a12;
    background: #fbbf24;
    color: #2b1602;
  }
  .tool.main.cross:not(:disabled) {
    border-color: #be123c;
    background: #fda4af;
  }
  .tool:focus-visible {
    outline: 2px solid #fde68a;
    outline-offset: 2px;
  }
  .tool:disabled {
    filter: grayscale(1);
    opacity: 0.5;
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
  /* Wide: the whole sheet stands beside the dice, so no boxes under them. */
  @media (orientation: landscape) and (min-width: 700px) {
    .stage {
      --side: clamp(17rem, 30vw, 27rem);
    }
    .side {
      position: absolute;
      top: max(0.5rem, env(safe-area-inset-top));
      right: max(0.5rem, env(safe-area-inset-right));
      bottom: max(0.5rem, env(safe-area-inset-bottom));
      z-index: 10;
      display: grid;
      align-content: center;
      width: var(--side);
      overflow-y: auto;
      padding: 0.5rem;
      border-radius: 1.1rem;
      background: rgb(20 10 5 / 0.86);
    }
    .scores,
    .mine {
      display: none;
    }
    .dock {
      right: calc(var(--side) + 1rem);
    }
    .board.flat {
      padding: 1rem calc(var(--side) + 1rem) 7rem 1rem;
    }
  }
  @media (orientation: landscape) and (min-width: 700px) and (min-height: 700px) {
    .side {
      --row: 2.6rem;
      padding: 0.9rem;
    }
    .line {
      font-size: 1.15rem;
    }
    .dock {
      padding-bottom: 1.2rem;
    }
  }
  /* A phone lying down: twelve rows have to fit. */
  @media (orientation: landscape) and (min-width: 700px) and (max-height: 500px) {
    .side {
      --row: 1.45rem;
      padding: 0.25rem 0.5rem;
    }
    .tool {
      min-height: 2.7rem;
    }
  }
</style>
