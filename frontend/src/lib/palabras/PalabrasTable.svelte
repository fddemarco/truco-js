<script lang="ts">
  import { untrack } from "svelte";
  import { paceOf } from "$lib/animation";
  import Avatar from "$lib/components/Avatar.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import { profile } from "$lib/profile.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { PALABRAS_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import Board from "./Board.svelte";
  import { alphabet, COMODIN, count, type Placed } from "./board";
  import EndPanel from "./EndPanel.svelte";
  import Legend from "./Legend.svelte";
  import { eventText } from "./text";
  import Tile from "./Tile.svelte";
  import { Tray, type RackTile } from "./tray.svelte";
  import type { PalabrasEvent, PalabrasView } from "./types";

  // The word game's table, inside the table kit's shell: the board as big as the window lets
  // it, the players, and this seat's rack with its buttons (under the board on an upright
  // screen, beside it on a wide one). A word is put down by dragging tiles, by tapping a
  // tile and then a square, or by tapping a square (or moving there with the arrows) and then
  // tapping or typing letters. Nothing is sent until Jugar, which says what it is worth.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    onPlay,
    onSwap,
    onPass,
  }: {
    view: PalabrasView;
    /** The events of the move on screen (the beat), else none. */
    events: PalabrasEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    /** Answers the words that aren't in the dictionary. */
    onPlay: (placed: Placed[]) => Promise<string[]>;
    onSwap: (letters: string[]) => Promise<void>;
    onPass: () => Promise<void>;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);

  const me = $derived(view.me ?? null);
  const lengua = $derived(view.lengua);
  const turn = $derived(busy && beatSeat !== null ? beatSeat : (view.to_act ?? null));
  const running = $derived(!view.finished && !view.ended);
  let sending = $state(false); // a move is on its way: nothing else until it is answered
  const myTurn = $derived(running && !busy && !sending && me !== null && view.to_act === me);

  async function send<T>(move: Promise<T>): Promise<T> {
    sending = true;
    try {
      return await move;
    } finally {
      sending = false;
    }
  }

  const tray = new Tray();
  $effect(() => {
    const [seat, rack, rows] = [me, view.my_rack ?? [], view.rows];
    untrack(() => tray.sync(seat, rack, rows));
  });

  const counted = $derived(count(view.rows, tray.down, lengua));
  const canPlay = $derived(myTurn && !!counted?.ok);

  // The words the dictionary refused, until something moves.
  let unknown = $state.raw<{ words: string[]; down: unknown } | null>(null);
  const refused = $derived(unknown && unknown.down === tray.down ? unknown.words : null);

  async function play() {
    if (!canPlay) return;
    const down = tray.down;
    const words = await send(onPlay([...down]));
    if (words.length) unknown = { words, down };
  }

  // --- changing tiles (P4.5) ------------------------------------------------------------------

  let changing = $state.raw<number[] | null>(null);
  const canChange = $derived(myTurn && view.bag > 0);
  $effect(() => {
    if (!canChange) changing = null;
  });

  function toggleChanging() {
    if (changing) changing = null;
    else if (canChange) {
      tray.clear();
      changing = [];
    }
  }
  function choose(id: number) {
    if (!changing) return;
    if (changing.includes(id)) changing = changing.filter((x) => x !== id);
    else if (changing.length < view.bag) changing = [...changing, id];
  }
  function change() {
    if (!changing?.length) return;
    const chosen = changing;
    changing = null;
    void send(onSwap(tray.slots.filter((s) => chosen.includes(s.id)).map((s) => s.letter)));
  }
  function pass() {
    if (!myTurn) return;
    tray.clear();
    void send(onPass());
  }

  // --- a comodín asks which letter it is (P1.5) ------------------------------------------------

  let asking = $state.raw<{ id: number; row: number; col: number } | null>(null);
  function place(slot: RackTile, row: number, col: number) {
    if (slot.letter !== COMODIN) tray.put(slot.id, row, col, slot.letter);
    else {
      const before = tray.down.find((d) => d.id === slot.id);
      if (before) tray.put(slot.id, row, col, before.letter);
      else asking = { id: slot.id, row, col };
    }
  }
  function answer(letter: string) {
    if (asking) tray.put(asking.id, asking.row, asking.col, letter);
    asking = null;
  }

  // --- taps -------------------------------------------------------------------------------------

  const slotOf = (id: number) => tray.slots.find((s) => s.id === id)!;

  function tapSquare(row: number, col: number) {
    if (swallow || changing) return;
    const mine = tray.downAt(row, col);
    if (mine) tray.take(mine.id);
    else if (tray.picked !== null) place(slotOf(tray.picked), row, col);
    else tray.point(row, col);
  }

  function tapTile(slot: RackTile) {
    if (swallow) return;
    if (changing) choose(slot.id);
    else if (tray.isDown(slot)) tray.take(slot.id);
    else if (tray.cursor) place(slot, tray.cursor.row, tray.cursor.col);
    else tray.picked = tray.picked === slot.id ? null : slot.id;
  }

  // --- dragging ---------------------------------------------------------------------------------

  const FAR = 7; // px a finger moves before it is a drag, not a tap
  let press: { id: number; x: number; y: number; lift: number } | null = null;
  let drag = $state.raw<{ id: number; x: number; y: number } | null>(null);
  let swallow = false; // the click that ends a drag isn't a tap

  const element = (x: number, y: number) => document.elementFromPoint?.(x, y) ?? null;
  function squareAt(x: number, y: number): { row: number; col: number } | null {
    const at = element(x, y)?.closest<HTMLElement>("[data-square]")?.dataset.square;
    if (!at) return null;
    const [row, col] = at.split("-").map(Number);
    return { row, col };
  }
  const target = $derived(drag ? squareAt(drag.x, drag.y) : null);

  function grab(e: PointerEvent, id: number) {
    if (e.button !== 0 || changing || me === null) return;
    // Under a finger the tile rides above it, so it and its square can be seen.
    press = { id, x: e.clientX, y: e.clientY, lift: e.pointerType === "touch" ? 44 : 0 };
  }
  function dragTo(e: PointerEvent) {
    if (!press) return;
    if (!drag && Math.hypot(e.clientX - press.x, e.clientY - press.y) < FAR) return;
    drag = { id: press.id, x: e.clientX, y: e.clientY - press.lift };
  }
  function drop(e: PointerEvent) {
    const dropped = drag;
    press = drag = null;
    if (!dropped) return;
    swallow = true;
    setTimeout(() => (swallow = false));
    if (e.type === "pointercancel") return;
    const slot = slotOf(dropped.id);
    const square = slot && squareAt(dropped.x, dropped.y);
    if (square) place(slot, square.row, square.col);
    else if (slot) {
      tray.take(slot.id);
      const over = element(e.clientX, e.clientY)?.closest<HTMLElement>("[data-slot]");
      if (over) tray.move(slot.id, Number(over.dataset.slot));
    }
  }

  // --- keys ---------------------------------------------------------------------------------------

  const ARROWS: Record<string, [number, number]> = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  };
  const plain = (key: string) =>
    key.toLowerCase() === "ñ" ? "Ñ" : key.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();

  function onKey(e: KeyboardEvent) {
    const on = e.target as HTMLElement | null;
    if (me === null || !running || e.ctrlKey || e.metaKey || e.altKey) return;
    if (on && ["INPUT", "TEXTAREA", "SELECT"].includes(on.tagName)) return;
    const letter = e.key.length === 1 ? plain(e.key) : "";
    if (asking) {
      if (e.key === "Escape") asking = null;
      else if (alphabet(lengua).includes(letter)) answer(letter);
      return;
    }
    // Enter and the space bar on another button press it.
    const button = on?.closest?.("button, a");
    if (
      (e.key === "Enter" || e.key === " ") &&
      button &&
      !button.matches("[data-slot], [data-square]")
    )
      return;
    if (e.key === "Escape") {
      if (changing) changing = null;
      else tray.clear();
    } else if (changing) return;
    else if (e.key === "Enter") void play();
    else if (e.key === "Backspace") tray.undo();
    else if (e.key === " ") {
      const c = tray.cursor;
      if (c) tray.cursor = { ...c, down: !c.down };
    } else if (ARROWS[e.key]) tray.arrow(...ARROWS[e.key]);
    else if (alphabet(lengua).includes(letter)) tray.type(letter);
    else return;
    e.preventDefault();
  }

  // --- words on screen -------------------------------------------------------------------------------

  // The hint is a button: it would give the word away before there is time to look for one.
  let hintTurn = $state<number | null>(null);
  const hint = $derived(myTurn && hintTurn === view.turn ? (view.hint ?? null) : null);
  const hintText = $derived.by(() => {
    if (!hint) return null;
    if (hint.word) return t("palabras.hint.play", { word: hint.word, points: hint.points ?? 0 });
    if (hint.change?.length)
      return t("palabras.hint.change", { letters: hint.change.join(", ").replace("?", "✦") });
    return t("palabras.hint.pass");
  });

  const told = (list: readonly PalabrasEvent[]) =>
    list.map((e) => eventText(e, view)).filter((x): x is string => x !== null);
  const news = $derived(thinking ? null : (told(events).at(-1) ?? null));
  const log = $derived(told(view.events).reverse());

  const line = $derived.by((): { text: string; tone: "bad" | "good" | "" } => {
    if (refused)
      return {
        text: t(refused.length > 1 ? "palabras.unknownMany" : "palabras.unknown", {
          words: refused.join(", "),
        }),
        tone: "bad",
      };
    if (changing) return { text: t("palabras.changePrompt"), tone: "" };
    if (counted && !counted.ok && counted.reason !== "short")
      return { text: t(`palabras.why.${counted.reason}` as MessageKey), tone: "" };
    if (counted?.ok)
      return {
        text:
          counted.words.map((w) => `${w.word} ${w.points}`).join(" + ") +
          (counted.full ? ` + ${t("palabras.fullRack")}` : ""),
        tone: "good",
      };
    if (hintText) return { text: hintText, tone: "good" };
    if (news) return { text: news, tone: "" };
    if (myTurn) return { text: t("palabras.yourTurn"), tone: "good" };
    if (turn !== null && running)
      return { text: t("palabras.turnOf", { name: view.seats[turn]?.name ?? "" }), tone: "" };
    return { text: log[0] ?? "", tone: "" };
  });
