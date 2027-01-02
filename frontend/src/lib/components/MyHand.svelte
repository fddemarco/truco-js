<script lang="ts">
  import type { CardModel } from "$lib/api/client";
  import { cardName } from "$lib/cardText";
  import { type Suit } from "$lib/cards";
  import { droppedOnFelt, PRESS_SLOP_PX } from "$lib/controls";
  import { cardKeys, fanLayout, fanWidth } from "$lib/game";
  import { cssLength, type Length } from "$lib/view";
  import PlayingCard from "./PlayingCard.svelte";

  /**
   * The viewer's own hand, the same on a phone and a computer. A click or a tap plays a card,
   * like every other move; or, as in every digital card game, drag it up onto the felt and let
   * go there (anywhere else, it goes back). Keyboard: Tab to a card, Enter or Space; at the
   * table the card keys play them too.
   */
  interface Props {
    cards: CardModel[];
    /** Card width: px, or a CSS length (the table sizes cards from its room). */
    width: Length;
    playable?: (card: CardModel) => boolean;
    /** Whoever plays a whole team: whether this hand is the one due to play. The others are
     * dark, and it is bright whatever it can do. Unset: each card is bright when it can be played. */
    due?: boolean;
    onPlay?: (card: CardModel) => void;
    /** The key on each card, in order (a computer). */
    keyLabels?: string[];
    label?: string;
  }

  let {
    cards,
    width,
    playable = () => false,
    due,
    onPlay,
    keyLabels = [],
    label,
  }: Props = $props();

  const n = $derived(cards.length);
  const keys = $derived(cardKeys(cards));
  const layout = $derived(fanLayout(n, true));
  // Every size below is in card widths (--w), so the hand follows a CSS length. A card's
  // height in px (how far a drag must go to reach the felt) is measured from the hand; until
  // it is laid out, a desktop card's (88 px wide).
  const w = $derived(cssLength(width));
  let handHeight = $state(0);
  const height = $derived(
    typeof width === "number" ? width * 1.55 : ((handHeight || 88 * 1.85) * 1.55) / 1.85,
  );

  // The card being dragged, by position, and the press it started from.
  let drag = $state<{ i: number; dx: number; dy: number } | null>(null);
  let press: { id: number; i: number; x: number; y: number } | null = null;

  /** How bright a card is. */
  function light(can: boolean): string {
    if (can || due) return "";
    return due === false ? "brightness-50" : "brightness-75";
  }

  function play(i: number) {
    const c = cards[i];
    if (c && playable(c)) onPlay?.(c);
  }
  function reset() {
    drag = null;
    press = null;
  }

  function down(e: PointerEvent, i: number) {
    if (e.button > 0 || !playable(cards[i])) return;
    press = { id: e.pointerId, i, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!drag && Math.hypot(dx, dy) <= PRESS_SLOP_PX) return;
    // Moving turns the press into a drag: only dropping on the felt plays it now.
    drag = { i: press.i, dx, dy };
  }
  function up(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    const { i } = press;
    const dragged = drag;
    reset();
    if (dragged) {
      if (droppedOnFelt(dragged.dy, height)) play(i);
    } else play(i);
  }
  function click(e: MouseEvent, i: number) {
    // A click with no pointer press behind it (Enter, Space, a screen reader) plays the card;
    // a pointer's press already played it on release.
    if (e.detail === 0) play(i);
  }
  // A hand that changes (a card played, a new deal) drops whatever was held.
  $effect(() => {
    void keys.join();
    reset();
  });
</script>

{#if n > 0}
  <div
    class="hand lively relative select-none"
    style="--w: {w}; width: calc({fanWidth(n, true)} * var(--w)); height: calc(1.85 * var(--w))"
    bind:clientHeight={handHeight}
    role="group"
    aria-label={label}
    data-testid="my-cards"
  >
    {#each layout as pos, i (keys[i])}
      {@const card = cards[i]}
      {@const can = playable(card)}
      {@const dragging = drag?.i === i}
      {@const armed = dragging && droppedOnFelt(drag?.dy ?? 0, height)}
      <button
        type="button"
        class="slot absolute top-0 rounded-[4%/2.7%] {can ? 'playable' : ''} {light(can)} {dragging
          ? 'dragging'
          : ''} {armed ? 'armed' : ''}"
        style="left: calc({pos.x} * var(--w)); --lift: calc({pos.lift +
          0.2} * var(--w)); --rot: {pos.rotate}deg; z-index: {dragging ? 20 : i}; {dragging
          ? `--dx: ${drag?.dx}px; --dy: ${drag?.dy}px`
          : ''}"
        disabled={!can}
        aria-label={cardName(card.number, card.suit as Suit)}
        aria-keyshortcuts={keyLabels[i] || undefined}
        data-testid="hand-card"
        onpointerdown={(e) => down(e, i)}
        onpointermove={move}
        onpointerup={up}
        onpointercancel={reset}
        onclick={(e) => click(e, i)}
        oncontextmenu={(e) => e.preventDefault()}
      >
        <PlayingCard
          number={card.number}
          suit={card.suit as Suit}
          class="pointer-events-none shadow-lg"
          style="width: var(--w)"
        />
        {#if keyLabels[i]}
          <kbd
            class="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded bg-slate-950/80 px-1.5 font-mono text-[0.6rem] text-white/80"
            >{keyLabels[i]}</kbd
          >
        {/if}
      </button>
    {/each}
  </div>
{:else}
  <!-- No cards left (the end of the hand): keep the hand's room, so the table doesn't move. -->
  <div
    style="--w: {w}; height: calc(1.85 * var(--w))"
    aria-hidden="true"
    data-testid="empty-hand"
  ></div>
{/if}

<style>
  .slot {
    touch-action: none;
    -webkit-touch-callout: none;
    transform: translateY(var(--lift)) rotate(var(--rot));
    transition:
      left 0.25s ease-out,
      transform 0.15s ease-out,
      filter 0.2s ease-out,
      box-shadow 0.15s ease-out;
  }
  .slot.playable {
    cursor: grab;
    box-shadow: 0 8px 18px rgb(0 0 0 / 0.35);
  }
  /* Pointed at or focused: the card rises, straight, to be read and played. */
  .slot.playable:hover,
  .slot.playable:focus-visible {
    transform: translateY(calc(var(--lift) - 18%)) rotate(0deg);
  }
  .slot.dragging {
    cursor: grabbing;
    transition: box-shadow 0.15s ease-out;
    transform: translate(var(--dx), var(--dy)) rotate(0deg) scale(1.05);
  }
  /* Over the felt: letting go plays it. */
  .slot.armed {
    box-shadow:
      0 0 0 3px #fbbf24,
      0 0 26px 6px rgb(251 191 36 / 0.7);
  }
  @media (prefers-reduced-motion: reduce) {
    .slot {
      transition: none;
    }
  }
</style>
