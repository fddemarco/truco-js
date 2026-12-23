<script lang="ts">
  import Avatar from "$lib/components/Avatar.svelte";
  import { t } from "$lib/i18n.svelte";
  import NextGame from "$lib/table/NextGame.svelte";
  import { COLOURS } from "./board";
  import type { LudoView } from "./types";

  // The partida is over: who won, and how far the others got (L7.2).
  let { view }: { view: LudoView } = $props();
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3" role="dialog">
  <section
    class="theme-table table-glass flex max-h-full w-full max-w-sm flex-col rounded-2xl p-4"
    data-testid="end"
  >
    <h2 class="text-center text-2xl font-black text-amber-300">
      {t("ludo.won", { name: view.seats[view.winner ?? 0].name })}
    </h2>
    <ol class="mt-3 min-h-0 space-y-2 overflow-y-auto">
      {#each (view.ranking ?? []).map((seat) => view.seats[seat]) as s, i (s.seat)}
        <li class="flex items-center gap-3 rounded-xl bg-black/25 px-3 py-2 text-amber-50">
          <b class="w-5 text-right tabular-nums">{i + 1}</b>
          <span class="rounded-full" style="box-shadow: 0 0 0 3px {COLOURS[s.arm]}">
            <Avatar character={s.character} label={s.name} class="w-9" />
          </span>
          <span class="min-w-0 flex-1 truncate font-semibold">{s.name}</span>
          <span class="text-sm text-amber-100/80 tabular-nums">
            {t("ludo.homeCount", { n: s.home, all: view.fichas })}
          </span>
        </li>
      {/each}
    </ol>
    <div class="mt-4"><NextGame {view} /></div>
  </section>
</div>
