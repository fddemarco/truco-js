<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "$lib/i18n.svelte";
  import Matchsticks from "./Matchsticks.svelte";

  /**
   * One thing to choose among its kind, in the shop or wherever the player dresses something. A tap
   * on what they have puts it on, and what is on has the gold border and the tick, with no word for
   * either. What they don't have says its price, and a tap shows it large, to buy it
   * (docs/ui-decisions/2026-12-28-a-tap-puts-it-on.md).
   */
  interface Props {
    name: string;
    /** It is the one in use. */
    used?: boolean;
    /** In matchsticks; null, it comes with Ignitro full; without it, the player has it. */
    price?: number | null;
    onclick: () => void;
    /** What it looks like. */
    children: Snippet;
  }
  let { name, used = false, price, onclick, children }: Props = $props();
  const mine = $derived(price === undefined);
</script>

<button type="button" class="tile" class:used aria-pressed={mine ? used : undefined} {onclick}>
  <span class="grid w-full place-items-center">{@render children()}</span>
  <span class="block leading-tight font-bold text-amber-50">{name}</span>
  {#if price === null}
    <span class="price">{t("shop.full.tile")}</span>
  {:else if price !== undefined}
    <span class="price"><Matchsticks n={price} /></span>
  {/if}
  {#if used}
    <span class="tick" aria-hidden="true"
      ><svg viewBox="0 0 24 24"><path d="M5.500 12.500l4.300 4.300L18.500 7.700" /></svg></span
    >
  {/if}
</button>

<style>
  .tile {
    position: relative;
    display: flex;
    width: 100%;
    height: 100%;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    border-radius: 1rem;
    border: 3px solid rgb(255 236 200 / 0.14);
    padding: 0.75rem;
    background: rgb(0 0 0 / 0.25);
    text-align: center;
    transition:
      border-color 0.15s,
      background-color 0.15s;
  }
  .tile:hover {
    border-color: rgb(255 236 200 / 0.4);
  }
  .tile.used {
    border-color: var(--color-amber-300);
    background: rgb(255 200 80 / 0.16);
  }
  .tile:focus-visible {
    outline: 3px solid var(--color-amber-100);
    outline-offset: 3px;
  }
  /* Dark, as the stickers' gift: gold is only for what is in use. */
  .price {
    display: flex;
    border-radius: 999px;
    padding: 0.3rem 0.9rem 0.3rem 0.7rem;
    line-height: 1;
    background: #14252c;
    color: var(--color-amber-300);
  }
  .tick {
    position: absolute;
    top: -0.55rem;
    right: -0.55rem;
    display: grid;
    width: 1.9rem;
    height: 1.9rem;
    place-items: center;
    border-radius: 999px;
    background: var(--color-amber-300);
    box-shadow: 0 0.15rem 0.35rem rgb(0 0 0 / 0.5);
    animation: pop 0.26s ease-out;
  }
  @keyframes pop {
    from {
      transform: scale(0.2);
    }
    70% {
      transform: scale(1.2);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tick {
      animation: none;
    }
  }
  .tick svg {
    width: 1.35rem;
    fill: none;
    stroke: #2b1507;
    stroke-width: 3.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
