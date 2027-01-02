<script lang="ts" generics="S extends TableSeatView & { cards: number }">
  import type { Snippet } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import Hand from "$lib/components/Hand.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import type { Guide } from "$lib/guide/guide";
  import { t } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import type { Flight, Flights } from "./flights";
  import FlyingCards from "./Flights.svelte";
  import TableMenu from "./TableMenu.svelte";
  import type { TableSeatView } from "./types";

  /**
   * The table of a card game with a hand and a felt (docs/adr/2027-01-01-a-card-table-of-the-kit.md):
   * the score on top, the other players, the felt, and the player's own part under it: what to do,
   * the actions and the hand. Each part has a size that depends only on the screen, so nothing that
   * happens in the game moves the felt or a button. Lying down, a phone has the players at its left
   * and the actions at its right.
   */
  interface Props {
    view: { id: string; game: string; finished?: boolean };
    home: string;
    guide: Guide;
    rules: string;
    /** Whoever isn't the player, in turn order. */
    others: readonly S[];
    /** Whether the player has a hand here: a spectator has only the felt. */
    playing: boolean;
    turn: number | null;
    dealer: number | null;
    dealerLabel: string;
    thinking: number | null;
    /** What just happened, over the felt; `loud`, something to remember. */
    line: string | null;
    loud?: boolean;
    flights?: Flights | null;
    score: Snippet;
    note?: Snippet<[S]>;
    /** A player's cards, when they are seen. */
    cards?: Snippet<[S]>;
    felt: Snippet;
    prompt: Snippet;
    actions: Snippet;
    hand: Snippet;
    flying?: Snippet<[Flight]>;
    children?: Snippet;
  }
  let {
    view,
    home,
    guide,
    rules,
    others,
    playing,
    turn,
    dealer,
    dealerLabel,
    thinking,
    line,
    loud = false,
    flights = null,
    score,
    note,
    cards,
    felt,
    prompt,
    actions,
    hand,
    flying,
    children,
  }: Props = $props();

  let scene = $state<HTMLElement>();
</script>

<div
  class="scene theme-table table-panel fixed inset-0 z-30 text-amber-50 select-none"
  class:watching={!playing}
  bind:this={scene}
