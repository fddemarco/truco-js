<script lang="ts" module>
  let next = 0;
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import { effectColour, effectSource, modName } from "$lib/party/catalog";

  interface Props {
    /** The card's effect (CardModel.effect); null draws the card alone. */
    effect: string | null | undefined;
    children: Snippet;
    class?: string;
  }

  let { effect, children, class: cls = "" }: Props = $props();

  // A wisp of coloured smoke rising around a card a power touched, in the power's colour,
  // drifting slowly. Its shape is a prebuilt image (ui/smoke.webp, `pnpm gen-cards`) used as a
  // mask, not an SVG noise filter the browser has to work out for every card and redraw. Every
  // other card wears it mirrored, so neighbours don't match.
  const mirrored = next++ % 2 === 1;
  const colour = $derived(effect ? effectColour(effect) : null);
  const source = $derived(effect ? effectSource(effect) : null);
</script>

{#if colour}
  <div
    class="smoky relative isolate {cls}"
    style="--smoke: {colour}"
    title={source ? modName(source) : undefined}
    data-effect={effect}
  >
    <div class="smoke a" class:mirrored aria-hidden="true"></div>
    <div class="smoke b" class:mirrored aria-hidden="true"></div>
    <div class="relative z-10 rounded-[6%/4%] shadow-[0_0_10px_var(--smoke)]">
      {@render children()}
    </div>
  </div>
{:else}
  <div class={cls}>{@render children()}</div>
{/if}

<style>
  .smoke {
    position: absolute;
    inset: -24% -30%;
    pointer-events: none;
    z-index: 0;
    background: radial-gradient(
      closest-side,
      color-mix(in srgb, var(--smoke) 85%, white) 0%,
      var(--smoke) 55%
    );
    mask: url("/ui/smoke.webp") center / 100% 100% no-repeat;
    opacity: 0.9;
    animation: drift 7s ease-in-out infinite alternate;
  }
  .smoke.b {
    inset: -40% -12% 30%;
    opacity: 0.6;
    animation-duration: 9s;
    animation-direction: alternate-reverse;
  }
  .smoke.mirrored {
    scale: -1 1;
  }
  @keyframes drift {
    from {
      transform: rotate(-6deg) scale(0.96) translateY(2%);
    }
    to {
      transform: rotate(8deg) scale(1.06) translateY(-5%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .smoke {
      animation: none;
    }
  }
</style>
