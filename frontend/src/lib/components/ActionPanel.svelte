<script lang="ts">
  import type { ActionKind, GameAction } from "$lib/api/client";
  import { panelSlots } from "$lib/controls";
  import { ACTION_LABELS, actionLabel } from "$lib/game";
  import { t } from "$lib/i18n.svelte";
  import { keyHint } from "$lib/keys";
  import { bindings } from "$lib/profile.svelte";
  import Icon from "./Icon.svelte";
  import MoveButton from "./MoveButton.svelte";

  /**
   * The moves, laid out like a poker client's action panel: every slot always in the same
   * place, greyed out and disabled while it has nothing legal (showing the move it usually
   * holds), so the panel never moves and a move is always where it was last time. The envido row sits over the main row like a raise's bet sizes
   * (Falta envido is the all-in); the main row is fold / call / raise (No quiero or the mazo,
   * Quiero or your tanto, the next truco). The rarer moves get a row of their own below, kept
   * even when empty; in the interactive mode (`expands`), which has many, an arrow there shows
   * and hides them in a layer over the cards, in the same style, so nothing else moves. A move is made at once (a click, a tap or its key).
   *
   * Colours tell the families apart without favouring any of them: every slot has the same
   * weight (one saturation, one brightness, white text), so no move looks like the right one.
   * No green "go" or red "stop" (Quiero violet, No quiero teal), nothing dimmed (the mazo is
   * slate, not a darker "give up"), and none of the teams' colours (indigo, rose). The envido
   * is sky, the truco ladder amber; the mazo is an icon.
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
    /** The rarer moves wait behind an arrow (the interactive mode). */
    expands?: boolean;
    /** The way to the señas (a phone, in a game that has them): your own face making one. */
    senas?: { face: string; style?: string; open: boolean; onOpen: () => void } | null;
  }

  let {
    actions,
    onAct,
    tanto = null,
    showKeys = false,
    compact = false,
    trucoLevel = 0,
    florPending = false,
    expands = false,
    senas = null,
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
  let expanded = $state(false);
  // Nothing left to show (the table moved on): it opens closed next time.
  $effect(() => {
    if (!slots.extras.length) expanded = false;
  });
  // Without the real tanto among them (a spectator's view, a test), every number is in sight.
  const numbersOpen = $derived(showNumbers || (slots.numbers.length > 0 && !slots.call));

  const size = $derived(compact ? "h-10 text-sm" : "h-11 text-sm");
  const BASE =
    "rounded-xl border-b-4 bg-linear-to-b font-extrabold leading-tight shadow-md shadow-black/30 ring-1 ring-white/25 ring-inset";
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
  const MAZO = new Set(["me_voy_al_mazo", "nos_vamos_al_mazo"]);
  const RAISES = new Set(["truco", "retruco", "vale_cuatro"]);
  // The whole canto ("Quiero vale cuatro") doesn't fit in a third of the panel. It is still what
  // the player says out loud at the table.
  const SHORT: Partial<Record<ActionKind, string>> = {
    retruco: "Retruco",
    vale_cuatro: "Vale cuatro",
  };

  /** A move's colour: its family's, the same in every slot and row. */
  function tone(a: Pick<GameAction, "kind"> | null, fallback: keyof typeof TONES): string {
    if (!a) return TONES[fallback];
    if (MAZO.has(a.kind)) return TONES.mazo;
    if (a.kind === "quiero" || a.kind === "aceptar_perdon") return TONES.quiero;
    if (a.kind === "no_quiero") return TONES.no_quiero;
    if (RAISES.has(a.kind)) return TONES.raise;
    if (a.kind === "declarar" || /envido|flor/.test(a.kind)) return TONES.envido;
    return TONES.neutral;
  }
  function label(a: GameAction): string {
    if (a.kind === "declarar") return t("game.declareN", { n: a.number ?? 0 });
    return SHORT[a.kind] ?? actionLabel(a);
  }
  function keyOf(a: GameAction | null): string | null {
    return showKeys && a ? keyHint(a.kind, keys) : null;
  }
  /** An extra's key: none on a skipped truco level (the truco key sings the next one). */
  function extraKey(a: GameAction): string | null {
    return RAISES.has(a.kind) ? null : keyOf(a);
  }
  function act(a: GameAction | null) {
    if (!a) return null;
    return () => {
      expanded = false;
      onAct(a);
    };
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
{#snippet slot(a: GameAction | null, idle: ActionKind, testid: string, extra = false)}
  {@const shown = a ?? { kind: idle }}
  {@const name = a ? label(a) : (SHORT[idle] ?? ACTION_LABELS[idle])}
  {#if MAZO.has(shown.kind)}
    <MoveButton
      onAct={act(a)}
      keyLabel={keyOf(a)}
      label={name}
      title={name}
      class="w-full px-1.5 {BASE} {size} {tone(shown, 'mazo')}"
      {testid}>{@render mazo(shown.kind)}</MoveButton
    >
  {:else}
    <MoveButton
      onAct={act(a)}
      keyLabel={extra ? extraKey(a!) : keyOf(a)}
      label={name}
      class="w-full px-1.5 text-balance {BASE} {size} {tone(shown, 'neutral')}"
      {testid}
    />
  {/if}
{/snippet}

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape") expanded = false;
  }}
/>

<div
  class="panel relative grid grid-cols-3 gap-2 {expanded ? 'z-40' : ''} {compact
    ? 'mx-auto w-full max-w-sm'
    : 'w-80 max-w-full'}"
  role="group"
  aria-label={t("game.cantos")}
  data-testid="actions"
>
  {#if expands && expanded}
    <!-- A layer over the cards: nothing under it moves, and a touch outside only closes it (it
         doesn't play the card it lands on). -->
    <button
      type="button"
      class="fixed inset-0 cursor-default"
      tabindex="-1"
      aria-label={t("help.close")}
      data-testid="more-backdrop"
      onclick={() => (expanded = false)}
    ></button>
    <div
      class="absolute -inset-x-1.5 bottom-full mb-1.5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-900/90 p-1.5 shadow-xl ring-1 ring-white/20"
      data-testid="more-moves"
    >
      {#each slots.extras as a (a.kind)}
        {@render slot(a, a.kind, `extra-${a.kind}`, true)}
      {/each}
    </div>
  {/if}
  {#each slots.envido as a, i (i)}
    {@render slot(a, (slots.flor ? FLOR_ROW : ENVIDO_ROW)[i], `slot-envido-${i}`)}
  {/each}
  {@render slot(slots.fold, "me_voy_al_mazo", "slot-fold")}
  {@render slot(slots.call, "quiero", "slot-call")}
  {@render slot(slots.raise, nextRaise, "slot-raise")}

  <!-- The señas keep the first place of the last row: open to see them even when none can be made. -->
  {#if senas}
    <button
      type="button"
      class="flex h-8 items-center justify-center gap-1.5 px-1.5 text-sm select-none {BASE} {TONES.neutral}"
      aria-haspopup="dialog"
      aria-expanded={senas.open}
      data-testid="sena-button"
      onclick={senas.onOpen}
    >
      <img
        src={senas.face}
        style={senas.style}
        alt=""
        class="size-6 rounded-full bg-white/85 object-cover"
        draggable="false"
      />
      {t("touch.senas")}
    </button>
  {/if}
  <!-- The rarer moves, and the other numbers to declare (a farol): the row stays when empty. -->
  <div
    class="relative flex min-h-8 flex-wrap items-center justify-center gap-y-2 {senas
      ? 'col-span-2 gap-x-1.5'
      : 'col-span-3 gap-x-3'}"
    role="group"
    aria-label={t("game.other")}
    data-testid="slot-extras"
  >
    {#if expands}
      <button
        type="button"
        class="flex h-8 w-14 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/20 hover:bg-white/25 disabled:opacity-40"
        aria-label={t("game.more")}
        aria-expanded={expanded}
        disabled={!slots.extras.length}
        data-testid="more"
        onclick={() => (expanded = !expanded)}
        ><Icon name="chevronRight" class="size-5 {expanded ? 'rotate-90' : '-rotate-90'}" /></button
      >
    {/if}
    {#each expands ? slots.replies : [...slots.replies, ...slots.extras] as a (a.kind)}
      {@const name = label(a)}
      <MoveButton
        onAct={() => onAct(a)}
        keyLabel={extraKey(a)}
        label={name}
        title={MAZO.has(a.kind) ? name : undefined}
        class="rounded-full border-b-2 bg-linear-to-b px-3 py-1 text-xs font-bold shadow shadow-black/30 {tone(
          a,
          'neutral',
        )}"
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
</div>
