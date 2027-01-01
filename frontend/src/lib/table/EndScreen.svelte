<script lang="ts">
  import type { Snippet } from "svelte";
  import { cardBack } from "$lib/cardBack";
  import { suitSrc, type Suit } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { newGame, tableExit } from "./exit";

  /**
   * The end of a game, the same in all of them: whether you won, the score, where to go next and
   * what happened. A win rains gold (the suits, or confetti where there are no cards) and a loss,
   * cards face down. What goes inside is each game's: truco's `GameOver`, the others' `Summary`.
   */
  interface Props {
    view: { id: string; game: string };
    /** neutral: nobody won, or a spectator looks. */
    outcome: "win" | "lose" | "neutral";
    title: string;
    /** Whether the game is played with cards, for what rains. */
    cards?: boolean;
    /** The second button; the first is another game. */
    home?: { href: string; label: string };
    score: Snippet;
    /** Other buttons, for a game that doesn't start at a table of its own. */
    nav?: Snippet;
    children?: Snippet;
  }
  let { view, outcome, title, cards = true, home, score, nav, children }: Props = $props();
  const exit = tableExit();

  const SUITS: Suit[] = ["espada", "basto", "oro", "copa"];
  const pieces = Array.from({ length: 18 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: (i * 173) % 1400,
    spin: ((i * 53) % 60) - 30,
    suit: SUITS[i % 4],
  }));
</script>

<div
  class="end absolute inset-0 z-50 flex items-center justify-center overflow-clip"
  data-outcome={outcome}
  data-testid="game-over"
  role="dialog"
  aria-modal="true"
  aria-label={title}
>
  <div class="veil absolute inset-0"></div>

  {#if outcome === "win" || (outcome === "lose" && cards)}
    <div class="pointer-events-none absolute inset-0" aria-hidden="true">
      {#each pieces as p, i (i)}
        {@const style = `left: ${p.left}%; --delay: ${p.delay}ms; --spin: ${p.spin}deg`}
        {#if cards}
          <img
            class="piece absolute -top-16 {outcome === 'win'
              ? 'h-8 w-8'
              : 'w-10 rounded shadow-lg'}"
            src={outcome === "win" ? suitSrc(p.suit) : cardBack()}
            alt=""
            {style}
          />
        {:else}
          <span class="piece absolute -top-16 h-5 w-3 rounded-sm bg-amber-300" {style}></span>
        {/if}
      {/each}
    </div>
  {/if}

  <div
    class="panel relative flex max-h-[94%] w-[min(38rem,94%)] flex-col rounded-3xl px-3 pb-3 text-amber-50 shadow-2xl sm:px-6 sm:pb-6"
  >
    <div class="text-center">
      <h2 class="title text-3xl font-black sm:text-4xl tracking-wide">{title}</h2>
      <div class="score">{@render score()}</div>
    </div>

    <nav class="flex flex-wrap items-center justify-center gap-2">
      {#if nav}{@render nav()}{:else}
        {#if exit?.again}
          <button type="button" class="next" onclick={exit.again.go}
            >{t(exit.again.open ? "room.back" : "room.again")}</button
          >
        {:else}
          <a href={exit?.back?.href ?? newGame(view)} class="next"
            >{exit?.back?.label ?? t("end.newGame")}</a
          >
        {/if}
        <a href={home?.href ?? "/"} class="other">{home?.label ?? t("end.games")}</a>
      {/if}
    </nav>

    {@render children?.()}
  </div>
</div>

<style>
  .veil {
    animation: veil 0.6s ease-out both;
  }
  [data-outcome="win"] .veil {
    background: radial-gradient(circle at 50% 40%, rgb(251 191 36 / 0.35), rgb(10 6 3 / 0.85) 65%);
  }
  [data-outcome="lose"] .veil {
    background: radial-gradient(circle at 50% 40%, rgb(30 41 59 / 0.6), rgb(2 2 6 / 0.92) 70%);
    backdrop-filter: grayscale(0.7);
  }
  [data-outcome="neutral"] .veil {
    background: rgb(10 6 3 / 0.8);
  }
  /* The room between the title, the score, the buttons and the summary: what the screen's height
     allows, since on a short one the numbers need it more. */
  .panel {
    --room: clamp(0.75rem, 3vh, 1.75rem);
    gap: var(--room);
    padding-top: var(--room);
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--table-glass) 95%, transparent),
      color-mix(in srgb, var(--table-well) 95%, transparent)
    );
    border: 1px solid rgb(234 179 8 / 0.35);
    animation: rise 0.6s cubic-bezier(0.2, 1.3, 0.4, 1) 0.2s both;
  }
  .score {
    margin-top: calc(var(--room) / 2);
  }
  [data-outcome="win"] .title {
    color: #fde68a;
    text-shadow:
      0 0 18px rgb(251 191 36 / 0.8),
      0 2px 0 #92400e;
    animation: glow 1.6s ease-in-out 0.8s infinite alternate;
  }
  [data-outcome="lose"] .title {
    color: #cbd5e1;
    text-shadow: 0 2px 0 #0f172a;
  }
  .piece {
    animation: fall 3.2s ease-in var(--delay) both;
  }
  [data-outcome="win"] .piece {
    filter: drop-shadow(0 0 6px rgb(251 191 36 / 0.9)) sepia(1) saturate(4) hue-rotate(-10deg);
    animation-duration: 2.6s;
    animation-iteration-count: 2;
  }
  [data-outcome="lose"] .piece {
    animation-timing-function: linear;
    animation-duration: 5s;
    opacity: 0.7;
  }
  .panel :global(:is(.next, .other)) {
    display: inline-flex;
    min-height: 2.75rem;
    align-items: center;
    border-radius: 0.75rem;
    padding: 0.375rem 1.25rem;
    font-weight: 900;
  }
  .panel :global(.next) {
    background: #fbbf24;
    color: #451a03;
  }
  .panel :global(.next:hover) {
    background: #fcd34d;
  }
  .panel :global(.other) {
    background: rgb(255 255 255 / 0.15);
    font-weight: 700;
  }
  .panel :global(.other:hover) {
    background: rgb(255 255 255 / 0.25);
  }
  @keyframes veil {
    from {
      opacity: 0;
    }
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(16px) scale(0.96);
    }
  }
  @keyframes glow {
    to {
      text-shadow:
        0 0 30px rgb(251 191 36 / 1),
        0 2px 0 #92400e;
    }
  }
  @keyframes fall {
    from {
      transform: translateY(0) rotate(0deg);
      opacity: 0;
    }
    10% {
      opacity: 1;
    }
    to {
      transform: translateY(110vh) rotate(var(--spin));
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .veil,
    .panel,
    .title,
    .piece {
      animation: none !important;
    }
    .piece {
      display: none;
    }
  }
</style>
