<script lang="ts">
  import type { GameAction } from "$lib/api/client";
  import { panelSlots, sameAction } from "$lib/controls";
  import { ACTION_LABELS, actionLabel } from "$lib/game";
  import { t } from "$lib/i18n.svelte";
  import { keyHint } from "$lib/keys";
  import { bindings } from "$lib/profile.svelte";
  import HoldButton from "./HoldButton.svelte";

  /**
   * The moves, laid out like a poker client's action panel: every slot always in the same
   * place, invisible while it has nothing legal, so the panel never moves and a move is always
   * where it was last time. The envido row sits over the main row like a raise's bet sizes
   * (Falta envido is the all-in); the main row is fold / call / raise (No quiero or the mazo,
   * Quiero or your tanto, the next truco). The rarer moves get a row of their own below, kept
   * even when empty. Every button is held to confirm (HoldButton).
   */
  interface Props {
    /** The legal moves now (none while the table is behind). */
    actions: GameAction[];
    onAct: (action: GameAction) => void;
    /** The viewer's real tanto, the call slot while declaring. */
    tanto?: number | null;
    /** The move whose key is held at the table: its button fills. */
    pressing?: GameAction | null;
    /** Show each move's key (a computer). */
    showKeys?: boolean;
    /** Smaller buttons (the phone). */
    compact?: boolean;
  }

  let {
    actions,
    onAct,
    tanto = null,
    pressing = null,
    showKeys = false,
    compact = false,
  }: Props = $props();

  const keys = $derived(bindings());
  const slots = $derived(panelSlots(actions, tanto));
  let showNumbers = $state(false);
  $effect(() => {
    if (!slots.numbers.length) showNumbers = false;
  });
  // Without the real tanto among them (a spectator's view, a test), every number is in sight.
  const numbersOpen = $derived(showNumbers || (slots.numbers.length > 0 && !slots.call));

  const size = $derived(compact ? "h-10 text-sm" : "h-11 text-sm");
  const TONES = {
    fold: "bg-stone-200 text-stone-900",
    call: "bg-emerald-500 text-white ring-2 ring-emerald-200",
    raise: "bg-amber-400 text-amber-950 ring-2 ring-amber-200",
    envido: "bg-sky-200 text-sky-950 ring-2 ring-sky-100",
    extra: "bg-stone-200/90 text-stone-800",
    leave: "bg-stone-200/90 text-red-800",
  };

  function label(a: GameAction | null, fallback: string): string {
    if (!a) return fallback;
    if (a.kind === "declarar") return t("game.declareN", { n: a.number ?? 0 });
    return actionLabel(a);
  }
  function keyOf(a: GameAction | null): string | null {
    return showKeys && a ? keyHint(a.kind, keys) : null;
  }
  function act(a: GameAction | null) {
    return a ? () => onAct(a) : null;
  }
</script>

{#snippet slot(a: GameAction | null, fallback: string, tone: string, testid: string)}
  <HoldButton
    onAct={act(a)}
    pressing={sameAction(a, pressing)}
    keyLabel={keyOf(a)}
    label={label(a, fallback)}
    class="w-full rounded-xl px-1.5 leading-tight font-extrabold text-balance shadow-md {size} {tone}"
    {testid}
  />
{/snippet}

<div
  class="panel grid grid-cols-3 gap-1.5 {compact ? 'w-full max-w-sm' : 'w-80'}"
  role="group"
  aria-label={t("game.cantos")}
  data-testid="actions"
>
  {#each slots.envido as a, i (i)}
    {@render slot(
      a,
      ACTION_LABELS[(["envido", "real_envido", "falta_envido"] as const)[i]],
      TONES.envido,
      `slot-envido-${i}`,
    )}
  {/each}
  {@render slot(
    slots.fold,
    ACTION_LABELS.no_quiero,
    slots.fold && slots.fold.kind !== "no_quiero" && slots.fold.kind !== "son_buenas"
      ? TONES.leave
      : TONES.fold,
    "slot-fold",
  )}
  {@render slot(slots.call, ACTION_LABELS.quiero, TONES.call, "slot-call")}
  {@render slot(slots.raise, ACTION_LABELS.truco, TONES.raise, "slot-raise")}

  <!-- The rarer moves, and the other numbers to declare (a farol): the row stays when empty. -->
  <div
    class="col-span-3 flex min-h-8 flex-wrap items-center justify-center gap-1.5"
    role="group"
    aria-label={t("game.other")}
    data-testid="slot-extras"
  >
    {#each slots.extras as a (a.kind)}
      <HoldButton
        onAct={() => onAct(a)}
        pressing={sameAction(a, pressing)}
        keyLabel={keyOf(a)}
        label={actionLabel(a)}
        class="rounded-full px-3 py-1 text-xs font-bold shadow {a.kind.includes('mazo') ||
        a.kind === 'tapar'
          ? TONES.leave
          : TONES.extra}"
      />
    {/each}
    {#if slots.numbers.length && slots.call}
      <button
        type="button"
        class="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white/85 hover:bg-white/25"
        aria-expanded={showNumbers}
        onclick={() => (showNumbers = !showNumbers)}>{t("game.otherNumber")}</button
      >
    {/if}
    {#if numbersOpen}
      <div class="flex flex-wrap justify-center gap-1" data-testid="numbers">
        {#each slots.numbers as a (a.number)}
          <HoldButton
            onAct={() => onAct(a)}
            pressing={sameAction(a, pressing)}
            label={String(a.number)}
            class="min-w-8 rounded-md bg-stone-100 px-2 py-0.5 text-sm font-bold text-stone-900"
          />
        {/each}
      </div>
    {/if}
  </div>
</div>
