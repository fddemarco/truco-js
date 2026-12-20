<script lang="ts">
  import type { Snippet } from "svelte";
  import { Hold, holdMs, PRESS_SLOP_PX } from "$lib/controls";
  import { profile } from "$lib/profile.svelte";

  /**
   * A move's button: press and hold it until it fills to make the move, let go early to take
   * it back (with one-touch confirmation, the press makes it at once). The same with the mouse,
   * a finger, or Enter / Space while it has focus; `pressing` shows the fill while the move's
   * own key is held at the table. With nothing to do (`onAct` unset) it keeps its place,
   * invisible, so the panel never moves.
   */
  interface Props {
    onAct?: (() => void) | null;
    /** The move's key is held at the table: show the fill. */
    pressing?: boolean;
    /** The key the move is on, shown in a corner (desktop). */
    keyLabel?: string | null;
    label: string;
    class?: string;
    testid?: string;
    children?: Snippet;
  }

  let {
    onAct = null,
    pressing = false,
    keyLabel = null,
    label,
    class: cls = "",
    testid,
    children,
  }: Props = $props();

  const ms = $derived(holdMs(profile.confirm));
  const hold = new Hold<null>(() => {
    held = false;
    onAct?.();
  });
  let held = $state(false);
  let origin: { id: number; x: number; y: number } | null = null;

  function start() {
    if (!onAct) return;
    held = ms > 0;
    hold.start(null, ms);
  }
  function stop() {
    hold.cancel();
    held = false;
    origin = null;
  }
  function down(e: PointerEvent) {
    if (e.button > 0 || !onAct) return;
    origin = { id: e.pointerId, x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    start();
  }
  function move(e: PointerEvent) {
    // A finger that slides off is taken back, like letting go early.
    if (origin && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > PRESS_SLOP_PX * 3)
      stop();
  }
  function keydown(e: KeyboardEvent) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) start();
  }
  function keyup(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") stop();
  }
  function click(e: MouseEvent) {
    // A click with no press behind it (a screen reader's) makes the move: it can't be held.
    if (e.detail === 0 && !held && onAct) onAct();
  }
  $effect(() => {
    // The move went away (the table moved on) while held: nothing to confirm.
    if (!onAct) stop();
  });
</script>

<button
  type="button"
  class="hold relative overflow-hidden select-none {onAct ? '' : 'invisible'} {cls}"
  style="--hold: {ms}ms"
  disabled={!onAct}
  aria-hidden={!onAct || undefined}
  aria-label={label}
  aria-keyshortcuts={keyLabel ?? undefined}
  data-holding={held || pressing || undefined}
  data-testid={testid}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={stop}
  onpointercancel={stop}
  onpointerleave={stop}
  onkeydown={keydown}
  onkeyup={keyup}
  onblur={stop}
  onclick={click}
  oncontextmenu={(e) => e.preventDefault()}
>
  <span class="fill" aria-hidden="true"></span>
  <span class="relative"
    >{#if children}{@render children()}{:else}{label}{/if}</span
  >
  {#if keyLabel}
    <kbd class="key absolute top-0.5 right-1 font-mono text-[0.55rem] leading-none opacity-60"
      >{keyLabel}</kbd
    >
  {/if}
</button>

<style>
  .hold {
    touch-action: none;
    -webkit-touch-callout: none;
    transition: transform 0.12s ease-out;
  }
  .hold[data-holding] {
    transform: scale(0.96);
  }
  /* The fill: it rises while the move is held (like a held card's), and the move is made when
     it is full. */
  .fill {
    position: absolute;
    inset: 0;
    background: rgb(255 255 255 / 0.45);
    transform: scaleY(0);
    transform-origin: bottom;
    pointer-events: none;
  }
  .hold[data-holding] .fill {
    animation: fill var(--hold) linear both;
  }
  @keyframes fill {
    to {
      transform: scaleY(1);
    }
  }
</style>
