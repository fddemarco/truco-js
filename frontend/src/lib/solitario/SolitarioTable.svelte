<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { paceOf } from "$lib/animation";
  import { play as playSound } from "$lib/audio.svelte";
  import { SUITS, suitSrc } from "$lib/cards";
  import Icon from "$lib/components/Icon.svelte";
  import { preloadDeck } from "$lib/cardPreload";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import { profile } from "$lib/profile.svelte";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import {
    face,
    taken,
    targetsOf,
    type Card,
    type Options,
    type Source,
    type Target,
  } from "./game";
  import { layoutOf, overlap, type Box } from "./layout";
  import NewGame from "./NewGame.svelte";
  import { SOLITARIO_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { FINISH_MS, SolitarioSession } from "./session.svelte";
  import { cardText, hintText, suitText, timeText } from "./text";
  import WonPanel from "./WonPanel.svelte";

  // The solitario's table. Every card is one element, always on the felt, moved to its place
  // (layout.ts), so a move, an undo or a new deal slides the cards there by itself. A tap or a
  // click takes a card to the first place it fits; dragging it chooses the place.
  let { game = new SolitarioSession() }: { game?: SolitarioSession } = $props();

  const table = $derived(game.state);
  const deck = $derived(table.options.deck);
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);
  const pace = $derived(paceOf(profile.timing));

  let width = $state(0);
  let height = $state(0);
  // A size to draw with before the felt is measured.
  const layout = $derived(layoutOf(table, { width: width || 960, height: height || 640 }));
  const cards = $derived(Array.from({ length: deck }, (_, card) => card));

  // --- the time ---------------------------------------------------------------------------
  onMount(() => preloadDeck("spanish"));
  onMount(() => {
    let last = performance.now();
    const every = setInterval(() => {
      const now = performance.now();
      // A page out of sight stops the clock.
      if (!document.hidden) game.tick(Math.min(now - last, 1000));
      last = now;
    }, 500);
    const keep = () => document.hidden && game.save();
    document.addEventListener("visibilitychange", keep);
    return () => {
      clearInterval(every);
      document.removeEventListener("visibilitychange", keep);
      game.stop();
      game.save();
    };
  });

  // --- moves ------------------------------------------------------------------------------
  let refused = $state<Card | null>(null); // the card that shakes: it has nowhere to go

  function done(ok: boolean, card: Card | null = null) {
    if (ok) playSound("card");
    refused = ok ? null : card;
  }
  const tap = (card: Card, source: Source) => done(game.tap(source), card);
  const turn = () => done(game.turn());
  function deal(options: Options) {
    closeSheets();
    playSound("shuffle");
    game.start(options);
  }
  function restart() {
    closeSheets();
    playSound("shuffle");
    game.restart();
  }

  // --- dragging ---------------------------------------------------------------------------
  const DRAG_PX = 6;
  interface Drag {
    card: Card;
    source: Source;
    cards: readonly Card[];
    from: { x: number; y: number };
    dx: number;
    dy: number;
    targets: Target[];
  }
  let drag = $state.raw<Drag | null>(null);
  let pressed: Omit<Drag, "dx" | "dy" | "targets"> | null = null;
  let dragged = false; // the click after a drag isn't a tap

  function down(e: PointerEvent, card: Card, source: Source) {
    if (e.button || game.finishingNow || game.won) return;
    dragged = false;
    pressed = { card, source, cards: taken(table, source), from: { x: e.clientX, y: e.clientY } };
  }
  function moved(e: PointerEvent) {
    if (!pressed) return;
    const dx = e.clientX - pressed.from.x;
    const dy = e.clientY - pressed.from.y;
    if (!drag && Math.hypot(dx, dy) < DRAG_PX) return;
    const targets = drag?.targets ?? targetsOf(table, pressed.source);
    dragged = true;
    drag = { ...pressed, dx, dy, targets };
  }
  function up() {
    const d = drag;
    pressed = null;
    drag = null;
    if (!d) return;
    const at = layout.cards.get(d.card)!;
    const held = { x: at.x + d.dx, y: at.y + d.dy };
    const best = d.targets
      .map((target) => ({ target, share: overlap(held, boxOf(target, d.card, held), layout.card) }))
      .sort((a, b) => b.share - a.share)[0];
    if (best && best.share > 0.1) done(game.move(d.source, best.target));
  }
  function cancel() {
    pressed = null;
    drag = null;
  }
  function click(card: Card, source: Source) {
    if (dragged) dragged = false;
    else tap(card, source);
  }

  // The mouse never leaves the focus on what it pressed, or Space would press it again.
  const keepFocus = (e: MouseEvent) => e.preventDefault();

  /** Where a card lands on a target; over a column, anywhere down its length counts. */
  function boxOf(target: Target, card: Card, held?: Box): Box {
    if (target.to === "pile") return layout.piles[card & 3];
    const { cards } = table.columns[target.column];
    const box = cards.length
      ? layout.cards.get(cards[cards.length - 1])!
      : layout.columns[target.column];
    const top = layout.columns[target.column].y;
    return { x: box.x, y: held ? Math.max(top, Math.min(held.y, box.y)) : box.y };
  }

  // --- what is marked ---------------------------------------------------------------------
  const hinted = $derived(game.hint?.kind === "move" ? game.hint.move : null);
  const hintCards = $derived(new Set(hinted?.kind === "move" ? taken(table, hinted.source) : []));
  /** The places lit up: where the dragged card fits, or where the hint takes it. */
  const lit = $derived.by((): Box[] => {
    if (drag) return drag.targets.map((x) => boxOf(x, drag!.card));
    if (hinted?.kind === "draw") return [layout.stock];
    if (hinted) return [boxOf(hinted.target, taken(table, hinted.source)[0])];
    return [];
  });

  // A card on its way passes over the ones at rest.
  let flying = $state.raw(new Set<Card>());
  let zones = new Map<Card, string>();
  $effect(() => {
    const now = new Map<Card, string>();
    table.columns.forEach((c, i) => c.cards.forEach((card) => now.set(card, `c${i}`)));
    table.waste.forEach((card) => now.set(card, "w"));
    table.stock.forEach((card) => now.set(card, "s"));
    const off = cards.filter((card) => zones.size && now.get(card) !== zones.get(card));
    zones = now;
    if (!off.length) return;
    flying = new Set(off);
    const timer = setTimeout(() => (flying = new Set()), 400 * pace + 50);
    return () => clearTimeout(timer);
  });

  const line = $derived.by(() => {
    if (game.hint) return hintText(game.hint, table);
    return game.stuck ? t("solitario.stuck") : "";
  });

  // --- keys -------------------------------------------------------------------------------
  function onKey(e: KeyboardEvent) {
    const target = e.target as HTMLElement | null;
    if (target?.closest("dialog, input, textarea, select, [role=dialog]")) return;
    if (page.state.sheet || game.won) return;
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && key === "z") {
      e.preventDefault();
      game.undo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Space on a button the keyboard went to presses it, as everywhere; else it is the mazo's.
    if (key === " " && target?.tagName === "BUTTON") return;
    if (key === " ") {
      e.preventDefault();
      turn();
    } else if (/^[1-7]$/.test(key)) done(game.tapColumn(Number(key) - 1));
    else if (key === "p") done(game.tap({ from: "waste" }));
    else if (key === "z") game.undo();
    else if (key === "h") game.askHint();
    else if (key === "n") openSheet("solitario");
  }

  const finish = () => game.playFinish(Math.max(40, FINISH_MS * pace));
  const actions = $derived<
    { id: string; label: string; icon: IconName; can: boolean; run: () => void }[]
  >([
    {
      id: "undo",
      label: t("solitario.undo"),
      icon: "undo",
      can: game.canUndo,
      run: game.undo,
    },
    {
      id: "hint",
      label: t("solitario.hint"),
      icon: "bulb",
      can: !game.won && !game.finishingNow,
      run: game.askHint,
    },
    {
      id: "finish",
      label: t("solitario.finish"),
      icon: "finish",
      can: !!game.finish && !game.finishingNow,
      run: finish,
    },
    {
      id: "new",
      label: t("solitario.newShort"),
      icon: "cards",
      can: true,
      run: () => openSheet("solitario"),
    },
  ]);

  const place = (box: Box) =>
    `transform: translate(${box.x}px, ${box.y}px); width: ${layout.card.width}px; height: ${layout.card.height}px`;
