<script lang="ts">
  import type { CardModel } from "$lib/api/client";
  import { cardName, type Suit } from "$lib/cards";
  import { droppedOnFelt, Hold, holdMs, PRESS_SLOP_PX } from "$lib/controls";
  import { cardKeys, fanLayout, fanWidth } from "$lib/game";
  import { profile } from "$lib/profile.svelte";
  import { cssLength, type Length } from "$lib/view";
  import EffectCard from "./party/EffectCard.svelte";

  /**
   * The viewer's own hand, the same on a phone and a computer. A card is played like every
   * other move: press and hold it until it fills (let go early to keep it), or, as in every
   * digital card game, drag it up onto the felt and let go there (anywhere else, it goes back).
   * With one-touch confirmation a click or tap plays it. Keyboard: Tab to a card, hold Enter
   * or Space; at the table the card keys are held the same way (`pressing` shows the fill).
   */
  interface Props {
    cards: CardModel[];
    /** Card width: px, or a CSS length (the table sizes cards from its room). */
    width: Length;
    playable?: (card: CardModel) => boolean;
    onPlay?: (card: CardModel) => void;
    /** The card whose key is held at the table: it fills. */
    pressing?: CardModel | null;
    /** The key on each card, in order (a computer). */
    keyLabels?: string[];
    label?: string;
  }

  let {
    cards,
    width,
    playable = () => false,
    onPlay,
    pressing = null,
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
  const ms = $derived(holdMs(profile.confirm));

  // The card held (filling) and the one being dragged, by position.
  let held = $state<number | null>(null);
  let drag = $state<{ i: number; dx: number; dy: number } | null>(null);
  let press: { id: number; i: number; x: number; y: number } | null = null;
  const hold = new Hold<number>((i) => {
    held = null;
    press = null;
    play(i);
  });

  function play(i: number) {
    const c = cards[i];
    if (c && playable(c)) onPlay?.(c);
  }
  function reset() {
    hold.cancel();
    held = null;
    drag = null;
    press = null;
  }

  function down(e: PointerEvent, i: number) {
    if (e.button > 0 || !playable(cards[i])) return;
    press = { id: e.pointerId, i, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    if (ms > 0) {
      held = i;
      hold.start(i, ms);
    }
  }
  function move(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!drag && Math.hypot(dx, dy) <= PRESS_SLOP_PX) return;
    // Moving turns the press into a drag: only dropping on the felt plays it now.
    hold.cancel();
    held = null;
    drag = { i: press.i, dx, dy };
  }
  function up(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    const { i } = press;
    const dragged = drag;
    reset();
    if (dragged) {
      if (droppedOnFelt(dragged.dy, height)) play(i);
    } else if (ms === 0) play(i);
  }

  function keydown(e: KeyboardEvent, i: number) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat || !playable(cards[i])) return;
    held = ms > 0 ? i : null;
    hold.start(i, ms);
  }
  function keyup(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") reset();
  }
  function click(e: MouseEvent, i: number) {
    // A screen reader's click has no press behind it: it plays the card.
    if (e.detail === 0 && held === null) play(i);
  }

  const same = (a: CardModel | null, b: CardModel) =>
    !!a && a.number === b.number && a.suit === b.suit;
  // A hand that changes (a card played, a new deal) drops whatever was held.
  $effect(() => {
    void keys.join();
    reset();
  });
</script>

{#if n > 0}
  <div
    class="hand relative select-none"
    style="--w: {w}; width: calc({fanWidth(
      n,
      true,
    )} * var(--w)); height: calc(1.85 * var(--w)); --hold: {ms}ms"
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
        class="slot absolute top-0 rounded-[4%/2.7%] {can ? 'playable' : 'brightness-75'} {dragging
          ? 'dragging'
          : ''} {armed ? 'armed' : ''}"
        style="left: calc({pos.x} * var(--w)); --lift: calc({pos.lift +
          0.2} * var(--w)); --rot: {pos.rotate}deg; z-index: {dragging ? 20 : i}; {dragging
          ? `--dx: ${drag?.dx}px; --dy: ${drag?.dy}px`
          : ''}"
        disabled={!can}
        aria-label={cardName(card.number, card.suit as Suit)}
        aria-keyshortcuts={keyLabels[i] || undefined}
        data-holding={held === i || same(pressing, card) || undefined}
        data-testid="hand-card"
        onpointerdown={(e) => down(e, i)}
        onpointermove={move}
        onpointerup={up}
        onpointercancel={reset}
        onkeydown={(e) => keydown(e, i)}
        onkeyup={keyup}
        onblur={() => held === i && reset()}
        onclick={(e) => click(e, i)}
        oncontextmenu={(e) => e.preventDefault()}
      >
        <EffectCard {card} width="var(--w)" class="pointer-events-none shadow-lg" />
        <span class="fill pointer-events-none" aria-hidden="true"></span>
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
  <!-- No cards left (the end of the mano): keep the hand's room, so the table doesn't move. -->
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
      box-shadow 0.15s ease-out;
  }
  .slot.playable {
    cursor: grab;
    box-shadow:
      0 0 0 3px #34d399,
      0 8px 18px rgb(0 0 0 / 0.35);
  }
  /* Pointed at, focused or held: the card rises, straight, to be read and played. */
  .slot.playable:hover,
  .slot.playable:focus-visible,
  .slot[data-holding] {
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
  .fill {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: rgb(255 255 255 / 0.4);
    transform: scaleY(0);
    transform-origin: bottom;
  }
  .slot[data-holding] .fill {
    animation: fill var(--hold) linear both;
  }
  @keyframes fill {
    to {
      transform: scaleY(1);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .slot {
      transition: none;
    }
  }
</style>
