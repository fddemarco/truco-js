<script lang="ts">
  import { cat, dog } from "./drawing";
  import "./mascots.css";
  import type { Mascot, Step } from "./visits";

  /**
   * A mascot, as wide as whatever holds it, in the step's pose and mood. Its eyes follow the
   * pointer. Only its body takes a tap; Tab and the keys stay the page's.
   */
  interface Props {
    who: Mascot;
    step: Step;
    /** The picture of the matchbox she brings. */
    box?: string;
    onTap: () => void;
  }
  let { who, step, box, onTap }: Props = $props();

  let svg = $state<SVGSVGElement>();
  let gaze = $state({ x: 0, y: 0 });

  function follow(e: PointerEvent) {
    const r = svg?.getBoundingClientRect();
    if (!r) return;
    const dx = e.clientX - (r.left + r.width * 0.6);
    const dy = e.clientY - (r.top + r.height * 0.5);
    const far = Math.hypot(dx, dy) || 1;
    const near = Math.min(1, far / 120);
    gaze = { x: (dx / far) * 4.5 * near, y: (dy / far) * 3 * near };
  }
</script>

<svelte:window onpointermove={follow} />

<div class="who" aria-hidden="true" data-mascot={who} data-mood={step.mood}>
  <svg
    bind:this={svg}
    viewBox="0 0 300 200"
    class="mascot {who}"
    data-pose={step.pose}
    data-mood={step.mood}
    data-box={step.box ? "" : undefined}
    style="--gx: {gaze.x.toFixed(1)}px; --gy: {gaze.y.toFixed(1)}px"
  >
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own drawing (drawing.ts) -->
    {@html who === "cat" ? cat(box) : dog}
  </svg>
  <!-- the press is kept from taking the focus: the table's keys go on working -->
  <button
    type="button"
    tabindex="-1"
    aria-label={who === "cat" ? "Nocturna" : "Pochoclo"}
    onpointerdown={(e) => e.preventDefault()}
    onmousedown={(e) => e.preventDefault()}
    onclick={onTap}
  ></button>
</div>

<style>
  .who {
    position: relative;
    pointer-events: none;
  }
  button {
    position: absolute;
    inset: 2% 12% 8% 8%;
    border-radius: 40%;
    cursor: pointer;
    pointer-events: auto;
    -webkit-tap-highlight-color: transparent;
  }
</style>
