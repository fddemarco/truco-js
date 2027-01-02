<script lang="ts">
  import {
    avatarSrc,
    SENA_NAMES,
    SENAS,
    SPOTS,
    type BodySpot,
    type Character,
    type Sena,
  } from "$lib/avatar/avatar";
  import { behind } from "$lib/avatar/face";
  import { SENA_PRESS_MS, SENA_TAP_MS, SenaPress } from "$lib/controls";
  import { t } from "$lib/i18n.svelte";

  /**
   * The señas on a phone: your own face making each one, with what it means, in the order of the
   * computer's bar. A tap makes a short seña; holding one makes it last as long as it is held.
   * Sliding off before letting go makes none. It closes once a seña is made, so the table is
   * back in view. A seña that can't be made now stays in its place, dimmed, and `note` says why.
   */
  interface Props {
    character: Character;
    can: (sena: Sena) => boolean;
    note: string;
    /** The seña being made, shown on the viewer's face. */
    onMaking: (made: { sena: Sena; spot: BodySpot } | null) => void;
    onMade: (sena: Sena, spot: BodySpot, durationMs: number) => void;
    onClose: () => void;
  }

  let { character, can, note, onMaking, onMade, onClose }: Props = $props();

  let live = $state<{ sena: Sena; started: boolean } | null>(null);
  let tapped: ReturnType<typeof setTimeout> | null = null;
  const press = new SenaPress((made) => {
    live = { sena: made.sena, started: true };
    onMaking(made);
  });

  function clear() {
    if (tapped) clearTimeout(tapped);
    tapped = null;
    onMaking(null);
  }
  function down(e: PointerEvent, sena: Sena) {
    if (e.button > 0 || live || !can(sena)) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    clear();
    live = { sena, started: false };
    press.press(sena);
  }
  function up(e: PointerEvent) {
    if (!live) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const inside =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    finish(inside);
  }
  /** Let go: a seña that started ends there; a tap shows its short one by itself. */
  function finish(inside: boolean) {
    const tap = !!live && !live.started;
    const made = inside ? press.release(SENA_TAP_MS) : null;
    press.cancel();
    live = null;
    if (!made) return clear();
    if (tap) {
      onMaking({ sena: made.sena, spot: made.spot });
      tapped = setTimeout(clear, made.durationMs);
    } else clear();
    onMade(made.sena, made.spot, made.durationMs);
    onClose();
  }
  /** A keyboard or a screen reader presses without a pointer: a tap. */
  function click(e: MouseEvent, sena: Sena) {
    if (e.detail !== 0 || live || !can(sena)) return;
    clear();
    live = { sena, started: false };
    press.press(sena);
    finish(true);
  }
</script>

<div class="rounded-3xl bg-slate-950/90 p-2 text-white shadow-2xl ring-1 ring-white/20">
  <div class="grid grid-cols-4 gap-1.5" data-testid="sena-tray">
    {#each SENAS as sena (sena)}
      {@const on = can(sena)}
      <button
        type="button"
        class="slot flex min-w-0 flex-col items-center gap-1 rounded-2xl p-1 select-none {live?.sena ===
        sena
          ? live.started
            ? 'bg-amber-400 text-amber-950'
            : 'bg-amber-200 text-amber-950'
          : 'bg-white/10'} {on ? '' : 'opacity-35'}"
        disabled={!on}
        aria-label={SENA_NAMES[sena]}
        style="--press: {SENA_PRESS_MS}ms"
        data-testid="sena-slot-{sena}"
        onpointerdown={(e) => down(e, sena)}
        onpointerup={up}
        onpointercancel={() => live && finish(false)}
        onclick={(e) => click(e, sena)}
        oncontextmenu={(e) => e.preventDefault()}
      >
        <img
          src={avatarSrc(character, sena, SPOTS[sena][0])}
          style={behind(character, avatarSrc(character, sena, SPOTS[sena][0]))}
          alt=""
          class="face pointer-events-none aspect-square rounded-xl bg-slate-700 object-cover"
          draggable="false"
        />
        <span
          class="flex min-h-[2.2em] items-center text-center text-[0.68rem] leading-[1.1] font-bold"
          >{SENA_NAMES[sena].replace(/ \(.*/, "")}</span
        >
      </button>
    {/each}
  </div>
  <p class="px-2 pt-1.5 pb-0.5 text-center text-[0.7rem] text-white/75" data-testid="sena-note">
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
