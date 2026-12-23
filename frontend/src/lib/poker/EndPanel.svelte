<script lang="ts">
  import Avatar from "$lib/components/Avatar.svelte";
  import { t } from "$lib/i18n.svelte";
  import NextGame from "$lib/table/NextGame.svelte";
  import Chips from "./Chips.svelte";
  import type { PokerView } from "./types";

  // The partida is over: who won and where everyone finished (H9).
  let { view }: { view: PokerView } = $props();
  const table = $derived([...view.seats].sort((a, b) => (a.place ?? 0) - (b.place ?? 0)));
  const winner = $derived(table[0]);
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3" role="dialog">
  <section
    class="theme-table table-glass max-h-full w-full max-w-sm overflow-y-auto rounded-2xl p-4"
    data-testid="end"
  >
    <h2 class="text-center text-2xl font-black text-amber-300">
      {t("poker.won", { name: winner.name })}
    </h2>
    <ol class="mt-3 divide-y divide-amber-100/15">
      {#each table as s (s.seat)}
        <li
          class="flex items-center gap-3 py-1.5 {s.seat === view.me ? 'font-bold' : ''}"
          data-testid="place-{s.place}"
        >
          <span class="w-8 text-right font-black text-amber-200 tabular-nums"
            >{t("poker.place", { n: s.place ?? 0 })}</span
          >
          <Avatar character={s.character} label={s.name} class="w-9" />
          <span class="min-w-0 flex-1 truncate">{s.name}</span>
          {#if s.chips}<Chips n={s.chips} class="text-sm" />{/if}
        </li>
      {/each}
    </ol>
    <p class="mt-2 text-center text-xs text-amber-100/60">
      {t("poker.hands", { n: view.hand_number })}
    </p>
    <div class="mt-3"><NextGame {view} /></div>
  </section>
</div>
