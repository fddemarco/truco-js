<script lang="ts">
  import { untrack } from "svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { off } from "$lib/view";
  import Board from "./Board.svelte";
  import { cellName } from "./cells";
  import EndPanel from "./EndPanel.svelte";
  import CHECKERS_GUIDE from "./guide";
  import type { Marks } from "./marks";
  import { drawn, landings, movingAlong, onward, type Moving } from "./moves";
  import Piece from "./Piece.svelte";
  import Plate from "./Plate.svelte";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { eventText } from "./text";
  import type { CheckersEvent, CheckersMove, CheckersView } from "./types";

  // Checkers' table, inside the table kit's shell: the board in the middle, a player on each side
  // of it. A piece is tapped and then the cell it goes to (or dragged there); a chain that can
  // go more than one way is built jump by jump. Two people on one device share the board as it
  // is: it doesn't turn between moves, and what the one across is told faces them.
  let {
    view,
    mySeats,
    events,
    busy,
    thinking,
    beatSeat,
    moving,
    slide,
    onPlay,
    onHuff,
  }: {
    view: CheckersView;
    /** The seats played on this device. */
    mySeats: readonly number[];
    /** The events of the move on screen (the beat), else none. */
    events: CheckersEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    /** The piece on its way in that move. */
    moving: Moving | null;
    /** How long a piece takes from cell to cell, in ms. */
    slide: number;
    /** A whole move, and how many of its jumps are on the board already. */
    onPlay: (path: readonly number[], made: number) => Promise<void>;
    onHuff: (cell: number) => Promise<void>;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);

  const me = $derived(view.me ?? null);
  const shared = $derived(mySeats.length > 1);
  /** Who sits at the bottom: the first player of this device, or the white pieces. */
  const near = $derived(
    mySeats[0] ??
      Math.max(
        view.seats.findIndex((s) => s.white),
        0,
      ),
  );
  const far = $derived(1 - near);
  const flipped = $derived(!view.seats[near].white && view.pieces.length > 0);
  const running = $derived(!view.finished && !view.ended);

  let sending = $state(false); // a move is on its way: nothing else until it is answered
  const myTurn = $derived(running && !busy && !sending && me !== null && view.to_act === me);
  const turn = $derived(busy && beatSeat !== null ? beatSeat : (view.to_act ?? null));

  // --- choosing a move ------------------------------------------------------------------------

  /** The piece chosen and the cells it has gone through so far. */
  let way = $state.raw<readonly number[]>([]);
  let hinted = $state(false);
  let muttered = $state<string | null>(null);
  let quiet: ReturnType<typeof setTimeout> | undefined;
  const moment = $derived(`${view.turn}.${view.to_act}.${view.huffable.length}`);
  $effect(() => {
    void moment;
    untrack(() => {
      if (!sending) way = [];
      [hinted, muttered] = [false, null];
    });
  });

  const starts = $derived(new Set(view.moves.map((m) => m.path[0])));
  const mustTake = $derived(view.capture === "mandatory" && (view.moves[0]?.taken.length ?? 0) > 0);
  const local = $derived(movingAlong(view.moves, way));
  const pieces = $derived(drawn(view.pieces, moving ?? local));
  const pieceAt = (cell: number) => view.pieces.find((p) => p.cell === cell);

  function mutter(text: string) {
    clearTimeout(quiet);
    muttered = text;
    quiet = setTimeout(() => (muttered = null), 2200);
  }

  async function send(move: Promise<void>) {
    sending = true;
    try {
      await move;
    } finally {
      [sending, way] = [false, []];
    }
  }

  function start(cell: number): boolean {
    if (!starts.has(cell)) return false;
    [way, muttered] = [[cell], null];
    return true;
  }

  /** A cell was tapped, or a piece dropped on it. */
  function pick(cell: number): Promise<void> | undefined {
    if (!myTurn) return;
    if (way.length) {
      const next = onward(view.moves, way, cell);
      if (next) {
        way = next.way;
        const { move } = next;
        return move ? send(onPlay(move.path, way.length - 1)) : undefined;
      }
      // Its own cell, or one it can't reach: the piece is put back.
      const same = cell === way[0];
      way = [];
      if (same) return;
    }
    if (start(cell)) return;
    if (view.huffable.includes(cell)) tapped = cell;
    else if (pieceAt(cell)?.seat === me)
      mutter(t(mustTake ? "checkers.cantTake" : "checkers.cant"));
  }

  /** A drag starts a move, or takes the chain one jump further. */
  function drop(from: number, to: number) {
    if (way.at(-1) !== from && !start(from)) return;
    return pick(to);
  }
  const movable = (cell: number) =>
    myTurn && (way.length > 1 ? way.at(-1) === cell : starts.has(cell));

  // --- huff ---------------------------------------------------------------------------------

  let tapped = $state<number | null>(null);
  /** Which piece the button takes off: the one tapped, or the first. */
  const huffed = $derived(
    view.huffable.find((cell) => cell === tapped) ?? view.huffable[0] ?? null,
  );
  const canHuff = $derived(myTurn && way.length < 2 && huffed !== null);
  const huff = () => canHuff && huffed !== null && void send(onHuff(huffed));

  function hint() {
    if (!myTurn || !view.hint) return;
    [way, hinted] = [view.hint.path.slice(0, 1), true];
  }

  // --- what the board shows -------------------------------------------------------------------

  const lastMove = $derived(
    (busy && !thinking ? events : view.events).findLast((e) => e.kind === "play") ?? null,
  );
  const marks = $derived.by((): Marks => {
    const open = myTurn && !sending;
    const { target, capture } = open ? landings(view.moves, way) : { target: [], capture: [] };
    return {
      last: lastMove?.path ?? [],
      can: !open
        ? []
        : view.huffable.length
          ? view.huffable
          : mustTake && !way.length
            ? [...starts]
            : [],
      hint: open && hinted ? (view.hint?.path ?? []) : [],
      selected: open && way.length ? [way[way.length - 1]] : [],
      target,
      capture,
    };
  });

  function label(cell: number): string {
    const p = pieces.find((x) => x.cell === cell);
    if (!p) return cellName(cell);
    const kind = `${view.seats[p.seat].white ? "white" : "black"}${p.king ? "King" : ""}` as const;
    return t(`checkers.cell.${kind}`, { cell: cellName(cell) });
  }

  // --- words ------------------------------------------------------------------------------------

  const nameOf = (seat: number) => view.seats[seat]?.name ?? "";
  const pathOf = (m: CheckersMove) => ({ from: cellName(m.path[0]), to: cellName(m.path.at(-1)!) });
  const news = $derived(
    busy && !thinking
      ? (events.map((e) => eventText(e, view)).findLast((x) => x !== null) ?? null)
      : null,
  );
  const prompt = $derived.by(() => {
    if (muttered) return muttered;
    if (way.length > 1) return t("checkers.goOn");
    if (hinted && view.hint) return t("checkers.hint", pathOf(view.hint));
    if (view.huffable.length) return t("checkers.huffPrompt", { name: nameOf(1 - (me ?? 0)) });
    const n = view.moves[0]?.taken.length ?? 0;
    if (mustTake) return n > 1 ? t("checkers.mustTakeN", { n }) : t("checkers.mustTake");
    return t("checkers.yourTurn");
  });
  /** What a side of the board says: to who plays there, or at the bottom to who watches. */
  function lineOf(seat: number): string {
    if (!running) return "";
    if (news !== null) return (shared ? seat !== beatSeat : seat === near) ? news : "";
    if (myTurn && seat === me) return prompt;
    if (seat !== near || shared || sending || turn === null || turn === me) return "";
    return thinking
      ? t("checkers.thinking", { name: nameOf(turn) })
      : t("checkers.turnOf", { name: nameOf(turn) });
  }

  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || !myTurn) return;
    const on = e.target instanceof HTMLElement ? e.target : null;
    if (on?.closest("dialog, [role=dialog], input, textarea, select")) return;
    if (e.key === "Escape" && way.length) way = [];
    else if (e.key.toLowerCase() === "s" && canHuff) huff();
    else return;
    e.preventDefault();
  }
