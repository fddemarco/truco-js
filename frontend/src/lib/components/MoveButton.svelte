<script lang="ts">
  import type { Snippet } from "svelte";

  /**
   * A move's button: a click, a tap, Enter or Space makes the move at once. With nothing to do
   * (`onAct` unset) it keeps its place, greyed out and disabled, so the panel never moves and a
   * move that isn't allowed now still shows where it would be. `title` names the move when the
   * button shows only an icon.
   */
  interface Props {
    onAct?: (() => void) | null;
    /** The key the move is on, shown in a corner (a computer, while key hints are on). */
    keyLabel?: string | null;
    label: string;
    /** Hover text (an icon-only button names its move here). */
    title?: string;
    class?: string;
    testid?: string;
    children?: Snippet;
  }

  let {
    onAct = null,
    keyLabel = null,
    label,
    title,
    class: cls = "",
    testid,
    children,
  }: Props = $props();
</script>

<button
  type="button"
  class="move relative select-none {cls}"
  disabled={!onAct}
  aria-label={label}
  aria-keyshortcuts={keyLabel ?? undefined}
  {title}
  data-testid={testid}
  onclick={() => onAct?.()}
  oncontextmenu={(e) => e.preventDefault()}
>
  <span class="relative flex items-center justify-center gap-1"
    >{#if children}{@render children()}{:else}{label}{/if}</span
  >
  {#if keyLabel}
    <kbd
      class="key absolute -top-1.5 -right-1.5 min-w-4 rounded bg-slate-950/85 px-1 font-mono text-[0.6rem] leading-4 font-bold text-white/90 shadow ring-1 ring-white/20"
      >{keyLabel}</kbd
    >
  {/if}
</button>

<style>
  .move {
    -webkit-touch-callout: none;
    touch-action: manipulation;
    transition:
      transform 0.1s ease-out,
      filter 0.1s ease-out,
      box-shadow 0.1s ease-out;
  }
  .move:not(:disabled):hover {
    filter: brightness(1.08);
    transform: translateY(-1px);
  }
  .move:not(:disabled):active {
    filter: brightness(0.95);
    transform: translateY(1px);
  }
  /* Not allowed now: the same button, without its colour, so it reads as off and not as gone. */
  .move:disabled {
    filter: grayscale(1) brightness(0.7);
    opacity: 0.45;
    cursor: not-allowed;
    box-shadow: none;
  }
  .move:focus-visible {
    outline: 2px solid #fde68a;
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    .move {
      transition: none;
    }
  }
</style>
