<script lang="ts">
  import { untrack } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import { knock } from "$lib/stage/knock";
  import type { Insets } from "$lib/stage/stage";
  import StageCanvas from "$lib/stage/StageCanvas.svelte";
  import { hasWebGL } from "$lib/stage/webgl";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import EndPanel from "./EndPanel.svelte";
  import FlatBoard from "./FlatBoard.svelte";
  import { BACKGAMMON_GUIDE } from "./guide";
  import type { Side } from "./layout";
  import {
    after,
    BAR,
    endOf,
    legal,
    OFF,
    reach,
    toPlay,
    without,
    type Checkers,
    type Move,
  } from "./rules";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { pace } from "./session.svelte";
  import { MOVE_S, type BoardAsks, type BoardDie, type BoardShow, type BoardTable } from "./show";
  import { diceText, eventText } from "./text";
  import type { BackgammonEvent, BackgammonView } from "./types";

  // Backgammon's table, inside the table kit's shell: the board and the dice on the 3D bar table
  // (or flat, where there is no WebGL). A turn is chosen checker by checker, each with a tap or
  // by dragging it, and can be undone until the button sends it whole.
  let {
    view,
    near,
    events,
    busy,
    thinking,
    beatSeat,
    onRoll,
    onMove,
    onCube,
    flat: wantsFlat = !hasWebGL(),
  }: {
    view: BackgammonView;
    /** Who sits on this side of the board. It stays the same when two people share a device, as
     * a board between them does. */
    near: Side;
    /** The events of the move on screen (the beat), else none. */
    events: BackgammonEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onRoll: () => Promise<void>;
    onMove: (moves: readonly Move[]) => Promise<void>;
    onCube: (kind: "doblar" | "aceptar" | "rechazar") => Promise<void>;
    flat?: boolean;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);

  // svelte-ignore state_referenced_locally
  let flat = $state(wantsFlat);
  let show = $state.raw<BoardShow | null>(null);
  let bar = $state<HTMLElement>();
  let dock = $state<HTMLElement>();

  const me = $derived(view.me ?? null);
  const turn = $derived(busy && beatSeat !== null ? beatSeat : (view.to_act ?? null));
  const running = $derived(!view.finished && !view.ended);
  let sending = $state(false); // a move is on its way: nothing else until it is answered
  let shaking = $state(false); // our throw is on its way: the cup shakes until it is answered
  let rolling = $state(false); // dice in the air: their numbers aren't told yet
  const myTurn = $derived(
    running && !busy && !sending && !rolling && me !== null && view.to_act === me,
  );
  const phase = $derived(myTurn ? view.phase : null);

  async function send(move: Promise<void>) {
    sending = true;
    try {
      await move;
    } finally {
      sending = false;
    }
  }

  // --- the board on screen ------------------------------------------------------------------

  /** Each seat's checkers, by their own numbers. */
  type Board = readonly [Checkers, Checkers];
  const boardOf = (v: BackgammonView): Board => [v.seats[0].checkers, v.seats[1].checkers];

  // The turn being chosen. It belongs to one moment of the partida: when that passes, it is gone.
  const moment = $derived(`${view.step}.${me}`);
  let chosen = $state.raw<{ moment: string; moves: readonly Move[]; picked: number | null }>({
    moment: "",
    moves: [],
    picked: null,
  });
  const mine = $derived(chosen.moment === moment ? chosen : { moment, moves: [], picked: null });
  const made = $derived<readonly Move[]>(mine.moves);

  const position = $derived.by(() => {
    const [a, b] = boardOf(view);
    let at = me === 1 ? { mine: b, theirs: a } : { mine: a, theirs: b };
    for (const move of made) at = after(at, move);
    return at;
  });
  const settled = $derived<Board>(
    me === 1 ? [position.theirs, position.mine] : [position.mine, position.theirs],
  );

  // Somebody else's turn is shown checker by checker, from the board before it.
  const moved = $derived(
    busy && !thinking && beatSeat !== me ? events.find((e) => e.kind === "mover") : undefined,
  );
  // svelte-ignore state_referenced_locally
  let before: Board = boardOf(view);
  let replay = $state.raw<{ of: BackgammonEvent; board: Board } | null>(null);
  const board = $derived<Board>(
    !moved ? settled : replay?.of === moved ? replay.board : untrack(() => before),
  );
  $effect(() => {
    if (!moved) before = settled;
  });
  $effect(() => {
    const e = moved;
    if (!e) return;
    const seat = e.seat!;
    let now = untrack(() => before);
    const steps = [...(e.moves ?? [])];
    const next = () => {
      const step = steps.shift();
      if (!step) return;
      const sides = [[...now[0]], [...now[1]]];
      sides[seat][step.start]--;
      sides[seat][step.end]++;
      if (step.hit) {
        sides[1 - seat][BAR - step.end]--;
        sides[1 - seat][BAR]++;
      }
      now = [sides[0], sides[1]];
      replay = { of: e, board: now };
      knock({ delay: 0.8 * pace() * MOVE_S, pitch: step.hit ? 700 : 900, volume: 0.35 });
      if (steps.length) timer = setTimeout(next, 1000 * pace() * MOVE_S);
    };
    let timer = setTimeout(next, 0);
    return () => clearTimeout(timer);
  });

  // --- choosing a turn ----------------------------------------------------------------------

  const choosing = $derived(phase === "mover");
  const left = $derived(
    made.reduce<number[]>((dice, m) => without(dice, m.die), toPlay(view.dice ?? [])),
  );
  const starts = $derived(choosing ? [...new Set(legal(position, left).map((m) => m.start))] : []);
  /** The one that can move is already picked. */
  const picked = $derived(mine.picked ?? (starts.length === 1 ? starts[0] : null));
  const ends = $derived(picked === null ? null : reach(position, left, picked));
  const complete = $derived(choosing && !starts.length);
  let hintAt = $state<string | null>(null);
  const hinted = $derived(hintAt === `${moment}.${made.length}`);

  const pick = (point: number | null) => (chosen = { moment, moves: made, picked: point });
  function go(path: readonly Move[]) {
    chosen = { moment, moves: [...made, ...path], picked: null };
    knock({ delay: 0.15, pitch: 900, volume: 0.35 });
  }
  function tap(point: number) {
    if (!choosing) return;
    const path = picked !== null ? ends?.get(point) : undefined;
    if (path) return go(path);
    if (!starts.includes(point)) return pick(null);
    const ways = reach(position, left, point);
    // Nothing to choose: it goes. It can be undone.
    if (ways.size === 1) go([...ways.values()][0]);
    else pick(point === mine.picked ? null : point);
  }
  function drop(start: number, end: number | null) {
    const path = end === null ? undefined : reach(position, left, start).get(end);
    if (choosing && path) go(path);
    else show?.set(drawn); // back where it was
  }
  const undo = () => (chosen = { moment, moves: made.slice(0, -1), picked: null });
  const ready = () => complete && made.length && void send(onMove(made));

  function roll() {
    if (phase !== "tirar") return;
    shaking = true;
    show?.shake();
    void send(onRoll()).finally(() => (shaking = false));
  }
  function cube(kind: "doblar" | "aceptar" | "rechazar") {
    if (phase === (kind === "doblar" ? "tirar" : "responder")) void send(onCube(kind));
  }
  function hint() {
    if (!myTurn || !view.hint) return;
    let done = made.length;
    if (view.hint.kind === "mover") {
      const moves = view.hint.moves ?? [];
      const same = made.every((m, i) => m.start === moves[i]?.start && m.die === moves[i].die);
      // Another way was begun: the hint is for the whole roll, so it starts over.
      if (!same) done = 0;
      if (done === moves.length) return;
      chosen = { moment, moves: moves.slice(0, done), picked: moves[done].start };
    }
    hintAt = `${moment}.${done}`;
  }

  // --- what is drawn ------------------------------------------------------------------------

  const dice = $derived.by((): BoardDie[] => {
    const [a, b] = view.dice ?? [];
    if (a === undefined) return [];
    // A double is played four times, so it shows four.
    if (a === b) return [3, 2, 1, 0].map((more) => ({ n: a, spent: left.length <= more }));
    return [a, b].map((n) => ({ n, spent: !left.includes(n) }));
  });
  const drawn = $derived.by((): BoardTable => {
    const next = hinted && view.hint?.kind === "mover" ? view.hint.moves?.[made.length] : undefined;
    return {
      sides: [board[near], board[1 - near]],
      nearDark: near === 1,
      choice:
        choosing && starts.length
          ? {
              side: me === near ? 0 : 1,
              starts: next ? [next.start] : starts,
              picked,
              ends: next ? [endOf(next)] : [...(ends?.keys() ?? [])],
            }
          : null,
      dice,
      cube: view.cubo
        ? {
            value: view.cube ?? 1,
            owner:
              view.cube_for === null || view.cube_for === undefined
                ? null
                : view.cube_for === near
                  ? 0
                  : 1,
          }
        : null,
    };
  });

  const thrown = $derived(
    busy && !thinking
      ? events.find((e) => (e.kind === "tirar" || e.kind === "reparto") && e.dice?.length)
      : undefined,
  );
  let landed = $state.raw<BackgammonEvent | null>(null);
  $effect(() => {
    if (!show || !thrown) return;
    const [stage, e] = [show, thrown];
    untrack(async () => {
      if (landed === e) return;
      [rolling, shaking] = [true, false];
      await stage.roll({ dice: e.dice ?? [], seed: e.seed ?? 0 });
      landed = e;
      if (thrown && thrown !== e) return; // another throw is already in the air
      rolling = false;
    });
  });
  // The board waits for the dice: what they allow is shown once they lie still.
  $effect(() => {
    if (!show || shaking || rolling || (thrown && thrown !== landed)) return;
    const [stage, now] = [show, drawn];
    untrack(() => stage.set(now));
  });

  const asks: BoardAsks = {
    tap,
    hold: (start) => choosing && starts.includes(start) && pick(start),
    drop,
    throwIt: roll,
  };
  async function open(canvas: HTMLCanvasElement, insets: () => Insets) {
    const { openBoard } = await import("./scene");
    return openBoard(canvas, { insets, mutter, asks, pace });
  }
  /** The dock is under the board, or beside it in a low window. */
  const edges = () => {
    const aside = dock && dock.offsetWidth < innerWidth / 3 && innerWidth > innerHeight;
    return { top: bar, bottom: aside ? undefined : dock, right: aside ? dock : undefined };
  };

  // What a tapped thing of the bar says, over the game's own line for a moment.
  let muttered = $state<MessageKey | null>(null);
  let quiet: ReturnType<typeof setTimeout> | undefined;
  function mutter(text: MessageKey) {
    clearTimeout(quiet);
    muttered = text;
    quiet = setTimeout(() => (muttered = null), 2200);
  }

  // --- words --------------------------------------------------------------------------------

  const nameOf = (seat: number) => view.seats[seat]?.name ?? "";
  const news = $derived(
    thinking || rolling
      ? null
      : (events.map((e) => eventText(e, view, me)).findLast((x) => x !== null) ?? null),
  );
  const line = $derived.by(() => {
    if (muttered) return t(muttered);
    if (rolling)
      return turn === null || turn === me || thrown?.kind === "reparto"
        ? t("backgammon.rolling")
        : t("backgammon.rolls", { name: nameOf(turn) });
    if (busy && news) return news;
    if (hinted && view.hint) return t(`backgammon.hint.${view.hint.kind}`);
    if (phase === "tirar")
      return t(view.can_double ? "backgammon.yourTurnCube" : "backgammon.yourTurn");
    if (phase === "responder")
      return t("backgammon.offered", { name: nameOf(1 - me!), n: 2 * (view.cube ?? 1) });
    if (choosing) {
      if (complete) return t(left.length ? "backgammon.noMore" : "backgammon.done");
      if (starts[0] === BAR) return t("backgammon.fromBar");
      if (picked !== null) return t("backgammon.where");
      const off = legal(position, left).some((m) => endOf(m) === OFF);
      return t(off ? "backgammon.bearOff" : "backgammon.choose", { dice: diceText(left) });
    }
    if (turn !== null && running && turn !== me)
      return t("backgammon.turnOf", { name: nameOf(turn) });
    return "";
  });
  const endName = (end: number) =>
    end === OFF ? t("backgammon.takeOff") : t("backgammon.goTo", { n: end });

  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || !running) return;
    const on = e.target instanceof HTMLElement ? e.target : null;
    if (on?.closest("dialog, [role=dialog], input, textarea, select")) return;
    const onButton = on?.closest("button, a");
    if (e.key === " " && !onButton && phase === "tirar") roll();
    else if (e.key === "Enter" && !onButton && complete) ready();
    else if (e.key === "Backspace" && made.length) undo();
    else if (e.key === "Escape") pick(null);
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="table-panel stage fixed inset-0 z-30 text-amber-50 select-none">
  <MascotFloor game="backgammon" gameId={view.id} over={view.finished} ceiling={dock} />
  <div class="board" class:flat>
    {#if flat}
      <FlatBoard onready={(made) => (show = made)} {asks} {pace} />
    {:else}
      <StageCanvas
        label={t("backgammon.table")}
        {open}
        {edges}
        onready={(made) => (show = made)}
        onfail={() => ((show = null), (flat = true))}
      />
      <div class="vignette" aria-hidden="true"></div>
    {/if}
    {#if choosing}
      <!-- The board for the keyboard and screen readers. -->
      <div class="picks">
        {#each starts as start (start)}
          <button
            type="button"
            class="btn"
            aria-pressed={picked === start}
            onclick={() => pick(start)}
            >{start === BAR ? t("backgammon.pickBar") : t("backgammon.pick", { n: start })}</button
          >
        {/each}
        {#each ends ?? [] as [end, path] (end)}
          <button type="button" class="btn" onclick={() => go(path)}>{endName(end)}</button>
        {/each}
      </div>
    {/if}
  </div>

  <header class="bar" bind:this={bar}>
    <TableMenu home="/backgammon" guide={BACKGAMMON_GUIDE} {rules} />
    <ScreenButton class="rounded-full bg-black/40 p-1.5 text-amber-50 hover:bg-black/60" />
    <div class="scores" data-testid="scores">
      {#each [near, 1 - near] as i (i)}
        {@const s = view.seats[i]}
        <div class="score" class:on={running && turn === i}>
          <div class="relative shrink-0">
            <Avatar character={s.character} label={s.name} class="w-8" />
            <span
              class="chip"
              class:dark={i === 1}
              role="img"
              aria-label={t(i ? "backgammon.dark" : "backgammon.light")}
            ></span>
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm leading-tight font-bold" class:text-amber-300={i === me}>
              {s.name}
            </p>
            <p class="truncate text-xs opacity-75" title={t("backgammon.toGoHint")}>
              {t("backgammon.toGo", { n: s.pips ?? 0 })}{#if view.crawford}
                · {t("backgammon.crawford")}{/if}
            </p>
          </div>
          {#if view.target > 1}
            <b class="tabular-nums"
              >{view.score[i]}<small class="opacity-60">/{view.target}</small></b
            >
          {/if}
        </div>
      {/each}
    </div>
  </header>

  <footer class="dock" bind:this={dock}>
    <p class="line" role="status" data-testid="line">{line}</p>
    {#if me !== null && running}
      <div class="tools" data-testid="actions">
        {#if view.assisted}
          <button
            type="button"
            class="tool small"
            aria-label={t("table.hint")}
            title={t("table.hint")}
            disabled={!myTurn || !view.hint}
            onclick={hint}>💡</button
          >
        {/if}
        {#if phase === "responder"}
          <button type="button" class="tool" onclick={() => cube("rechazar")}>
            {t("backgammon.drop")}
            <small>{t("backgammon.dropFor", { n: view.cube ?? 1 })}</small>
          </button>
          <button type="button" class="tool main" onclick={() => cube("aceptar")}>
            {t("backgammon.take")}
            <small>{t("backgammon.takeFor", { n: 2 * (view.cube ?? 1) })}</small>
          </button>
        {:else if choosing || (sending && made.length)}
          <button
            type="button"
            class="tool"
            disabled={!choosing || !made.length}
            title="⌫"
            onclick={undo}
          >
            <Icon name="restart" class="h-5 w-5" />{t("backgammon.undo")}
          </button>
          <button
            type="button"
            class="tool main"
            disabled={!complete || !made.length}
            title="↵"
            onclick={ready}>{t("backgammon.ready")}</button
          >
        {:else}
          {#if view.cubo}
            <button
              type="button"
              class="tool"
              disabled={phase !== "tirar" || !view.can_double}
              onclick={() => cube("doblar")}
            >
              {t("backgammon.double")}
              <small>{t("backgammon.forPoints", { n: 2 * (view.cube ?? 1) })}</small>
            </button>
          {/if}
          <button
            type="button"
            class="tool main"
            disabled={phase !== "tirar"}
            title="␣"
            onclick={roll}>{t("backgammon.roll")}</button
          >
        {/if}
      </div>
    {/if}
  </footer>
</div>

{#if view.last && !view.ended && !busy && !rolling}
  <EndPanel {view} />
{/if}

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
    padding: 4.2rem 0.5rem 8rem;
    background:
      linear-gradient(rgb(18 9 3 / 0.5), rgb(18 9 3 / 0.5)),
      url("/ui/wood-grain.webp") center / 34rem,
      #2a1d14;
  }
  .vignette {
    pointer-events: none;
    background: radial-gradient(ellipse 80% 80% at 50% 48%, transparent 62%, rgb(5 2 1 / 0.6) 100%);
  }
  /* Out of sight until the keyboard gets there. */
  .picks {
    position: absolute;
    top: 4rem;
    left: 50%;
    z-index: 11;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.4rem;
    width: min(95%, 44rem);
    transform: translateX(-50%);
    opacity: 0;
    pointer-events: none;
  }
  .picks:focus-within {
    opacity: 1;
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
    display: grid;
    min-width: 0;
    flex: 1;
    max-width: 46rem;
    grid-template-columns: 1fr 1fr;
    gap: 0.4rem;
    margin-inline: auto;
  }
  .score {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    min-width: 0;
    padding: 0.25rem 0.5rem;
    border-radius: 0.9rem;
    background: rgb(16 8 4 / 0.8);
  }
  .score.on {
    box-shadow: 0 0 0 2px #fcd34d;
  }
  .chip {
    position: absolute;
    right: -0.25rem;
    bottom: -0.15rem;
    width: 0.95rem;
    height: 0.95rem;
    border: 2px solid #8d7a55;
    border-radius: 50%;
    background: #f2e6cb;
  }
  .chip.dark {
    border-color: #a08d7c;
    background: #2c2320;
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
  .tools {
    display: flex;
    gap: 0.4rem;
    width: 100%;
    pointer-events: auto;
  }
  .line {
    min-height: 1.4rem;
    padding: 0.3rem 1rem;
    border-radius: 1rem;
    background: rgb(16 8 4 / 0.8);
    text-align: center;
    font-size: 0.95rem;
    font-weight: 600;
  }
  .line:empty {
    visibility: hidden;
  }
  .tool {
    display: flex;
    min-height: 3.1rem;
    min-width: 0;
    flex: 1 1 0;
    flex-wrap: wrap;
    align-items: center;
    align-content: center;
    justify-content: center;
    gap: 0 0.4rem;
    border: 1px solid rgb(253 230 138 / 0.22);
    border-radius: 0.9rem;
    background: rgb(42 24 11 / 0.92);
    font-size: 1rem;
    font-weight: 800;
    line-height: 1.15;
  }
  .tool small {
    font-size: 0.75rem;
    font-weight: 700;
  }
  .tool.small {
    flex: none;
    width: 3.1rem;
  }
  .tool:hover:not(:disabled) {
    background: rgb(84 50 24 / 0.95);
  }
  .tool.main:not(:disabled) {
    border-color: #b57a12;
    background: #fbbf24;
    color: #2b1602;
  }
  .tool:focus-visible {
    outline: 2px solid #fde68a;
    outline-offset: 2px;
  }
  .tool:disabled {
    filter: grayscale(1);
    opacity: 0.5;
  }
  /* A wide window has room between the players for the ping. */
  @media (orientation: landscape) {
    .scores {
      gap: 5rem;
    }
  }
  @media (orientation: landscape) and (min-height: 700px) {
    .line {
      font-size: 1.15rem;
    }
    .dock {
      padding-bottom: 1.2rem;
    }
  }
  /* A phone lying down: the board needs all the height, so the buttons stand beside it. */
  @media (orientation: landscape) and (max-height: 500px) {
    .dock {
      top: 3.6rem;
      right: max(0.4rem, env(safe-area-inset-right));
      left: auto;
      align-content: end;
      width: 7.5rem;
      margin: 0;
    }
    .tools {
      flex-direction: column;
    }
    .tool {
      flex: none;
      width: 100%;
    }
    .line {
      border-radius: 0.9rem;
      padding: 0.4rem 0.5rem;
      font-size: 0.85rem;
    }
    .board.flat {
      padding: 3.6rem 8.4rem 0.4rem 0.4rem;
    }
  }
</style>
