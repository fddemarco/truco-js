<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import NextGame from "$lib/table/NextGame.svelte";
  import House from "./House.svelte";
  import type { CasitaView } from "./types";

  // Between hands: everyone's casita, the most cards first (R6.3); once someone won enough
  // hands, who won and where to go next.
  let { view }: { view: CasitaView } = $props();

  const result = $derived(view.last_hand!);
  const ranking = $derived(
    [...view.seats].sort((a, b) => result.cards[b.seat] - result.cards[a.seat]),
  );
  const most = $derived(Math.max(...result.cards));
  const title = $derived.by(() => {
    if (view.finished && view.winner !== null && view.winner !== undefined)
      return t("casita.won", { name: view.seats[view.winner].name });
    return result.winner === null || result.winner === undefined
      ? t("casita.tie", { n: most })
      : t("casita.handWon", { name: view.seats[result.winner].name });
  });
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3" role="dialog">
  <section
    class="theme-table table-glass max-h-full w-full max-w-md overflow-y-auto rounded-2xl p-4"
    data-testid="result"
  >
    <h2 class="mb-3 text-center text-2xl font-black text-balance text-amber-300">{title}</h2>
    <ol class="space-y-3">
      {#each ranking as s (s.seat)}
        {@const cards = result.cards[s.seat]}
        <li class="flex items-center gap-3" data-testid="result-{s.seat}">
          <House top={s.top ?? null} count={cards} owner={s.name} width="2.2rem" />
          <div class="min-w-0 flex-1">
            <div class="flex justify-between gap-2 text-sm">
              <span class="truncate font-semibold">{s.name}</span>
              <span class="font-black tabular-nums">{t("casita.cards", { n: cards })}</span>
            </div>
            <div class="mt-1 h-2 rounded-full bg-black/30">
              <div
                class="h-full rounded-full {s.seat === result.winner
                  ? 'bg-amber-300'
                  : 'bg-amber-100/40'}"
                style="width: {(cards / Math.max(most, 1)) * 100}%"
              ></div>
            </div>
            {#if view.target > 1}
              <p class="mt-1 text-xs text-amber-100/70">
                {t("casita.handsWon", { n: view.score[s.seat], target: view.target })}
              </p>
            {/if}
          </div>
        </li>
      {/each}
    </ol>
    {#if view.finished}
      <div class="mt-4"><NextGame {view} /></div>
    {:else}
      <p class="mt-3 text-center text-xs text-amber-100/60">{t("casita.next")}</p>
    {/if}
  </section>
</div>
