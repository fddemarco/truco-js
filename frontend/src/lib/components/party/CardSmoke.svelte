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

  // A wisp of coloured smoke rising around a card a power touched, in the power's colour: a
  // blurred glow broken up by turbulence (one SVG filter per card), drifting slowly.
  const n = next++;
  const uid = `smoke-${n}`;
  const seed = (n * 37) % 97;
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
    <svg width="0" height="0" class="absolute" aria-hidden="true">
      <filter id={uid} x="-50%" y="-50%" width="200%" height="200%">
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" {seed} />
        <feDisplacementMap
          in="SourceGraphic"
          scale="26"
          xChannelSelector="R"
          yChannelSelector="G"
        />
        <feGaussianBlur stdDeviation="2.5" />
      </filter>
    </svg>
    <div class="smoke a" style="filter: url(#{uid})" aria-hidden="true"></div>
    <div class="smoke b" style="filter: url(#{uid})" aria-hidden="true"></div>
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
    border-radius: 45%;
    pointer-events: none;
    z-index: 0;
    background: radial-gradient(
      closest-side,
      color-mix(in srgb, var(--smoke) 85%, white) 0%,
      var(--smoke) 55%,
      transparent 100%
    );
    opacity: 0.9;
    animation: drift 7s ease-in-out infinite alternate;
  }
  .smoke.b {
    inset: -40% -12% 30%;
    opacity: 0.6;
    animation-duration: 9s;
    animation-direction: alternate-reverse;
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
