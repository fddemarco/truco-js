<script lang="ts">
  import type { CardModel } from "$lib/api/client";
  import { cardName, type Suit } from "$lib/cards";
  import { clampIndex, swipeSteps, TapTracker } from "$lib/controls";
  import { cardKeys, fanLayout, fanWidth } from "$lib/game";
  import { t } from "$lib/i18n.svelte";
  import { cssLength, type Length } from "$lib/view";
  import EffectCard from "./party/EffectCard.svelte";

  /**
   * The viewer's hand on a touch screen. Swipe across it to pick a card (the picked one rises),
   * tap a card to pick it, double tap the picked card to play it. Keyboard: arrows pick, Enter
   * plays.
   */
  interface Props {
    cards: CardModel[];
    /** Card width: px, or a CSS length (the table sizes cards from its room). */
    width: Length;
    playable?: (card: CardModel) => boolean;
    onPlay?: (card: CardModel) => void;
    label?: string;
    /** Say how to play a card (the viewer's move). */
    showHint?: boolean;
  }

  let { cards, width, playable = () => false, onPlay, label, showHint = false }: Props = $props();

  const keyOf = (c: CardModel) => `${c.number}-${c.suit}`;
  const n = $derived(cards.length);
  const keys = $derived(cardKeys(cards));
  const layout = $derived(fanLayout(n, true));
  // Every size below is in card widths (--w), so the hand follows a CSS length.
  const w = $derived(cssLength(width));

  // The picked card, by identity so it survives a card leaving the hand.
  let pickedKey = $state<string | null>(null);
  const picked = $derived.by(() => {
    const i = cards.findIndex((c) => keyOf(c) === pickedKey);
    if (i >= 0) return i;
    // Nothing picked yet: the first card that can be played, else the middle.
    const first = cards.findIndex((c) => playable(c));
    return first >= 0 ? first : Math.floor((n - 1) / 2);
  });
  function pick(i: number) {
    const c = cards[clampIndex(i, n)];
    if (c) pickedKey = keyOf(c);
  }

  const taps = new TapTracker();
  let drag: { id: number; x0: number; from: number; moved: boolean; card: number | null } | null =
    null;

  function cardIndexAt(target: EventTarget | null): number | null {
    const el = target instanceof Element ? target.closest<HTMLElement>("[data-index]") : null;
    return el ? Number(el.dataset.index) : null;
  }

  function down(e: PointerEvent) {
    if (e.button > 0) return;
    drag = {
      id: e.pointerId,
      x0: e.clientX,
      from: picked,
      moved: false,
      card: cardIndexAt(e.target),
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    const steps = swipeSteps(e.clientX - drag.x0);
    if (Math.abs(e.clientX - drag.x0) > 10) drag.moved = true;
    if (drag.moved) pick(drag.from + steps);
  }
  function up(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    const { moved, card } = drag;
    drag = null;
    if (moved) {
      taps.reset();
      return;
    }
    if (card === null) return;
    const c = cards[card];
    if (!c) return;
    if (card !== picked) {
      // A tap on another card picks it; the next tap on it can play it.
      pick(card);
      taps.reset();
      taps.tap(keyOf(c), e.timeStamp || Date.now());
      return;
    }
    if (taps.tap(keyOf(c), e.timeStamp || Date.now()) && playable(c)) onPlay?.(c);
  }
  function keydown(e: KeyboardEvent) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      pick(picked + (e.key === "ArrowLeft" ? -1 : 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const c = cards[picked];
      if (c && playable(c)) onPlay?.(c);
    }
  }
</script>

{#if n > 0}
  <div class="flex flex-col items-center gap-1">
    <div
      class="hand relative touch-none select-none"
      style="--w: {w}; width: calc({fanWidth(n, true)} * var(--w)); height: calc(1.95 * var(--w))"
      role="listbox"
      tabindex="0"
      aria-label={label}
      aria-activedescendant="hand-card-{picked}"
      data-testid="swipe-hand"
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={() => (drag = null)}
      onkeydown={keydown}
    >
      {#each layout as pos, i (keys[i])}
        {@const card = cards[i]}
        {@const can = playable(card)}
        {@const on = i === picked}
        <div
          id="hand-card-{i}"
          class="slot absolute top-0 rounded-[4%/2.7%] {can ? 'playable' : 'opacity-70'} {on
            ? 'picked'
            : ''}"
          style="left: calc({pos.x} * var(--w)); --lift: calc({pos.lift +
            0.3} * var(--w)); --rot: {pos.rotate}deg; z-index: {on ? 10 : i}"
          role="option"
          aria-selected={on}
          aria-disabled={!can}
          aria-label={cardName(card.number, card.suit as Suit)}
          data-index={i}
          data-testid="hand-card"
        >
          <EffectCard {card} width="var(--w)" class="pointer-events-none shadow-lg" />
        </div>
      {/each}
    </div>
    <!-- The hint's line stays when it hides, so the table above doesn't move every turn. -->
    <p
      class="text-[0.65rem] font-semibold text-white/70 {showHint ? '' : 'invisible'}"
      aria-hidden={!showHint}
      data-testid={showHint ? "hand-hint" : null}
    >
      {t("touch.handHint")}
    </p>
  </div>
{:else}
  <!-- No cards left (the end of the mano): keep the hand's room, so the table doesn't grow. -->
  <div class="flex flex-col items-center gap-1" aria-hidden="true" data-testid="empty-hand">
    <div style="--w: {w}; height: calc(1.95 * var(--w))"></div>
    <p class="invisible text-[0.65rem] font-semibold">{t("touch.handHint")}</p>
  </div>
{/if}

<style>
  .slot {
    transform: translateY(var(--lift)) rotate(var(--rot));
    transition:
      left 0.25s ease-out,
      transform 0.18s ease-out,
      box-shadow 0.18s ease-out;
  }
  .slot.playable {
    box-shadow: 0 0 0 2px rgb(52 211 153 / 0.6);
  }
  .slot.picked {
    transform: translateY(0) rotate(0deg) scale(1.12);
  }
  .slot.picked.playable {
    box-shadow:
      0 0 0 3px #34d399,
      0 0 22px 4px rgb(52 211 153 / 0.55),
      0 10px 22px rgb(0 0 0 / 0.45);
  }
  @media (prefers-reduced-motion: reduce) {
    .slot {
      transition: none;
    }
  }
</style>
