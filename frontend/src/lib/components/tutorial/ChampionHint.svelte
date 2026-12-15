<script lang="ts">
  import type { GameAction } from "$lib/api/client";
  import MarkerBadge from "$lib/components/MarkerBadge.svelte";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import { actionLabel } from "$lib/game";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { Suit } from "$lib/cards";
  import type { Label } from "$lib/bots/roster";
  import type { Marker } from "$lib/api/client";

  // Assisted mode: the champion pops up over the table on the player's turn and says the card
  // or canto it would play. It can be folded down to its badge, and "Hacerlo" plays the move.
  let {
    action,
    name,
    marker,
    elo,
    onAct,
  }: {
    action: GameAction | null;
    name: Label;
    marker: Marker;
    elo: number;
    onAct?: (action: GameAction) => void;
  } = $props();

  let folded = $state(false);
  const card = $derived(action?.kind === "jugar" ? action.card : null);
</script>

{#if action}
  <aside
    class="theme-table pointer-events-auto fixed top-14 right-3 z-[58] flex max-w-[min(20rem,calc(100vw-1.5rem))] items-end gap-2 md:top-auto md:right-5 md:bottom-40"
    aria-live="polite"
    data-testid="champion-hint"
  >
    {#if !folded}
      <div class="hint-pop table-glass relative rounded-2xl rounded-br-sm p-3 text-sm shadow-xl">
        <p class="text-xs font-bold tracking-wider text-amber-300 uppercase">
          {t("assist.title", { name: name[i18n.locale] })}
        </p>
        <div class="mt-1 flex items-center gap-3">
          {#if card}
            <PlayingCard number={card.number} suit={card.suit as Suit} class="w-12 shrink-0" />
            <p class="text-amber-50">
              {t("assist.play")} <strong>{actionLabel(action)}</strong>.
            </p>
          {:else}
            <p class="text-amber-50">
              {t("assist.say")} <strong>{actionLabel(action)}</strong>.
            </p>
          {/if}
        </div>
        <div class="mt-2 flex justify-end gap-2">
          <button type="button" class="btn text-xs" onclick={() => (folded = true)}>
            {t("assist.hide")}
          </button>
          {#if onAct}
            <button type="button" class="btn btn-primary text-xs" onclick={() => onAct(action)}>
              {t("assist.do")}
            </button>
          {/if}
        </div>
      </div>
    {/if}
    <button
      type="button"
      class="relative shrink-0"
      title={`${name[i18n.locale]} · ${t("play.elo", { elo })}`}
      aria-label={folded ? t("assist.show") : name[i18n.locale]}
      aria-expanded={!folded}
      onclick={() => (folded = !folded)}
    >
      <span
        class="hint-bob flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-amber-600 shadow-lg ring-2 ring-amber-200/60"
      >
        <img src="/ui/bot.svg" alt="" class="h-10 w-10" />
      </span>
      <MarkerBadge {marker} />
    </button>
  </aside>
{/if}

<style>
  .hint-pop {
    animation: pop 0.25s ease-out both;
    transform-origin: bottom right;
  }
  .hint-bob {
    animation: bob 0.4s ease-out both;
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.85) translateY(6px);
    }
  }
  @keyframes bob {
    from {
      transform: translateY(12px) scale(0.8);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hint-pop,
    .hint-bob {
      animation: none;
    }
  }
</style>
