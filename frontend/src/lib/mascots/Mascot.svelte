<script lang="ts">
  import { inLocale } from "$lib/i18n.svelte";
  import { usedCoat } from "$lib/shop/purse.svelte";
  import MascotDrawing from "./MascotDrawing.svelte";
  import { RIGS } from "./rigs";
  import type { Pet, Step } from "./visits";

  /**
   * A mascot, as wide as whatever holds it, in the step's pose and mood and the coat it wears.
   * Its eyes follow the pointer. Only its body takes a tap; Tab and the keys stay the page's.
   */
  interface Props {
    who: Pet;
    step: Pick<Step, "pose" | "mood" | "box">;
    /** The game whose matchbox she brings. */
    game?: string;
    onTap: () => void;
  }
  let { who, step, game, onTap }: Props = $props();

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
  <MascotDrawing bind:svg {who} {step} {game} {gaze} coat={usedCoat(who)} />
  <!-- the press is kept from taking the focus: the table's keys go on working -->
  <button
    type="button"
    tabindex="-1"
    aria-label={inLocale(RIGS[who].name)}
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