</script>

<svelte:window onkeydown={onKey} />

{#snippet tools(seat: number)}
  {@const own = me === seat}
  {#if view.assisted}
    <button
      type="button"
      class="tool small"
      aria-label={t("table.hint")}
      title={t("table.hint")}
      disabled={!own || !myTurn || !view.hint}
      onclick={hint}>💡</button
    >
  {/if}
  {#if view.capture === "huff"}
    <button type="button" class="tool" title="S" disabled={!own || !canHuff} onclick={huff}>
      {t("checkers.huff")}
      {#if own && canHuff && huffed !== null}<small>{cellName(huffed)}</small>{/if}
    </button>
  {/if}
{/snippet}

{#snippet plate(seat: number, across: boolean)}
  {@const plays = mySeats.includes(seat)}
  <Plate
    seat={view.seats[seat]}
    taken={view.score[seat]}
    mine={plays && !shared}
    on={running && turn === seat}
    {across}
    line={lineOf(seat)}
    children={plays && running && (view.assisted || view.capture === "huff") ? own : undefined}
  />
  {#snippet own()}{@render tools(seat)}{/snippet}
{/snippet}

<div class="table-panel stage fixed inset-0 z-30 text-amber-50 select-none">
  <MascotFloor game="checkers" gameId={view.id} over={view.finished} />
  <header>
    <TableMenu home="/checkers" guide={CHECKERS_GUIDE} {rules} />
    <p class="chip" data-testid="quiet" {...off(!running || view.quiet_left > 10)}>
      {t("checkers.quiet", { n: view.quiet_left })}
    </p>
    <ScreenButton class="table-corner" />
  </header>
  <div class="far">{@render plate(far, shared)}</div>
  <div class="room">
    <div data-solid class="board" data-testid="board">
      <Board
        name={t("checkers.board")}
        {pieces}
        {marks}
        {flipped}
        {slide}
        {label}
        {movable}
        onpick={(cell) => void pick(cell)}
        onlift={(cell) => void (way.at(-1) !== cell && start(cell))}
        ondrop={drop}
      >
        {#snippet piece(p)}
          <Piece white={view.seats[p.seat].white} king={p.king} gone={p.gone} />
        {/snippet}
      </Board>
    </div>
  </div>
  <div class="near">{@render plate(near, false)}</div>
</div>

{#if view.finished && !view.ended && !busy}
  <EndPanel {view} {mySeats} />
{/if}

<style>
  .stage {
    display: grid;
    grid-template: auto auto minmax(0, 1fr) auto / minmax(0, 1fr);
    grid-template-areas: "head" "far" "room" "near";
    gap: 0.5rem;
    overflow: clip;
    padding: max(0.5rem, env(safe-area-inset-top)) max(0.5rem, env(safe-area-inset-right))
      max(0.6rem, env(safe-area-inset-bottom)) max(0.5rem, env(safe-area-inset-left));
  }
  header {
    display: flex;
    grid-area: head;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .chip {
    padding: 0.2rem 0.9rem;
    border-radius: 999px;
    background: var(--table-plate);
    font-size: 0.85rem;
    font-weight: 700;
  }
  .far {
    grid-area: far;
  }
  .near {
    grid-area: near;
  }
  .far,
  .near {
    width: min(100%, 34rem);
    margin-inline: auto;
  }
  .room {
    display: grid;
    grid-area: room;
    place-items: center;
    container-type: size;
  }
  .board {
    width: min(100cqw, 97cqh);
  }
  .tool {
    display: flex;
    min-height: 3rem;
    flex: 1 1 0;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    border: 1px solid color-mix(in srgb, var(--table-line) 22%, transparent);
    border-radius: 0.9rem;
    background: var(--table-tool);
    font-weight: 800;
  }
  .tool.small {
    flex: 0 0 3rem;
  }
  .tool:hover:not(:disabled) {
    background: var(--table-tool-lit);
  }
  .tool:focus-visible {
    outline: 2px solid #fde68a;
    outline-offset: 2px;
  }
  .tool:disabled {
    filter: grayscale(1);
    opacity: 0.5;
  }
  /* A wide window: the board takes the height, and the players stand beside it. */
  @media (orientation: landscape) {
    .stage {
      grid-template: auto minmax(0, 1fr) minmax(0, 1fr) / minmax(0, 1fr) minmax(13rem, 21rem);
      grid-template-areas: "room head" "room far" "room near";
      column-gap: clamp(0.5rem, 2vw, 2rem);
      padding-inline: clamp(0.5rem, 4vw, 5rem);
    }
    .near {
      align-self: end;
    }
    .room {
      justify-items: end;
    }
  }
</style>
