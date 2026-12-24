<script lang="ts">
  import { carpincho } from "./carpincho";
  import { dress, type Coat } from "./coats";
  import { cat, dog } from "./drawing";
  import "./mascots.css";
  import type { Pet, Step } from "./visits";

  /** A mascot or a pet of the shop's, as wide as whatever holds it, in the step's pose and mood. */
  interface Props {
    who: Pet;
    step: Step;
    coat?: Coat | null;
    /** The game whose matchbox she brings. */
    game?: string;
    /** Where its eyes look, in the drawing's units. */
    gaze?: { x: number; y: number };
    svg?: SVGSVGElement;
  }
  let { who, step, coat = null, game, gaze = { x: 0, y: 0 }, svg = $bindable() }: Props = $props();

  const uid = $props.id();
  // Her gradients have ids, and each drawing on a page needs its own: they may be of other colours.
  const drawing = $derived(
    who === "cat"
      ? dress(who, cat(game), coat).replace(/\bcat-(pool|dark|eye-glow|iris)\b/g, `$&-${uid}`)
      : dress(who, who === "dog" ? dog : carpincho, coat),
  );
</script>

<svg
  bind:this={svg}
  viewBox="0 0 300 200"
  class="mascot {who}"
  data-pose={step.pose}
  data-mood={step.mood}
  data-box={step.box ? "" : undefined}
  style="--gx: {gaze.x.toFixed(1)}px; --gy: {gaze.y.toFixed(1)}px"
  aria-hidden="true"
>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own drawings -->
  {@html drawing}
</svg>
