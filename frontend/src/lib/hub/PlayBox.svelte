<script lang="ts">
  import { GAMES } from "$lib/games";
  import type { IconName } from "$lib/icons";

  // A way to play as a long matchbox on the bar's table, printed in truco's matchbook inks: the
  // yellow one first, then the dark one. Pointing at it (or reaching it with the keyboard) opens
  // its tray, and by night a match catches. Same props as BigChoice, which every other home uses.
  interface Props {
    icon: IconName;
    title: string;
    hint: string;
    main?: boolean;
    disabled?: boolean;
    href?: string;
    onclick?: () => void;
  }
  /** As many as people can play, like every box on the table. */
  const matches = GAMES.find((g) => g.id === "truco")!.players[1];
  let { title, hint, main = false, disabled = false, href, onclick }: Props = $props();
</script>

{#snippet drawing()}
  <span class="tray" aria-hidden="true">
    {#each { length: matches }, i (i)}
      <svg viewBox="0 1 44 10" style="rotate: {Math.sin(i * 7 + 2) * 2.5}deg">
        <rect x="0" y="4" width="34" height="4.4" />
        <ellipse cx="36" cy="6.2" rx="5" ry="3.8" />
        {#if i === 2}
          <path
            class="flame"
            d="M36 10C28 8 29 0 33-4C35-7 36-10 36.5-14C42-7 45-1 42 5C40 9 39 10 36 10Z"
          />
        {/if}
      </svg>
    {/each}
  </span>
  <span class="sleeve">
    <span class="print">
      <span class="title">{title}</span>
      <span class="hint">{hint}</span>
    </span>
    <span class="striker"></span>
  </span>
{/snippet}

{#if href}
  <a {href} class="play" class:main>{@render drawing()}</a>
{:else}
  <button type="button" class="play" class:main {disabled} {onclick}>{@render drawing()}</button>
{/if}

<style>
  .play {
    --paper: #14252c;
    --title: #ffc52e;
    --text: #fff3d2;
    position: relative;
    display: block;
    width: 100%;
    padding-right: 1.25rem;
    text-align: left;
    /* Put down by hand, like the hub's. */
    rotate: 0.35deg;
    outline: none;
  }
  .main {
    rotate: -0.4deg;
    --paper: #fbb81f;
    --title: #14252c;
    --text: #14252c;
  }
  .play:disabled {
    opacity: 0.6;
  }
  .sleeve {
    position: relative;
    display: block;
    overflow: hidden;
    border-radius: 3px;
    background: var(--paper);
    box-shadow:
      0 0 0 1.5px #1d1512,
      0 0.2rem 0.3rem rgb(30 12 2 / 0.35),
      0 0.6rem 1rem rgb(30 12 2 / 0.35);
  }
  .play:focus-visible .sleeve {
    outline: 3px solid var(--ink);
    outline-offset: 5px;
    overflow: visible;
  }
  .print {
    display: block;
    padding: 0.8rem 1.1rem 0.75rem;
  }
  .title {
    display: block;
    color: var(--title);
    font-family: "Ranchers", "Arial Black", sans-serif;
    font-size: 1.9rem;
    line-height: 1.05;
  }
  .hint {
    display: block;
    margin-top: 0.15rem;
    color: var(--text);
    font-size: 0.95rem;
    font-weight: 500;
    line-height: 1.3;
  }
  .striker {
    display: block;
    height: 0.7rem;
    border-top: 1.5px solid #1d1512;
    background:
      radial-gradient(circle, #2c140c 32%, transparent 36%) 0 0 / 0.36rem 0.36rem,
      #7a3a26;
  }
  .tray {
    position: absolute;
    inset: 0.35rem 0.2rem 0.6rem auto;
    display: flex;
    width: 3.4rem;
    flex-direction: column;
    justify-content: space-evenly;
    padding: 0.2rem 0.35rem 0.2rem 0;
    border: 1.5px solid #1d1512;
    border-radius: 2px;
    background: #a88753;
    box-shadow:
      inset -0.25rem 0 0 #ead7ad,
      0 0.15rem 0.3rem rgb(30 12 2 / 0.4);
    transition: transform 260ms cubic-bezier(0.3, 1.4, 0.5, 1);
  }
  .tray svg {
    display: block;
    width: 100%;
    overflow: visible;
  }
  .tray rect {
    fill: #f6dfa8;
    stroke: #8a6432;
    stroke-width: 0.8;
  }
  .tray ellipse {
    fill: #c4301c;
    stroke: #7c170c;
    stroke-width: 0.8;
  }
  .flame {
    fill: #ffb02e;
    stroke: #fff0b0;
    stroke-width: 1.2;
    opacity: 0;
  }
  .play:not(:disabled):is(:hover, :focus-visible) .tray {
    transform: translateX(0.95rem);
  }
  :global(:root[data-theme="night"]) .play:not(:disabled):is(:hover, :focus-visible) .flame {
    opacity: 1;
  }
  .play:not(:disabled):active .sleeve {
    transform: translateY(1px);
  }
  @media (prefers-reduced-motion: reduce) {
    .tray {
      transition: none;
    }
  }
</style>
