<script lang="ts">
  import Avatar from "$lib/components/Avatar.svelte";
  import { t } from "$lib/i18n.svelte";
  import NextGame from "$lib/table/NextGame.svelte";
  import Tile from "./Tile.svelte";
  import { eventText } from "./text";
  import type { WordboardView } from "./types";

  // The match is over: who won, how it ended, and each score with what the tiles left in
  // hand took from it (P7.3).
  let { view }: { view: WordboardView } = $props();

  const standings = $derived([...view.seats].sort((a, b) => b.score - a.score));
  const names = $derived(view.winners.map((seat) => view.seats[seat].name));
  const how = $derived(view.events.findLast((e) => e.kind === "fin"));
  const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3" role="dialog">
  <section
    class="theme-table table-glass flex max-h-full w-full max-w-md flex-col rounded-2xl p-4"
    data-testid="end"
  >
    <h2 class="text-center text-2xl font-black text-amber-300">
      {names.length > 1
        ? t("wordboard.tied", { names: names.join(", ") })
        : t("wordboard.won", { name: names[0] ?? "" })}
    </h2>
    {#if how}
      <p class="mt-1 text-center text-sm text-amber-100/80">{eventText(how, view)}</p>
    {/if}
    <ol class="mt-3 min-h-0 space-y-2 overflow-y-auto">
      {#each standings as s (s.seat)}
        <li
          class="flex items-center gap-2 rounded-xl p-2 {view.winners.includes(s.seat)
            ? 'bg-amber-400/20'
            : 'bg-black/20'}"
          data-testid="result-{s.seat}"
        >
          <Avatar character={s.character} label={s.name} class="w-9" />
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold">{s.name}</p>
            <p class="flex items-center gap-1 text-xs text-amber-100/70">
              {#each s.left ?? [] as letter, i (i)}
                <span class="w-5"><Tile {letter} language={view.language} /></span>
              {/each}
              {#if s.adjustment}<span class="ml-1 tabular-nums">{signed(s.adjustment)}</span>{/if}
            </p>
          </div>
          <span class="text-2xl font-black tabular-nums">{s.score}</span>
        </li>
      {/each}
    </ol>
    <div class="mt-4"><NextGame {view} /></div>
  </section>
</div>
