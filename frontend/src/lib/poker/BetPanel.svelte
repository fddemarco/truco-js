<script lang="ts">
  import MoveButton from "$lib/components/MoveButton.svelte";
  import { t } from "$lib/i18n.svelte";
  import { canBet, fit, fromSlider, ofPot, toSlider, type Spot } from "./bets";
  import { chips } from "./text";
  import type { PokerHint, PokerMove } from "./types";

  // A poker client's action panel: how much to bet above, and fold, check or call, and bet or
  // raise always in the same three places. A slot with nothing to do greys out where it is.
  let {
    spot,
    raising,
    stack,
    big,
    hint,
    keys,
    onMove,
  }: {
    /** This seat's turn; null when it isn't. */
    spot: Spot | null;
    /** There is a bet already: betting is raising. */
    raising: boolean;
    /** This seat's chips behind. */
    stack: number;
    big: number;
    hint: PokerHint | null;
    /** Show each move's key. */
    keys: boolean;
    onMove: (move: PokerMove) => void;
  } = $props();

  const options = $derived(spot?.options ?? null);
  const bets = $derived(canBet(options));
  let picked = $state<number | null>(null);
  // Each turn starts from the smallest bet, or from the hint's.
  $effect(() => {
    void spot;
    picked = hint?.to ?? null;
  });
  const to = $derived(options && bets ? fit(picked ?? 0, options) : 0);
  const max = $derived(options?.max_to ?? 0);
  const call = $derived(options?.call ?? 0);

  const sizes = $derived.by(() => {
    if (!spot || !bets) return null;
    return { min: options!.min_to ?? 0, half: ofPot(spot, 0.5), pot: ofPot(spot, 1), all: max };
  });
  const SIZES = [
    ["min", "poker.size.min"],
    ["half", "poker.size.half"],
    ["pot", "poker.size.pot"],
    ["all", "poker.allIn"],
  ] as const;

  const stayLabel = $derived(
    !options || !call
      ? t("poker.check")
      : call >= stack
        ? t("poker.callAllIn", { n: chips(call) })
        : t("poker.call", { n: chips(call) }),
  );
  const betLabel = $derived(
    !bets
      ? t(raising ? "poker.raiseWord" : "poker.betWord")
      : to === max
        ? t("poker.goAllIn", { n: chips(to) })
        : t(raising ? "poker.raise" : "poker.bet", { n: chips(to) }),
  );

  const fold = $derived(options && call ? () => onMove({ kind: "irse" }) : null);
  const stay = $derived(options ? () => onMove({ kind: call ? "igualar" : "pasar" }) : null);
  const bet = $derived(bets ? () => onMove({ kind: "apostar", to }) : null);

  function change(by: number) {
    if (options && bets) picked = fit(to + by * big, options);
  }

  function onKey(e: KeyboardEvent) {
    if (!options || e.altKey || e.ctrlKey || e.metaKey) return;
    const on = e.target instanceof HTMLElement ? e.target : null;
    if (on?.closest("dialog, [role=dialog], input, textarea, select")) return;
    const key = e.key.toLowerCase();
    if (key === "arrowright" || key === "arrowup") change(1);
    else if (key === "arrowleft" || key === "arrowdown") change(-1);
    else if (!e.repeat && key === "q") fold?.();
    else if (!e.repeat && key === "e") stay?.();
    else if (!e.repeat && key === "r") bet?.();
    else return;
    e.preventDefault();
  }

  const lit = (on: boolean) => (on ? "outline-3 outline-offset-2 outline-emerald-300" : "");
  const move = "min-h-12 rounded-xl px-1.5 text-sm font-bold text-white shadow sm:text-base";
</script>

<svelte:window onkeydown={onKey} />

<div class="flex w-full flex-col gap-2" data-testid="bet-panel">
  <div class="flex items-center gap-1.5" class:off={!bets}>
    <button
      type="button"
      class="step"
      disabled={!bets || to <= (options?.min_to ?? 0)}
      aria-label={t("poker.less")}
      onclick={() => change(-1)}>−</button
    >
    <input
      type="range"
      min="0"
      max="1"
      step="0.002"
      class="min-w-0 flex-1 accent-amber-400"
      disabled={!bets}
      aria-label={t("poker.amount")}
      aria-valuetext={chips(to)}
      value={options && bets ? toSlider(to, options) : 0}
      oninput={(e) => options && (picked = fromSlider(Number(e.currentTarget.value), options))}
    />
    <button
      type="button"
      class="step"
      disabled={!bets || to >= max}
      aria-label={t("poker.more")}
      onclick={() => change(1)}>+</button
    >
  </div>
  <div class="grid grid-cols-4 gap-1.5">
    {#each SIZES as [id, label] (id)}
      <button
        type="button"
        class="min-h-9 rounded-lg px-1 text-xs font-semibold transition disabled:opacity-40 {sizes &&
        to === sizes[id]
          ? 'bg-amber-300/35 ring-1 ring-amber-300'
          : 'bg-black/30 hover:bg-black/45'}"
        disabled={!sizes}
        aria-pressed={sizes ? to === sizes[id] : false}
        onclick={() => sizes && (picked = sizes[id])}>{t(label)}</button
      >
    {/each}
  </div>
  <div class="grid grid-cols-3 gap-2">
    <MoveButton
      label={t("poker.fold")}
      keyLabel={keys && fold ? "Q" : null}
      onAct={fold}
      testid="fold"
      class="{move} border-b-4 border-teal-800 bg-linear-to-b from-teal-500 to-teal-600 {lit(
        hint?.kind === 'irse',
      )}"
    />
    <MoveButton
      label={stayLabel}
      keyLabel={keys && stay ? "E" : null}
      onAct={stay}
      testid="stay"
      class="{move} border-b-4 border-violet-800 bg-linear-to-b from-violet-500 to-violet-600 {lit(
        hint?.kind === 'pasar' || hint?.kind === 'igualar',
      )}"
    />
    <MoveButton
      label={betLabel}
      keyLabel={keys && bet ? "R" : null}
      onAct={bet}
      testid="bet"
      class="{move} border-b-4 border-amber-800 bg-linear-to-b from-amber-400 to-amber-500 text-amber-950! {lit(
        hint?.kind === 'apostar',
      )}"
    />
  </div>
</div>

<style>
  .step {
    min-width: 2.75rem;
    min-height: 2.25rem;
    border-radius: 0.5rem;
    background: rgb(0 0 0 / 0.3);
    font-size: 1.25rem;
    font-weight: 700;
    line-height: 1;
    touch-action: manipulation;
  }
  .step:not(:disabled):hover {
    background: rgb(0 0 0 / 0.45);
  }
  .step:disabled,
  .off input {
    opacity: 0.4;
  }
</style>
