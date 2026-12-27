<script lang="ts">
  import type { ActionKind, GameAction } from "$lib/api/client";
  import { moreMenu, panelSlots } from "$lib/controls";
  import { ACTION_LABELS, actionLabel } from "$lib/game";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { keyHint } from "$lib/keys";
  import { bindings } from "$lib/profile.svelte";
  import { off } from "$lib/view";
  import MoveButton from "./MoveButton.svelte";

  /**
   * The moves, laid out like a poker client's action panel: every slot always in the same
   * place, greyed out and disabled while it has nothing legal (showing the move it usually
   * holds), so the panel never moves and a move is always where it was last time. The envido row sits over the main row like a raise's bet sizes
   * (Falta envido is the all-in); the main row is fold / call / raise (No quiero or the mazo,
   * Quiero or your tanto, the next truco). The row below is kept even when empty. In strict mode
   * it holds the rarer moves. In the interactive one (`more`) they are in a menu, Más, each with
   * what it does, and beside it come the moves that answer something that just happened, each with
   * why it is there. A move is made at once (a click, a tap or its key).
   *
   * Colours tell the families apart without favouring any of them: every slot has the same
   * weight (one saturation, one brightness, white text), so no move looks like the right one.
   * No green "go" or red "stop" (Quiero violet, No quiero teal), nothing dimmed (the mazo is
   * slate, not a darker "give up"), and none of the teams' colours (indigo, rose). The envido
   * is sky, the truco ladder amber; the mazo is an icon. While the viewer waits (`waiting`) what
   * they may still sing out of turn is drawn as outlines, so a filled button means it's on them.
   */
  interface Props {
    /** The legal moves now (none while the table is behind). */
    actions: GameAction[];
    onAct: (action: GameAction) => void;
    /** The viewer's real tanto, the call slot while declaring. */
    tanto?: number | null;
    /** Show each move's key (a computer, while key hints are on). */
    showKeys?: boolean;
    /** Smaller buttons (the phone). */
    compact?: boolean;
    /** The truco sung so far (0 none, 3 vale cuatro): the raise slot, greyed, names the next. */
    trucoLevel?: number;
    /** A flor or a contraflor waits for an answer: Quiero and No quiero say so. */
    florPending?: boolean;
    /** The rarer moves go in a menu: the interactive mode, which has many. */
    more?: boolean;
    /** There are partners at the table. */
    partners?: boolean;
    /** Nothing is asked of the viewer now. */
    waiting?: boolean;
  }

  let {
    actions,
    onAct,
    tanto = null,
    showKeys = false,
    compact = false,
    trucoLevel = 0,
    florPending = false,
    more = false,
    partners = false,
    waiting = false,
  }: Props = $props();
  const ENVIDO_ROW = ["envido", "real_envido", "falta_envido"] as const;
  const FLOR_ROW = ["flor", "contraflor", "contraflor_al_resto"] as const;
  const LADDER = ["truco", "retruco", "vale_cuatro"] as const;
  const nextRaise = $derived(LADDER[Math.min(Math.max(trucoLevel, 0), 2)]);

  const keys = $derived(bindings());
  const slots = $derived(panelSlots(actions, tanto, florPending));
  let showNumbers = $state(false);
  $effect(() => {
    if (!slots.numbers.length) showNumbers = false;
  });
  const rows = $derived(more ? moreMenu(actions, partners) : []);
  const anyMore = $derived(rows.some((r) => r.action));
  let moreOpen = $state(false);
  let panel = $state<HTMLElement>();
  $effect(() => {
    if (!anyMore) moreOpen = false;
  });
  const HINTS: Partial<Record<ActionKind, MessageKey>> = {
    retruco: "more.skip",
    vale_cuatro: "more.skip",
    pedir_perdon: "more.pedir_perdon",
    mostrar: "more.mostrar",
    tapar: "more.tapar",
    me_voy_al_mazo: "more.me_voy_al_mazo",
    nos_vamos_al_mazo: "more.nos_vamos_al_mazo",
    reclamar: "more.reclamar",
    objetar: "more.objetar",
    aceptar_perdon: "more.aceptar_perdon",
  };
  const why = (kind: ActionKind) => (HINTS[kind] ? t(HINTS[kind]) : "");
  // Without the real tanto among them (a spectator's view, a test), every number is in sight.
  const numbersOpen = $derived(showNumbers || (slots.numbers.length > 0 && !slots.call));

  const size = $derived(compact ? "h-10 text-sm" : "h-11 text-sm");
  const BASE =
    "rounded-xl border-b-4 bg-linear-to-b font-extrabold leading-tight shadow-md shadow-black/30 ring-inset";
  // One weight for all: 500 → 600 gradients, a 800 edge, white text (amber, too light for
  // white, takes its own darkest text at the same contrast).
  const TONES = {
    envido: "from-sky-500 to-sky-600 text-white border-sky-800",
    quiero: "from-violet-500 to-violet-600 text-white border-violet-800",
    no_quiero: "from-teal-500 to-teal-600 text-white border-teal-800",
    raise: "from-amber-400 to-amber-500 text-amber-950 border-amber-700",
    neutral: "from-stone-500 to-stone-600 text-white border-stone-800",
    mazo: "from-slate-500 to-slate-600 text-white border-slate-800",
  };
  // The same families, waiting: an outline and its text, on the dark of the dock.
  const OUTLINE = "bg-slate-950/55 border-transparent";
  const WAITING: typeof TONES = {
    envido: `${OUTLINE} ring-sky-400 text-sky-100`,
    quiero: `${OUTLINE} ring-violet-400 text-violet-100`,
    no_quiero: `${OUTLINE} ring-teal-400 text-teal-100`,
    raise: `${OUTLINE} ring-amber-400 text-amber-100`,
    neutral: `${OUTLINE} ring-stone-400 text-stone-100`,
    mazo: `${OUTLINE} ring-slate-400 text-slate-100`,
  };
  const MAZO = new Set(["me_voy_al_mazo", "nos_vamos_al_mazo"]);
  const RAISES = new Set(["truco", "retruco", "vale_cuatro"]);

  /** A move's colour: its family's, the same in every slot and row. */
  function family(kind: ActionKind): keyof typeof TONES {
    if (MAZO.has(kind)) return "mazo";
    if (kind === "quiero" || kind === "aceptar_perdon") return "quiero";
    if (kind === "no_quiero") return "no_quiero";
    if (RAISES.has(kind)) return "raise";
    if (kind === "declarar" || /envido|flor/.test(kind)) return "envido";
    return "neutral";
  }
  /** A slot's: an outline while the viewer waits. */
  const slotTone = (kind: ActionKind) =>
    waiting ? `ring-2 ${WAITING[family(kind)]}` : `ring-1 ring-white/25 ${TONES[family(kind)]}`;
  function label(a: GameAction | null, fallback: string): string {
    if (!a) return fallback;
    if (a.kind === "declarar") return t("game.declareN", { n: a.number ?? 0 });
    return actionLabel(a);
  }
  function keyOf(a: GameAction | null): string | null {
    return showKeys && a ? keyHint(a.kind, keys) : null;
  }
  /** An extra's key: none on a skipped truco level (the truco key sings the next one). */
  function extraKey(a: GameAction): string | null {
    return RAISES.has(a.kind) ? null : keyOf(a);
  }
  function act(a: GameAction | null) {
    return a ? () => onAct(a) : null;
  }
