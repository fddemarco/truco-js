<script lang="ts">
  import {
    avatarSrc,
    SIGNALS,
    SPOTS,
    type BodySpot,
    type Character,
    type Signal,
  } from "$lib/avatar/avatar";
  import { SIGNAL_NAMES } from "$lib/avatar/names";
  import { behind } from "$lib/avatar/face";
  import { SIGNAL_PRESS_MS, SignalPress } from "$lib/controls";
  import { t } from "$lib/i18n.svelte";

  /**
   * The signals as an ability bar, the way MOBAs and MMOs lay out abilities: one slot per signal,
   * your own face making it, its key in the corner, in two rows of four in the order of their
   * keys (1–4 above, 5–8 below). Hold a slot (or its key) and the signal
   * starts after SIGNAL_PRESS_MS; it lasts as long as it is held, and letting go sends it. A
   * slot whose signal can't be made now stays in place, dimmed.
   */
  interface Props {
    character: Character;
    /** Whether a signal can be made now (strict mode: only the turn's legal ones). */
    can: (signal: Signal) => boolean;
    /** The signal whose key is held at the table, and whether it has started. */
    pressing?: { signal: Signal; started: boolean } | null;
    keyLabels?: Partial<Record<Signal, string>>;
    onMaking: (made: { signal: Signal; spot: BodySpot } | null) => void;
    onMade: (signal: Signal, spot: BodySpot, durationMs: number) => void;
  }

  let { character, can, pressing = null, keyLabels = {}, onMaking, onMade }: Props = $props();

  let live = $state<{ signal: Signal; started: boolean } | null>(null);
  const press = new SignalPress((made) => {
    live = { signal: made.signal, started: true };
    onMaking(made);
  });

  function down(e: PointerEvent, signal: Signal) {
    if (e.button > 0 || !can(signal)) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    live = { signal, started: false };
    press.press(signal, SPOTS[signal][0]);
  }
  function up() {
    const made = press.release();
    if (live?.started) onMaking(null);
    live = null;
    if (made) onMade(made.signal, made.spot, made.durationMs);
  }
  function key(e: KeyboardEvent, signal: Signal, isDown: boolean) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    if (!isDown) up();
    else if (!e.repeat && can(signal)) {
      live = { signal, started: false };
      press.press(signal, SPOTS[signal][0]);
    }
  }
  const shown = $derived(live ?? pressing);
</script>

<div
  class="grid grid-cols-4 gap-1 rounded-2xl bg-slate-950/55 p-1 shadow-lg backdrop-blur"
  role="group"
  aria-label={t("touch.signals")}
  style="--press: {SIGNAL_PRESS_MS}ms"
  data-testid="signal-bar"
>
  {#each SIGNALS as signal (signal)}
    {@const on = can(signal)}
    {@const state = shown?.signal === signal ? (shown.started ? "live" : "press") : null}
    <button
      type="button"
      class="signal relative h-11 w-11 overflow-hidden rounded-xl bg-slate-800 ring-1 ring-white/20 select-none {on
        ? ''
        : 'opacity-35'}"
      disabled={!on}
      title={SIGNAL_NAMES[signal]}
      aria-label={SIGNAL_NAMES[signal]}
      aria-keyshortcuts={keyLabels[signal] || undefined}
      data-state={state ?? undefined}
      data-testid="signal-slot-{signal}"
      onpointerdown={(e) => down(e, signal)}
      onpointerup={up}
      onpointercancel={up}
      onkeydown={(e) => key(e, signal, true)}
      onkeyup={(e) => key(e, signal, false)}
      onblur={() => live?.signal === signal && up()}
      oncontextmenu={(e) => e.preventDefault()}
    >
      <img
        src={avatarSrc(character, signal, SPOTS[signal][0])}
        style={behind(character, avatarSrc(character, signal, SPOTS[signal][0]))}
        alt=""
        class="pointer-events-none h-full w-full object-cover"
        draggable="false"
      />
      <span class="fill pointer-events-none" aria-hidden="true"></span>
      {#if keyLabels[signal]}
        <kbd
          class="pointer-events-none absolute right-0.5 bottom-0.5 rounded bg-slate-950/80 px-1 font-mono text-[0.55rem] leading-tight text-white/85"
          >{keyLabels[signal]}</kbd
        >
      {/if}
    </button>
  {/each}
</div>

<style>
  .signal {
    touch-action: none;
    -webkit-touch-callout: none;
    transition: transform 0.12s ease-out;
  }
  .signal:not(:disabled):hover {
    transform: translateY(-2px);
  }
  .fill {
    position: absolute;
    inset: 0;
    background: rgb(251 191 36 / 0.45);
    transform: scaleY(0);
    transform-origin: bottom;
  }
  .signal[data-state="press"] .fill {
    animation: fill var(--press) linear both;
  }
  /* Started: the signal is on your face for as long as it is held. */
  .signal[data-state="live"] {
    box-shadow:
      0 0 0 3px #fbbf24,
      0 0 16px 4px rgb(251 191 36 / 0.6);
  }
  @keyframes fill {
    to {
      transform: scaleY(1);
    }
  }
</style>
