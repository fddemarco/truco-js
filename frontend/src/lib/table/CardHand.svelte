<script lang="ts" generics="C extends { number: number; suit: string }">
  import type { Snippet } from "svelte";
  import { droppedOnFelt, PRESS_SLOP_PX } from "$lib/controls";
  import Key from "./Key.svelte";
  import { spotOf } from "./flights";

  /**
   * The player's own hand at a card table (CardTable), as wide as its room: the cards overlap as
   * much as they need to. A tap is the game's (`onTap`), and so is a card let go over the felt
   * (`onDrop`); let go along the hand, it takes that place in it (`onMove`).
   */
  interface Props {
    /** In groups: those of more than one are joined by a line. */
    groups: readonly { cards: readonly C[]; joined?: boolean }[];
    label: string;
    nameOf: (card: C) => string;
    keyOf: (card: C) => string;
    /** Whether a card does something now. */
    usable: (card: C) => boolean;
    selected: C | null;
    onTap: (card: C) => void;
    onDrop: (card: C) => void;
    onMove?: (card: C, to: number) => void;
    /** Marks a card: the lessons' hint, the one just drawn. */
    ring?: (card: C) => string;
    face: Snippet<[C]>;
    badge?: Snippet<[C]>;
    /** Numbers them, on a computer. */
    numbered?: boolean;
  }
  let {
    groups,
    label,
    nameOf,
    keyOf,
    usable,
    selected,
    onTap,
    onDrop,
    onMove,
    ring = () => "",
    face,
    badge,
    numbered = true,
  }: Props = $props();

  const GAP = 0.3; // between groups, in steps
  const places = $derived.by(() => {
    let at = 0;
    return groups.flatMap((group, g) =>
      group.cards.map((card, i) => {
        if (i || g) at += i ? 1 : 1 + GAP;
        return { card, at, key: keyOf(card) };
      }),
    );
  });
  const span = $derived(places.at(-1)?.at ?? 0);
  /** The line under each joined group: from its first card's place to its last one's. */
  const lines = $derived(
    groups
      .filter((g) => g.joined && g.cards.length)
      .map((g) => {
        const of = (card: C) => places.find((p) => p.card === card)!.at;
        return { from: of(g.cards[0]), to: of(g.cards.at(-1)!) };
      }),
  );

  let hand = $state<HTMLElement>();
  let drag = $state.raw<{ key: string; dx: number; dy: number; over: boolean } | null>(null);
  let press: { id: number; key: string; x: number; y: number; height: number } | null = null;

  function down(e: PointerEvent, card: C) {
    if (e.button > 0 || !(usable(card) || onMove)) return;
    const el = e.currentTarget as HTMLElement;
    press = {
      id: e.pointerId,
      key: keyOf(card),
      x: e.clientX,
      y: e.clientY,
      height: el.offsetHeight,
    };
    el.setPointerCapture?.(e.pointerId);
  }
  function move(e: PointerEvent, card: C) {
    if (e.pointerId !== press?.id) return;
    const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
    if (!drag && Math.hypot(dx, dy) <= PRESS_SLOP_PX) return;
    drag = { key: press.key, dx, dy, over: usable(card) && droppedOnFelt(dy, press.height) };
  }
  function up(e: PointerEvent, card: C) {
    if (e.pointerId !== press?.id) return;
    const dragged = drag;
    reset();
    if (!dragged) tap(card);
    else if (dragged.over) onDrop(card);
    else if (onMove) {
      const to = placeAt(e.clientX);
      if (to !== places.findIndex((p) => p.key === keyOf(card))) onMove(card, to);
    }
  }
  const reset = () => ([drag, press] = [null, null]);
  const tap = (card: C) => usable(card) && onTap(card);

  /** The place in the hand nearest to a point across the screen. */
  function placeAt(x: number): number {
    const all = [...(hand?.querySelectorAll<HTMLElement>("[data-place]") ?? [])];
    const lefts = all.map((el) => hand!.getBoundingClientRect().left + el.offsetLeft);
    const far = lefts.map((left, i) => Math.abs(left + all[i].offsetWidth / 2 - x));
    return far.indexOf(Math.min(...far));
  }

  // A hand that changes (a card played, a new deal) lets go of whatever was held.
  $effect(() => {
    void places.map((p) => p.key).join();
    reset();
  });
</script>

<div
  class="hand lively"
  style="--span: {span}"
  role="group"
  aria-label={label}
  bind:this={hand}
  data-testid="my-hand"
>
  {#each lines as { from, to } (from)}
    <span class="joined" style="--at: {from}; --to: {to}" data-testid="juego"></span>
  {/each}
  {#each places as { card, at, key }, i (key)}
    {@const on = selected !== null && keyOf(selected) === key}
    {@const held = drag?.key === key ? drag : null}
    <button
      type="button"
      class="slot {ring(card)}"
      class:usable={usable(card)}
      class:dim={!usable(card) && !onMove}
      class:on
      class:held
      class:armed={held?.over}
      style="--at: {at}; z-index: {held ? 30 : i}; {held
        ? `--dx: ${held.dx}px; --dy: ${held.dy}px`
        : ''}"
      disabled={!usable(card) && !onMove}
      aria-pressed={on}
      aria-label={nameOf(card)}
      data-place
      data-spot={spotOf(key)}
      onpointerdown={(e) => down(e, card)}
      onpointermove={(e) => move(e, card)}
      onpointerup={(e) => up(e, card)}
      onpointercancel={reset}
      onclick={(e) => e.detail === 0 && tap(card)}
      oncontextmenu={(e) => e.preventDefault()}
    >
      <span class="pointer-events-none block">{@render face(card)}</span>
      {@render badge?.(card)}
      {#if numbered && usable(card) && i < 9}<Key k={String(i + 1)} />{/if}
    </button>
  {/each}
</div>

<style>
  .hand {
    --gap: min(calc(var(--card) * 1.06), calc((100% - var(--card)) / max(var(--span), 1)));
    position: relative;
    width: 100%;
    height: calc(var(--card) * 1.55);
  }
  .slot,
  .joined {
    position: absolute;
    left: calc(50% - (var(--card) + var(--span) * var(--gap)) / 2 + var(--at) * var(--gap));
  }
  .slot {
    top: 0;
    width: var(--card);
    border-radius: 4% / 2.7%;
    touch-action: none;
    -webkit-touch-callout: none;
    transition:
      left 0.25s ease-out,
      transform 0.15s ease-out;
  }
  .slot.usable {
    cursor: grab;
  }
  .slot.dim {
    filter: brightness(0.8);
  }
  .slot.usable:is(:hover, :focus-visible) {
    transform: translateY(-5%);
  }
  .slot.on {
    transform: translateY(-13%);
    box-shadow: 0 0 0 4px var(--table-accent-lit);
  }
  .slot.held {
    cursor: grabbing;
    transition: none;
    transform: translate(var(--dx), var(--dy)) scale(1.05);
  }
  .slot.armed {
    box-shadow:
      0 0 0 3px var(--table-accent),
      0 0 26px 6px color-mix(in srgb, var(--table-accent) 70%, transparent);
  }
  .joined {
    bottom: -0.35rem;
    width: calc(var(--card) + (var(--to) - var(--at)) * var(--gap));
    height: 3px;
    border-radius: 3px;
    background: var(--table-accent-lit);
    opacity: 0.75;
  }
  @media (prefers-reduced-motion: reduce) {
    .slot {
      transition: none;
    }
  }
</style>