>
  <MascotFloor game={view.game} gameId={view.id} over={view.finished} />

  <header class="top">
    <TableMenu {home} {guide} {rules} />
    <div class="score" data-testid="score">{@render score()}</div>
    <ScreenButton class="table-corner" />
  </header>

  <section class="seats">
    {#each others as s (s.seat)}
      <div class="seat" class:turn={turn === s.seat} data-testid="seat-{s.seat}">
        <div class="flex items-center justify-center gap-1">
          <div class="relative shrink-0" data-spot="seat-{s.seat}">
            <Avatar character={s.character} label={s.name} class="w-11" />
            {#if dealer === s.seat}<span class="dealer">{dealerLabel}</span>{/if}
          </div>
          <div class="held">
            {#if cards}{@render cards(s)}{:else if s.cards}<Hand
                cards={s.cards}
                width={17}
                label={s.name}
              />{/if}
          </div>
        </div>
        <span class="w-full truncate text-center text-xs leading-4 font-semibold"
          >{s.name}{#if thinking === s.seat}<span class="motion-safe:animate-pulse">
              …</span
            >{/if}</span
        >
        <span class="h-4 text-[0.7rem] leading-4 text-amber-200">{@render note?.(s)}</span>
      </div>
    {/each}
  </section>

  <section class="felt felt-inset" class:loud data-solid data-spot="felt" data-testid="table">
    {@render felt()}
    <p class="line" class:loud role="status" aria-live="polite">{line ?? ""}</p>
  </section>

  {#if playing}
    <div class="prompt">{@render prompt()}</div>
    <div class="actions" data-testid="actions">{@render actions()}</div>
    <div class="mine">{@render hand()}</div>
  {/if}

  {@render children?.()}
  <FlyingCards {flights} {scene} face={flying} />
</div>

<style>
  .scene {
    --card: clamp(3.4rem, min(21vw, 14.5dvh), 6.25rem);
    --top: 3rem;
    --seats: 5.75rem;
    --prompt: 1.75rem;
    --actions: 3rem;
    --mine: calc(var(--card) * 1.55 + 1.75rem);
    display: grid;
    grid-template:
      "top" var(--top)
      "seats" var(--seats)
      "felt" minmax(0, 1fr)
      "prompt" var(--prompt)
      "actions" var(--actions)
      "mine" var(--mine) / minmax(0, 1fr);
    gap: 0.35rem;
    justify-items: center;
    overflow: clip;
    padding: max(0.5rem, env(safe-area-inset-top)) max(0.5rem, env(safe-area-inset-right))
      max(0.4rem, env(safe-area-inset-bottom)) max(0.5rem, env(safe-area-inset-left));
  }
  .scene.watching {
    grid-template-rows: var(--top) var(--seats) minmax(0, 1fr) 0 0 0;
  }
  .top {
    grid-area: top;
    display: flex;
    width: 100%;
    gap: 0.4rem;
  }
  .score {
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    height: 2.75rem;
  }
  .seats {
    grid-area: seats;
    display: flex;
    width: 100%;
    max-width: 56rem;
    justify-content: space-around;
    gap: 0.25rem;
  }
  .seat {
    display: flex;
    min-width: 0;
    max-width: 11rem;
    flex: 1 1 0;
    flex-direction: column;
    align-items: center;
    border-radius: 0.9rem;
    padding: 0.2rem 0.25rem;
  }
  .seat.turn {
    background: color-mix(in srgb, var(--table-accent-lit) 20%, transparent);
    box-shadow: 0 0 0 2px var(--table-accent-lit);
  }
  .held {
    display: flex;
    height: 2.75rem;
    min-width: 2rem;
    align-items: center;
  }
  .dealer {
    position: absolute;
    right: -0.4rem;
    bottom: -0.15rem;
    border-radius: 999px;
    background: var(--table-accent);
    padding: 0 0.35rem;
    color: var(--table-on-accent);
    font-size: 0.65rem;
    font-weight: 700;
  }
  .felt {
    grid-area: felt;
    position: relative;
    width: 100%;
    max-width: 64rem;
    min-height: 0;
    border-radius: 2rem;
  }
  .felt.loud {
    animation: flash calc(1.4s * var(--pace, 0.5)) ease-out;
  }
  @keyframes flash {
    40% {
      box-shadow: inset 0 0 60px 12px color-mix(in srgb, var(--table-accent-lit) 70%, transparent);
    }
  }
  .line {
    position: absolute;
    bottom: 0.4rem;
    left: 50%;
    z-index: 5;
    width: max-content;
    max-width: calc(100% - 1rem);
    border-radius: 0.9rem;
    background: var(--table-plate);
    padding: 0.15rem 0.8rem;
    text-align: center;
    text-wrap: balance;
    font-size: 0.85rem;
    font-weight: 600;
    line-height: 1.25;
    transform: translateX(-50%);
    pointer-events: none;
  }
  .line:empty {
    visibility: hidden;
  }
  .line.loud {
    color: var(--table-accent-lit);
    font-size: 1.05rem;
  }
  .prompt {
    grid-area: prompt;
    display: grid;
    width: 100%;
    place-items: center;
    overflow: hidden;
    text-align: center;
    font-size: 0.9rem;
    line-height: 1.15;
  }
  .actions {
    grid-area: actions;
    display: flex;
    width: 100%;
    max-width: 30rem;
    gap: 0.4rem;
  }
  .actions :global(.tool) {
    position: relative;
    display: flex;
    min-width: 0;
    flex: 1 1 0;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 1px solid color-mix(in srgb, var(--table-line) 22%, transparent);
    border-radius: 0.9rem;
    background: var(--table-tool);
    padding: 0 0.4rem;
    text-align: center;
    font-size: 1rem;
    font-weight: 800;
    line-height: 1.15;
  }
  .actions :global(.tool small) {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.75rem;
    font-weight: 600;
  }
  .actions :global(.tool:hover:not(:disabled)) {
    background: var(--table-tool-lit);
  }
  .actions :global(.tool.main:not(:disabled)) {
    border-color: var(--table-accent-deep);
    background: var(--table-accent);
    color: var(--table-on-accent);
  }
  .actions :global(.tool:focus-visible) {
    outline: 2px solid var(--table-line);
    outline-offset: 2px;
  }
  .actions :global(.tool:disabled) {
    filter: grayscale(1);
    opacity: 0.5;
  }
  .mine {
    grid-area: mine;
    align-self: end;
    width: 100%;
    max-width: 48rem;
    height: calc(var(--card) * 1.55 + 0.6rem);
  }
  @media (min-width: 768px) and (min-height: 501px) {
    .scene {
      --seats: 6rem;
    }
    .line {
      font-size: 1rem;
    }
    .prompt {
      font-size: 1rem;
    }
  }
  /* A phone lying down: the players at the left and the actions at the right. */
  @media (max-height: 500px) and (orientation: landscape) {
    .scene {
      --card: clamp(3.2rem, 17dvh, 5rem);
      --mine: calc(var(--card) * 1.55 + 1.1rem);
      grid-template:
        "top top top" var(--top)
        "seats felt prompt" minmax(0, 1fr)
        "seats mine actions" var(--mine) / 8rem minmax(0, 1fr) 9rem;
    }
    .scene.watching {
      grid-template:
        "top top" var(--top)
        "seats felt" minmax(0, 1fr) / 8rem minmax(0, 1fr);
    }
    .seats {
      flex-direction: column;
      justify-content: center;
    }
    .seat {
      flex: none;
      width: 100%;
    }
    .actions {
      flex-direction: column;
    }
    .felt {
      border-radius: 1.4rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .felt.loud {
      animation: none;
    }
  }
</style>
