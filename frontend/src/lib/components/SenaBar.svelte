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
  import { SENA_PRESS_MS, SenaPress } from "$lib/controls";
  import { t } from "$lib/i18n.svelte";

  /**
   * The señas as an ability bar, the way MOBAs and MMOs lay out abilities: one slot per seña,
   * your own face making it, its key in the corner, in two rows of four in the order of their
   * keys (1–4 above, 5–8 below). Hold a slot (or its key) and the seña
   * starts after SENA_PRESS_MS; it lasts as long as it is held, and letting go sends it. A
   * slot whose seña can't be made now stays in place, dimmed.
   */
  interface Props {
    character: Character;
    /** Whether a seña can be made now (strict mode: only the turn's legal ones). */
    can: (sena: Sena) => boolean;
    /** The seña whose key is held at the table, and whether it has started. */
    pressing?: { sena: Sena; started: boolean } | null;
    keyLabels?: Partial<Record<Sena, string>>;
    onMaking: (made: { sena: Sena; spot: BodySpot } | null) => void;
    onMade: (sena: Sena, spot: BodySpot, durationMs: number) => void;
  }

  let { character, can, pressing = null, keyLabels = {}, onMaking, onMade }: Props = $props();

  let live = $state<{ sena: Sena; started: boolean } | null>(null);
  const press = new SenaPress((made) => {
    live = { sena: made.sena, started: true };
    onMaking(made);
  });

  function down(e: PointerEvent, sena: Sena) {
    if (e.button > 0 || !can(sena)) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    live = { sena, started: false };
    press.press(sena, SPOTS[sena][0]);
  }
  function up() {
    const made = press.release();
    if (live?.started) onMaking(null);
    live = null;
    if (made) onMade(made.sena, made.spot, made.durationMs);
  }
  function key(e: KeyboardEvent, sena: Sena, isDown: boolean) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    if (!isDown) up();
    else if (!e.repeat && can(sena)) {
      live = { sena, started: false };
      press.press(sena, SPOTS[sena][0]);
    }
  }
  const shown = $derived(live ?? pressing);
</script>

<div
  class="grid grid-cols-4 gap-1 rounded-2xl bg-slate-950/55 p-1 shadow-lg backdrop-blur"
  role="group"
  aria-label={t("touch.senas")}
  style="--press: {SENA_PRESS_MS}ms"
  data-testid="sena-bar"
>
  {#each SENAS as sena (sena)}
    {@const on = can(sena)}
    {@const state = shown?.sena === sena ? (shown.started ? "live" : "press") : null}
    <button
      type="button"
      class="sena relative h-11 w-11 overflow-hidden rounded-xl bg-slate-800 ring-1 ring-white/20 select-none {on
        ? ''
        : 'opacity-35'}"
      disabled={!on}
      title={SENA_NAMES[sena]}
      aria-label={SENA_NAMES[sena]}
      aria-keyshortcuts={keyLabels[sena] || undefined}
      data-state={state ?? undefined}
      data-testid="sena-slot-{sena}"
      onpointerdown={(e) => down(e, sena)}
      onpointerup={up}
      onpointercancel={up}
      onkeydown={(e) => key(e, sena, true)}
      onkeyup={(e) => key(e, sena, false)}
      onblur={() => live?.sena === sena && up()}
      oncontextmenu={(e) => e.preventDefault()}
    >
      <img
        src={avatarSrc(character, sena, SPOTS[sena][0])}
        style={behind(character, avatarSrc(character, sena, SPOTS[sena][0]))}
        alt=""
        class="pointer-events-none h-full w-full object-cover"
        draggable="false"
      />
      <span class="fill pointer-events-none" aria-hidden="true"></span>
      {#if keyLabels[sena]}
        <kbd
          class="pointer-events-none absolute right-0.5 bottom-0.5 rounded bg-slate-950/80 px-1 font-mono text-[0.55rem] leading-tight text-white/85"
          >{keyLabels[sena]}</kbd
        >
      {/if}
    </button>
  {/each}
</div>

<style>
  .sena {
    touch-action: none;
    -webkit-touch-callout: none;
    transition: transform 0.12s ease-out;
  }
  .sena:not(:disabled):hover {
    transform: translateY(-2px);
  }
  .fill {
    position: absolute;
    inset: 0;
    background: rgb(251 191 36 / 0.45);
    transform: scaleY(0);
    transform-origin: bottom;
  }
  .sena[data-state="press"] .fill {
    animation: fill var(--press) linear both;
  }
  /* Started: the seña is on your face for as long as it is held. */
  .sena[data-state="live"] {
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
