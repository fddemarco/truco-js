<script lang="ts">
  import type { Snippet } from "svelte";
  import { SENA_NAMES, type BodySpot, type Sena } from "$lib/avatar/avatar";
  import { SENA_WHEEL, senaAt, SenaPress, slicePosition, WHEEL_DEADZONE } from "$lib/controls";
  import { t } from "$lib/i18n.svelte";

  /**
   * Señas by touch or mouse: press and hold the trigger (the viewer's own face on a phone), a
   * wheel of señas opens around the finger, like a game's ping wheel; slide onto one and keep
   * holding: it starts after SENA_PRESS_MS there (a finger passing over a slice makes none) and
   * lasts as long as it is held. Lift to send it, or lift in the middle to send nothing.
   */
  interface Props {
    /** The seña being made, shown on the viewer's face while held. */
    onMaking: (sena: { sena: Sena; spot: BodySpot } | null) => void;
    onSend: (sena: Sena, spot: BodySpot, durationMs: number) => void;
    label?: string;
    class?: string;
    /** No señas here: the trigger shows its children and opens nothing. */
    disabled?: boolean;
    children: Snippet;
  }

  let {
    onMaking,
    onSend,
    label = t("touch.senas"),
    class: cls = "",
    disabled = false,
    children,
  }: Props = $props();

  const RADIUS = 108;
  const MARGIN = RADIUS + 44;

  let wheel = $state<{ id: number; x: number; y: number } | null>(null);
  let current = $state<{ sena: Sena; spot: BodySpot } | null>(null);
  let started = $state(false);
  const press = new SenaPress((made) => {
    started = true;
    onMaking(made);
  });

  function down(e: PointerEvent) {
    if (e.button > 0 || disabled) return;
    e.preventDefault();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    // The wheel opens on the trigger, kept inside the screen.
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    wheel = {
      id: e.pointerId,
      x: w > 2 * MARGIN ? Math.min(w - MARGIN, Math.max(MARGIN, cx)) : cx,
      y: h > 2 * MARGIN ? Math.min(h - MARGIN, Math.max(MARGIN, cy)) : cy,
    };
    current = null;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!wheel || e.pointerId !== wheel.id) return;
    const next = senaAt(e.clientX - wheel.x, e.clientY - wheel.y);
    if (next?.sena === current?.sena) return;
    // Another slice: the seña before it ends unsent, and this one starts once held.
    if (started) onMaking(null);
    started = false;
    current = next;
    if (next) press.press(next.sena, next.spot);
    else press.cancel();
  }
  function up(e: PointerEvent) {
    if (!wheel || e.pointerId !== wheel.id) return;
    move(e);
    const made = press.release();
    close();
    if (made) onSend(made.sena, made.spot, made.durationMs);
  }
  function close() {
    press.cancel();
    wheel = null;
    if (started) onMaking(null);
    started = false;
    current = null;
  }
</script>

<!-- A div, not a button: the trigger can hold a seat badge, which is a button itself. -->
<div
  role="button"
  tabindex="-1"
  class="cursor-pointer touch-none select-none {cls}"
  aria-label={label}
  aria-disabled={disabled || undefined}
  title={disabled ? undefined : t("touch.senasHint")}
  data-testid="sena-trigger"
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={close}
  oncontextmenu={(e) => e.preventDefault()}
>
  {@render children()}
</div>

{#if wheel}
  <div
    class="pointer-events-none fixed inset-0 z-[70] bg-black/35"
    role="menu"
    aria-label={t("touch.senas")}
    data-testid="sena-wheel"
  >
    <div class="absolute" style="left: {wheel.x}px; top: {wheel.y}px">
      <div
        class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-slate-950/40"
        style="width: {2 * WHEEL_DEADZONE}px; height: {2 * WHEEL_DEADZONE}px"
      ></div>
      {#each SENA_WHEEL as sena, i (sena)}
        {@const p = slicePosition(i, SENA_WHEEL.length, RADIUS)}
        <div
          class="absolute flex w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl px-1.5 py-1 text-center text-[0.65rem] leading-tight font-bold shadow-lg transition {current?.sena !==
          sena
            ? 'bg-slate-900/85 text-white'
            : started
              ? 'scale-110 bg-amber-400 text-amber-950'
              : 'scale-105 bg-amber-200 text-amber-950'}"
          style="left: {p.x}px; top: {p.y}px"
          role="menuitem"
          aria-current={current?.sena === sena || undefined}
        >
          {SENA_NAMES[sena]}
        </div>
      {/each}
    </div>
  </div>
{/if}