</script>

<svelte:window onkeydown={onKey} onpointermove={dragTo} onpointerup={drop} onpointercancel={drop} />

<div
  class="table-panel scene fixed inset-0 z-30 text-amber-50 select-none"
  style="--pace: {paceOf(profile.timing)}"
>
  <MascotFloor game="palabras" gameId={view.id} over={view.finished} />
  <header class="corner">
    <TableMenu home="/palabras" guide={PALABRAS_GUIDE} {rules} />
    <ScreenButton class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45" />
  </header>

  <ul class="seats" data-testid="score">
    {#each view.seats as s (s.seat)}
      <li
        class="seat {running && turn === s.seat ? 'on' : ''} {s.seat === me ? 'me' : ''}"
        data-testid="seat-{s.seat}"
        aria-current={running && turn === s.seat ? "true" : undefined}
      >
        <Avatar character={s.character} label={s.name} class="w-8 shrink-0 sm:w-10" />
        <span class="min-w-0 flex-1">
          <span class="block truncate text-xs font-semibold sm:text-sm">{s.name}</span>
          <span class="tiles block text-[0.65rem] text-amber-100/60">
            {t(s.tiles === 1 ? "palabras.tile" : "palabras.tiles", { n: s.tiles })}
          </span>
        </span>
        <b class="text-lg font-black tabular-nums sm:text-2xl">{s.score}</b>
      </li>
    {/each}
  </ul>

  <section class="board-room">
    <div data-solid class="board-fit">
      <Board
        rows={view.rows}
        {lengua}
        placed={drag ? tray.down.filter((d) => d.id !== drag?.id) : tray.down}
        ghost={tray.down.length ? [] : (hint?.tiles ?? [])}
        marked={view.last_play?.tiles ?? []}
        landing={busy && events.some((e) => e.kind === "jugar")}
        cursor={changing || me === null ? null : tray.cursor}
        {target}
        badge={counted?.ok && !drag ? counted.points : null}
        shaking={!!refused}
        onSquare={me === null ? undefined : tapSquare}
        onGrab={(e, row, col) => {
          const mine = tray.downAt(row, col);
          if (mine) grab(e, mine.id);
        }}
      />
    </div>
  </section>

  <aside class="log">
    <p class="flex items-center justify-between text-xs font-semibold text-amber-100/70">
      <span>{t(`palabras.lengua.${lengua}`)}</span>
      <span data-testid="bag">{t("palabras.bag", { n: view.bag })}</span>
    </p>
    <ol class="plays" data-testid="log">
      {#each log as text, i (log.length - i)}<li>{text}</li>{/each}
    </ol>
    <div class="legend"><Legend /></div>
  </aside>

  <section class="hand">
    <p class="flex min-h-6 items-center justify-center text-center text-sm">
      <span
        class="font-semibold {line.tone === 'bad'
          ? 'text-rose-300'
          : line.tone === 'good'
            ? 'text-emerald-200'
            : 'text-amber-50/90'}"
        aria-live="polite"
        data-testid="line">{line.text}</span
      >
    </p>

    {#if me !== null}
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="small"
          aria-label={t("palabras.shuffle")}
          title={t("palabras.shuffle")}
          onclick={() => tray.shuffle()}
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5" aria-hidden="true"
            ><path
              d="M3 7h3c5 0 6 10 11 10h4M3 17h3c2 0 3.3-1.5 4.4-3.3M13.6 10.3C14.7 8.5 16 7 18 7h3M18 4l3 3-3 3M18 14l3 3-3 3"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            /></svg
          >
        </button>
        <div class="rack {myTurn ? 'ready' : ''}" data-testid="rack">
          {#each tray.slots as slot, i (slot.id)}
            {@const out = tray.isDown(slot) || drag?.id === slot.id}
            {@const chosen = changing?.includes(slot.id) ?? false}
            <button
              type="button"
              class="slot"
              class:picked={tray.picked === slot.id || chosen}
              data-slot={i}
              aria-pressed={tray.picked === slot.id || chosen}
              aria-label={slot.letter === COMODIN ? "comodín" : slot.letter}
              onpointerdown={(e) => !tray.isDown(slot) && grab(e, slot.id)}
              onclick={() => tapTile(slot)}
            >
              <span class="block transition-opacity {out ? 'opacity-15' : ''}">
                <Tile letter={slot.letter} {lengua} />
              </span>
            </button>
          {/each}
        </div>
        <button
          type="button"
          class="small"
          aria-label={t("palabras.recall")}
          title={t("palabras.recall")}
          disabled={!tray.down.length}
          onclick={() => tray.clear()}
        >
          <svg viewBox="0 0 24 24" class="h-5 w-5" aria-hidden="true"
            ><path
              d="M12 3v11m0 0-4.5-4.5M12 14l4.5-4.5M4 16v4h16v-4"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            /></svg
          >
        </button>
      </div>

      <div class="flex gap-1.5" data-testid="actions">
        {#if view.assisted}
          <button
            type="button"
            class="act quiet !flex-none px-3"
            aria-label={t("table.hint")}
            title={t("table.hint")}
            aria-pressed={!!hint}
            disabled={!myTurn || !!changing}
            onclick={() => (hintTurn = hint ? null : view.turn)}>💡</button
          >
        {/if}
        <button type="button" class="act quiet" disabled={!canChange} onclick={toggleChanging}>
          {t(changing ? "palabras.cancel" : "palabras.change")}
        </button>
        <button type="button" class="act quiet" disabled={!myTurn || !!changing} onclick={pass}>
          {t("palabras.pass")}
        </button>
        {#if changing}
          <button type="button" class="act main" disabled={!changing.length} onclick={change}>
            {t("palabras.changeN", { n: changing.length })}
          </button>
        {:else}
          <button
            type="button"
            class="act main"
            disabled={!canPlay}
            onclick={play}
            data-testid="play"
          >
            {counted?.ok ? t("palabras.playFor", { n: counted.points }) : t("palabras.play")}
          </button>
        {/if}
      </div>
      <p class="keys text-center text-[0.65rem] text-amber-100/40">{t("palabras.keys")}</p>
    {/if}
  </section>
</div>

{#if drag}
  <span class="dragged" style="left: {drag.x}px; top: {drag.y}px" aria-hidden="true">
    <Tile
      letter={tray.down.find((d) => d.id === drag?.id)?.letter ?? slotOf(drag.id).letter}
      comodin={slotOf(drag.id).letter === COMODIN && tray.isDown(slotOf(drag.id))}
      {lengua}
    />
  </span>
{/if}

{#if asking}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3"
    role="dialog"
    aria-modal="true"
    aria-label={t("palabras.askLetter")}
    tabindex="-1"
    onclick={(e) => e.target === e.currentTarget && (asking = null)}
  >
    <div class="theme-table table-glass w-full max-w-sm rounded-2xl p-4">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="font-bold text-amber-100">{t("palabras.askLetter")}</h2>
        <button
          type="button"
          class="rounded-full p-1.5 text-amber-100/70 hover:text-amber-50"
          aria-label={t("help.close")}
          onclick={() => (asking = null)}><Icon name="close" class="h-5 w-5" /></button
        >
      </div>
      <div class="grid grid-cols-7 gap-1.5">
        {#each alphabet(lengua) as letter (letter)}
          <button type="button" aria-label={letter} onclick={() => answer(letter)}>
            <Tile {letter} {lengua} comodin />
          </button>
        {/each}
      </div>
    </div>
  </div>
{/if}

{#if view.finished && !view.ended && !busy}
  <EndPanel {view} />
{/if}

<style>
  /* Upright: the players, the board, what was played and the rack. Wide: the board takes the
     whole height and the rest stands beside it. */
  .scene {
    display: grid;
    grid-template: auto auto minmax(3.25rem, 1fr) auto / auto minmax(0, 1fr);
    grid-template-areas: "corner seats" "board board" "log log" "hand hand";
    gap: 0.5rem;
    padding: 0.5rem;
    padding-top: max(0.5rem, env(safe-area-inset-top));
    padding-bottom: max(0.5rem, env(safe-area-inset-bottom));
  }
  .corner {
    grid-area: corner;
    display: flex; /* a row: the ping goes under it on a phone (TableShell) */
    align-items: flex-start;
    gap: 0.25rem;
    z-index: 5;
  }
  .seats {
    grid-area: seats;
    display: flex;
    gap: 0.25rem;
    min-width: 0;
  }
  .seat {
    display: flex;
    flex: 1 1 0;
    align-items: center;
    gap: 0.35rem;
    min-width: 0;
    padding: 0.25rem 0.5rem 0.25rem 0.25rem;
    border-radius: 0.75rem;
    background: rgb(0 0 0 / 0.28);
  }
  .seat.me {
    background: rgb(251 191 36 / 0.16);
  }
  .seat.on {
    box-shadow: 0 0 0 2px #fcd34d;
  }
  .board-room {
    grid-area: board;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    min-height: 0;
  }
  .board-fit {
    width: min(100%, 100dvh - 17.5rem);
  }
  .log {
    grid-area: log;
    display: flex;
    min-height: 0;
    overflow: hidden;
    container-type: size;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.4rem 0.75rem;
    border-radius: 0.75rem;
    background: rgb(0 0 0 / 0.25);
  }
  .legend {
    display: none;
    padding-block: 0.25rem;
  }
  @container (min-height: 10rem) {
    .legend {
      display: block;
    }
  }
  .plays {
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    font-size: 0.8rem;
    color: color-mix(in srgb, var(--table-ink) 65%, transparent);
  }
  .plays li {
    padding: 0.2rem 0;
    border-bottom: 1px solid color-mix(in srgb, var(--table-ink) 8%, transparent);
  }
  .plays li:first-child {
    color: #fffbeb;
    font-weight: 600;
  }
  .hand {
    grid-area: hand;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: 100%;
    max-width: 30rem;
    margin-inline: auto;
  }
  .rack {
    display: grid;
    flex: 1;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 0.25rem;
    min-width: 0;
    min-height: 3rem;
    padding: 0.35rem;
    border-radius: 0.75rem;
    background: linear-gradient(#0c1d36, #1d3b66);
    box-shadow:
      inset 0 0 0 1px #c9a24d99,
      inset 0 3px 8px rgb(0 0 0 / 0.5);
  }
  .rack.ready {
    box-shadow:
      inset 0 0 0 2px #fcd34d,
      inset 0 3px 8px rgb(0 0 0 / 0.5);
  }
  .slot {
    cursor: grab;
    touch-action: none;
    transition: transform 0.12s;
    border-radius: 16%;
  }
  .slot:focus-visible {
    outline: 2px solid #fcd34d;
  }
  .slot.picked {
    transform: translateY(-0.6rem);
    box-shadow: 0 0 0 3px #fcd34d;
  }
  .small {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.75rem;
    flex: none;
    border-radius: 0.6rem;
    background: rgb(0 0 0 / 0.3);
  }
  .small:disabled {
    opacity: 0.35;
  }
  .act {
    flex: 1 1 0;
    min-height: 2.75rem;
    border-radius: 0.6rem;
    font-size: 0.9rem;
    font-weight: 700;
    white-space: nowrap;
  }
  .act.quiet {
    background: rgb(0 0 0 / 0.35);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--table-ink) 20%, transparent);
  }
  .act.main {
    flex-grow: 1.7;
    background: linear-gradient(#fbbf24, #f59e0b);
    color: #451a03;
  }
  .act:disabled {
    opacity: 0.45;
    filter: grayscale(0.8);
  }
  .small:hover:enabled,
  .act.quiet:hover:enabled {
    background: rgb(0 0 0 / 0.5);
  }
  .act.main:hover:enabled {
    filter: brightness(1.08);
  }
  .keys {
    display: none;
  }
  .dragged {
    position: fixed;
    z-index: 60;
    width: 3rem;
    transform: translate(-50%, -50%) rotate(-3deg);
    pointer-events: none;
  }

  @media (orientation: landscape) {
    .scene {
      grid-template: auto minmax(0, 1fr) auto / auto minmax(0, 1fr) clamp(18rem, 32vw, 24rem);
      grid-template-areas: "corner board seats" "corner board log" "corner board hand";
      gap: 0.5rem 0.75rem;
    }
    .corner {
      flex-direction: column;
    }
    .seats {
      flex-direction: column;
    }
    .seat {
      flex: none;
    }
    .board-room {
      container-type: size;
    }
    .board-fit {
      width: min(100cqw, 100cqh);
    }
    @media (pointer: fine) {
      .keys {
        display: block;
      }
    }
  }
  /* A phone on its side: the players in pairs. */
  @media (orientation: landscape) and (max-height: 560px) {
    .seats {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
    .keys {
      display: none;
    }
  }
  @media (orientation: portrait) and (max-width: 640px) {
    .tiles {
      display: none;
    }
    /* The name under the face and the score: four fit side by side. */
    .seat {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 0 0.25rem;
      padding-right: 0.35rem;
    }
    .seat b {
      grid-area: 1 / 2;
      text-align: right;
    }
    .seat > span {
      grid-area: 2 / 1 / 3 / 3;
      padding-left: 0.2rem;
    }
  }
  @media (orientation: portrait) and (min-width: 700px) {
    .hand {
      max-width: 38rem;
    }
  }
</style>