</script>

<!-- The mazo: a card going down onto the deck; the whole team's has the team beside it. -->
{#snippet mazo(kind: string, small = false)}
  <svg
    viewBox="0 0 24 24"
    class={small ? "size-4" : "size-6"}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <rect x="5" y="13" width="14" height="8" rx="1.5" />
    <path d="M7 10.5h10" />
    <path d="M12 2.5v7" />
    <path d="M9 6.5l3 3 3-3" />
  </svg>
  {#if kind === "nos_vamos_al_mazo"}
    <svg
      viewBox="0 0 24 24"
      class={small ? "size-3" : "size-4"}
      fill="none"
      stroke="currentColor"
      stroke-width="2.25"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 21a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 6.5" />
    </svg>
  {/if}
{/snippet}

<!-- A slot shows its move, or greyed out the move it usually holds (`idle`). -->
{#snippet slot(a: GameAction | null, idle: ActionKind, testid: string)}
  {@const shown = a ?? { kind: idle }}
  {@const name = a ? label(a, ACTION_LABELS[idle]) : ACTION_LABELS[idle]}
  {#if MAZO.has(shown.kind)}
    <MoveButton
      onAct={act(a)}
      keyLabel={keyOf(a)}
      label={name}
      title={name}
      class="w-full px-1.5 {BASE} {size} {slotTone(shown.kind)}"
      {testid}>{@render mazo(shown.kind)}</MoveButton
    >
  {:else}
    <MoveButton
      onAct={act(a)}
      keyLabel={keyOf(a)}
      label={name}
      class="w-full px-1.5 text-balance {BASE} {size} {slotTone(shown.kind)}"
      {testid}
    />
  {/if}
{/snippet}

<svelte:window
  onpointerdown={(e) => {
    if (moreOpen && !(e.target instanceof Node && panel?.contains(e.target))) moreOpen = false;
  }}
  onkeydown={(e) => {
    if (e.key === "Escape") moreOpen = false;
  }}
/>

<div
  bind:this={panel}
  class="panel relative grid grid-cols-3 gap-2 {compact ? 'w-full max-w-sm' : 'w-80'}"
  role="group"
  aria-label={t("game.cantos")}
  data-testid="actions"
  data-waiting={waiting || undefined}
>
  {#each slots.envido as a, i (i)}
    {@render slot(a, (slots.flor ? FLOR_ROW : ENVIDO_ROW)[i], `slot-envido-${i}`)}
  {/each}
  {@render slot(slots.fold, "me_voy_al_mazo", "slot-fold")}
  {@render slot(slots.call, "quiero", "slot-call")}
  {@render slot(slots.raise, nextRaise, "slot-raise")}

  <!-- The rarer moves, and the other numbers to declare (a farol): the row stays when empty. -->
  <div
    class="col-span-3 flex {more
      ? 'min-h-10 gap-x-2'
      : 'min-h-8 gap-x-3'} flex-wrap items-center justify-center gap-y-2"
    role="group"
    aria-label={t("game.other")}
    data-testid="slot-extras"
  >
    {#if more}
      <!-- The row is in the same place with nothing in it, and the menu opens over the panel. -->
      <button
        type="button"
        class="flex min-h-9 items-center gap-1 rounded-full bg-white/15 px-4 text-sm font-bold text-white ring-1 ring-white/30 hover:bg-white/25 disabled:opacity-40"
        aria-haspopup="menu"
        aria-expanded={moreOpen}
        disabled={!anyMore}
        data-testid="more"
        onclick={() => (moreOpen = !moreOpen)}>{t("game.more")}</button
      >
    {/if}
    {#each slots.replies as a (a.kind)}
      <MoveButton
        onAct={() => onAct(a)}
        keyLabel={keyOf(a)}
        label={actionLabel(a)}
        class="min-h-9 rounded-2xl border-b-2 bg-linear-to-b px-3 leading-tight font-bold shadow shadow-black/30 ring-2 ring-amber-300 {TONES[
          family(a.kind)
        ]}"
      >
        <span class="flex flex-col text-left"
          ><span class="text-xs">{actionLabel(a)}</span>
          <span class="text-[0.65rem] font-medium opacity-90">{why(a.kind)}</span></span
        >
      </MoveButton>
    {/each}
    {#each more ? [] : slots.extras as a (a.kind)}
      {@const name = actionLabel(a)}
      <MoveButton
        onAct={() => onAct(a)}
        keyLabel={extraKey(a)}
        label={name}
        title={MAZO.has(a.kind) ? name : undefined}
        class="rounded-full border-b-2 bg-linear-to-b px-3 py-1 text-xs font-bold shadow shadow-black/30 {TONES[
          family(a.kind)
        ]}"
        >{#if MAZO.has(a.kind)}{@render mazo(a.kind, true)}{:else}{name}{/if}</MoveButton
      >
    {/each}
    {#if slots.numbers.length && slots.call}
      <button
        type="button"
        class="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white/85 ring-1 ring-white/20 hover:bg-white/25"
        aria-expanded={showNumbers}
        onclick={() => (showNumbers = !showNumbers)}>{t("game.otherNumber")}</button
      >
    {/if}
    {#if numbersOpen}
      <div class="flex flex-wrap justify-center gap-1" data-testid="numbers">
        {#each slots.numbers as a (a.number)}
          <MoveButton
            onAct={() => onAct(a)}
            label={String(a.number)}
            class="min-w-8 rounded-md border-b-2 bg-linear-to-b px-2 py-0.5 text-sm font-bold {TONES.envido}"
          />
        {/each}
      </div>
    {/if}
  </div>

  {#if more}
    <div
      class="absolute -inset-x-1 bottom-12 z-50 flex flex-col divide-y divide-white/10 overflow-hidden rounded-2xl bg-slate-900 text-white shadow-2xl ring-1 ring-white/25"
      role="menu"
      aria-label={t("game.more")}
      data-testid="more-menu"
      {...off(!moreOpen)}
    >
      {#each rows as r (r.kind)}
        {@const key = showKeys && !RAISES.has(r.kind) ? keyHint(r.kind, keys) : null}
        <button
          type="button"
          class="flex min-h-11 items-center gap-3 px-4 py-1.5 text-left enabled:hover:bg-white/10 enabled:active:bg-white/20 disabled:opacity-40"
          role="menuitem"
          disabled={!r.action}
          data-kind={r.kind}
          onclick={() => {
            moreOpen = false;
            if (r.action) onAct(r.action);
          }}
        >
          <span class="flex min-w-0 flex-1 flex-col leading-tight"
            ><span class="text-sm font-bold">{ACTION_LABELS[r.kind]}</span>
            <span class="text-xs text-white/70">{why(r.kind)}</span></span
          >
          {#if key}<kbd
              class="rounded bg-slate-950/85 px-1.5 font-mono text-[0.65rem] font-bold text-white/90 ring-1 ring-white/20"
              >{key}</kbd
            >{/if}
        </button>
      {/each}
    </div>
  {/if}
</div>