</script>

<svelte:window onkeydown={onKey} onpointermove={moved} onpointerup={up} onpointercancel={cancel} />

<div
  class="scene fixed inset-0 z-30 flex flex-col overflow-clip pt-[env(safe-area-inset-top)] text-amber-50 select-none"
  style="--pace: {pace}"
>
  <MascotFloor game="solitario" gameId={String(game.seed)} over={game.won} />
  <header class="grid grid-cols-[2.5rem_1fr_2.5rem] items-center px-2 py-1.5 text-sm">
    <TableMenu home="/solitario" guide={SOLITARIO_GUIDE} {rules} />
    <p class="text-center font-semibold tabular-nums" data-testid="status">
      {t("solitario.status", { time: timeText(game.ms), n: game.count })}
    </p>
    <ScreenButton
      class="justify-self-end rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45"
    />
  </header>

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="relative isolate min-h-0 flex-1"
    onmousedown={keepFocus}
    bind:clientWidth={width}
    bind:clientHeight={height}
  >
    <div
      data-solid
      class="felt felt-inset absolute inset-y-0 left-1/2 -translate-x-1/2"
      class:rim={width >= 640}
      style="width: {layout.felt.width}px"
      data-testid="felt"
    >
      <!-- the empty places -->
      {#each layout.piles as box, suit (suit)}
        <div class="slot" style={place(box)}>
          <img src={suitSrc(SUITS[suit])} alt="" class="w-1/2 opacity-35" draggable="false" />
        </div>
      {/each}
      {#each layout.columns as box, i (i)}<div class="slot" style={place(box)}></div>{/each}
      <div class="slot" style={place(layout.stock)}></div>
      <div class="slot" style={place(layout.waste)}></div>

      {#each cards as card (card)}
        {@const at = layout.cards.get(card)!}
        {@const held = drag?.cards.includes(card)}
        {@const { number, suit } = face(card, deck)}
        <button
          type="button"
          class="playing"
          class:held
          class:playable={!!at.source}
          class:hinted={hintCards.has(card)}
          style="{place(held ? { x: at.x + drag!.dx, y: at.y + drag!.dy } : at)}; z-index: {at.z +
            (held ? 300 : flying.has(card) ? 200 : 0)}"
          tabindex={at.source ? 0 : -1}
          aria-hidden={at.source ? undefined : true}
          aria-label={at.source ? cardText(card, deck) : undefined}
          data-card={card}
          data-up={at.faceUp}
          onpointerdown={(e) => at.source && down(e, card, at.source)}
          onclick={() => at.source && click(card, at.source)}
        >
          <span
            class="block h-full"
            class:refused={refused === card}
            onanimationend={() => (refused = null)}
          >
            <PlayingCard {number} {suit} faceDown={!at.faceUp} class="w-full rounded-[6%]" />
            {#if at.strip !== null}
              <!-- Covered, its number and suit are read in the strip that stays in sight. -->
              <span
                class="index suit-{suit}"
                style="height: {at.strip + 2}px; font-size: {Math.min(
                  at.strip * 0.82,
                  layout.card.height * 0.2,
                )}px"
              >
                {number}<img src={suitSrc(suit)} alt="" draggable="false" />
              </span>
            {:else if at.faceUp && layout.card.width < 80}
              <!-- On a small card the printed number is too small to read. -->
              <span class="corner suit-{suit}" style="font-size: {layout.card.height * 0.2}px">
                {number}
              </span>
            {/if}
          </span>
        </button>
      {/each}

      <button
        type="button"
        class="stock"
        style={place(layout.stock)}
        disabled={game.finishingNow || (!table.stock.length && !table.waste.length)}
        aria-label={table.stock.length
          ? t("solitario.stock", { n: table.stock.length })
          : t("solitario.recycle")}
        data-testid="stock"
        onclick={turn}
      >
        {#if table.stock.length}
          <span class="rounded-full bg-black/65 px-2 py-0.5 text-xs font-bold">
            {table.stock.length}
          </span>
        {:else}
          <Icon name="recycle" class="h-1/3 w-1/2 {table.waste.length ? '' : 'opacity-30'}" />
        {/if}
      </button>

      {#each lit as box, i (i)}
        <div class="lit" class:soft={!!drag} style={place(box)} data-testid="lit"></div>
      {/each}
    </div>
  </div>

  <footer class="px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
    <p
      class="flex min-h-10 items-center justify-center text-center text-sm font-semibold text-balance"
      aria-live="polite"
      data-testid="line"
    >
      {line}
    </p>
    <div class="mx-auto grid max-w-lg grid-cols-4 gap-2">
      {#each actions as a (a.id)}
        <button
          type="button"
          class="flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-xl bg-black/40 px-1 text-xs font-bold hover:bg-black/60 disabled:opacity-40 disabled:hover:bg-black/40 sm:min-h-11 sm:flex-row sm:gap-2 sm:text-sm"
          disabled={!a.can}
          data-testid="action-{a.id}"
          onmousedown={keepFocus}
          onclick={a.run}
        >
          <Icon name={a.icon} class="h-5 w-5" />{a.label}
        </button>
      {/each}
    </div>
    <p class="keys pt-1.5 text-center text-xs text-amber-100/70">{t("solitario.keys")}</p>
  </footer>

  {#if game.won}
    <WonPanel
      ms={game.ms}
      moves={game.count}
      stats={game.stats()}
      onAgain={() => deal(game.options)}
      onOptions={() => openSheet("solitario")}
    />
  {/if}
</div>

{#if page.state.sheet === "solitario"}
  <NewGame
    options={game.options}
    onDeal={deal}
    onClose={closeSheets}
    onRestart={game.count && !game.won ? restart : undefined}
  />
{/if}

<style>
  /* The floor around the felt (docs/table-design.md, Scenery). */
  .scene {
    background:
      radial-gradient(ellipse 75% 70% at 50% 42%, transparent 30%, rgb(6 3 1 / 0.92)),
      linear-gradient(rgb(0 0 0 / 0.5), rgb(0 0 0 / 0.5)),
      url("/ui/wood-grain.webp") 0 0 / 34rem,
      #2a1d14;
  }
  .felt {
    overflow: clip;
    touch-action: none;
  }
  .rim {
    border-radius: 1.75rem;
    outline: 1px solid rgb(214 170 90 / 0.35);
  }
  .slot,
  .playing,
  .stock,
  .lit {
    position: absolute;
    top: 0;
    left: 0;
    border-radius: 6px;
  }
  .slot {
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1.5px solid rgb(255 255 255 / 0.22);
    background: rgb(0 0 0 / 0.12);
  }
  .playing {
    transition: transform calc(0.4s * var(--pace)) cubic-bezier(0.2, 0.7, 0.3, 1);
    filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.45));
    cursor: default;
    outline-offset: 1px;
  }
  .playing.playable {
    cursor: grab;
  }
  .playing.held {
    transition: none;
    cursor: grabbing;
    filter: drop-shadow(0 8px 10px rgb(0 0 0 / 0.5));
  }
  .playing:focus-visible,
  .stock:focus-visible {
    outline: 3px solid #fde68a;
  }
  .playing.hinted::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 6px;
    box-shadow: 0 0 0 3px #6ee7b7;
  }
  .index {
    position: absolute;
    top: 1px;
    left: 1px;
    right: 1px;
    display: flex;
    align-items: center;
    gap: 0.2em;
    padding-left: 0.3em;
    border-radius: 5px 5px 0 0;
    background: #f7f1e3;
    line-height: 1;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
  }
  .corner {
    position: absolute;
    top: 1px;
    left: 1px;
    padding: 0.08em 0.12em 0.08em 0.2em;
    border-radius: 5px 0 5px 0;
    background: #f7f1e3;
    line-height: 1;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
  }
  .index img {
    height: 0.95em;
    width: auto;
  }
  .suit-espada {
    color: #1d3f7f;
  }
  .suit-basto {
    color: #1f6b34;
  }
  .suit-oro {
    color: #8a5a00;
  }
  .suit-copa {
    color: #a11d17;
  }
  .stock {
    z-index: 150;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 6%;
    color: #fef3c7;
  }
  .stock:has(:global(svg)) {
    align-items: center;
    padding: 0;
  }
  .lit {
    z-index: 250;
    pointer-events: none;
    box-shadow:
      0 0 0 3px #6ee7b7,
      0 0 18px 2px rgb(110 231 183 / 0.5);
  }
  .lit.soft {
    box-shadow: 0 0 0 2px rgb(253 230 138 / 0.9);
  }
  .refused {
    animation: refused 0.25s ease-in-out;
  }
  @keyframes refused {
    25% {
      transform: translateX(-4%);
    }
    75% {
      transform: translateX(4%);
    }
  }
  /* The keys are for a computer: a touch screen has none. */
  @media (pointer: coarse), (max-height: 560px) {
    .keys {
      display: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .playing {
      transition: none;
    }
    .refused {
      animation: none;
    }
  }
</style>
