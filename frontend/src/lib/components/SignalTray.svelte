<script lang="ts">
  import {
    avatarSrc,
    SIGNALS,
    SPOTS,
    type BodySpot,
    type Character,
    type Signal,
  } from "$lib/avatar/avatar";
  import { behind } from "$lib/avatar/face";
  import { SIGNAL_NAMES } from "$lib/avatar/names";
  import { SIGNAL_PRESS_MS, SIGNAL_TAP_MS, SignalPress } from "$lib/controls";
  import { t } from "$lib/i18n.svelte";

  /**
   * The signals on a phone: your own face making each one, with what it means, in the order of the
   * computer's bar. A tap makes a short signal; holding one makes it last as long as it is held.
   * Sliding off before letting go makes none. It closes once a signal is made, so the table is
   * back in view. A signal that can't be made now stays in its place, dimmed, and `note` says why.
   */
  interface Props {
    character: Character;
    can: (signal: Signal) => boolean;
    note: string;
    /** The signal being made, shown on the viewer's face. */
    onMaking: (made: { signal: Signal; spot: BodySpot } | null) => void;
    onMade: (signal: Signal, spot: BodySpot, durationMs: number) => void;
    onClose: () => void;
  }

  let { character, can, note, onMaking, onMade, onClose }: Props = $props();

  let live = $state<{ signal: Signal; started: boolean } | null>(null);
  let tapped: ReturnType<typeof setTimeout> | null = null;
  const press = new SignalPress((made) => {
    live = { signal: made.signal, started: true };
    onMaking(made);
  });

  function clear() {
    if (tapped) clearTimeout(tapped);
    tapped = null;
    onMaking(null);
  }
  function down(e: PointerEvent, signal: Signal) {
    if (e.button > 0 || live || !can(signal)) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    clear();
    live = { signal, started: false };
    press.press(signal);
  }
  function up(e: PointerEvent) {
    if (!live) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const inside =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    finish(inside);
  }
  /** Let go: a signal that started ends there; a tap shows its short one by itself. */
  function finish(inside: boolean) {
    const tap = !!live && !live.started;
    const made = inside ? press.release(SIGNAL_TAP_MS) : null;
    press.cancel();
    live = null;
    if (!made) return clear();
    if (tap) {
      onMaking({ signal: made.signal, spot: made.spot });
      tapped = setTimeout(clear, made.durationMs);
    } else clear();
    onMade(made.signal, made.spot, made.durationMs);
    onClose();
  }
  /** A keyboard or a screen reader presses without a pointer: a tap. */
  function click(e: MouseEvent, signal: Signal) {
    if (e.detail !== 0 || live || !can(signal)) return;
    clear();
    live = { signal, started: false };
    press.press(signal);
    finish(true);
  }
</script>

<div class="rounded-3xl bg-slate-950/90 p-2 text-white shadow-2xl ring-1 ring-white/20">
  <div class="grid grid-cols-4 gap-1.5" data-testid="signal-tray">
    {#each SIGNALS as signal (signal)}
      {@const on = can(signal)}
      <button
        type="button"
        class="slot flex min-w-0 flex-col items-center gap-1 rounded-2xl p-1 select-none {live?.signal ===
        signal
          ? live.started
            ? 'bg-amber-400 text-amber-950'
            : 'bg-amber-200 text-amber-950'
          : 'bg-white/10'} {on ? '' : 'opacity-35'}"
        disabled={!on}
        aria-label={SIGNAL_NAMES[signal]}
        style="--press: {SIGNAL_PRESS_MS}ms"
        data-testid="signal-slot-{signal}"
        onpointerdown={(e) => down(e, signal)}
        onpointerup={up}
        onpointercancel={() => live && finish(false)}
        onclick={(e) => click(e, signal)}
        oncontextmenu={(e) => e.preventDefault()}
      >
        <img
          src={avatarSrc(character, signal, SPOTS[signal][0])}
          style={behind(character, avatarSrc(character, signal, SPOTS[signal][0]))}
          alt=""
          class="face pointer-events-none aspect-square rounded-xl bg-slate-700 object-cover"
          draggable="false"
        />
        <span
          class="flex min-h-[2.2em] items-center text-center text-[0.68rem] leading-[1.1] font-bold"
          >{SIGNAL_NAMES[signal].replace(/ \(.*/, "")}</span
        >
      </button>
    {/each}
  </div>
  <p class="px-2 pt-1.5 pb-0.5 text-center text-[0.7rem] text-white/75" data-testid="signal-note">
    {note}
  </p>
</div>

<style>
  .slot {
    touch-action: none;
    -webkit-touch-callout: none;
  }
  .face {
    width: min(100%, 9dvh);
  }
</style>
