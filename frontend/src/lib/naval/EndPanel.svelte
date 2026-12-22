<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import NextGame from "$lib/table/NextGame.svelte";
  import SeaChart from "./SeaChart.svelte";
  import { other, seaOf, type Side } from "./show";
  import type { NavalView } from "./types";

  // The partida is over: who won, and both seas with every ship (N6.3).
  let { view, names, near }: { view: NavalView; names: readonly [string, string]; near: number } =
    $props();
  const winner = $derived(view.winners[0]);
  /** The shots at a sea are its rival's. */
  const shots = (seat: number) => {
    const { hits, water } = view.seats[seat];
    return { hits: hits.length, shots: hits.length + water.length };
  };
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3" role="dialog">
  <section
    class="theme-table table-glass flex max-h-full w-full max-w-2xl flex-col rounded-2xl p-4"
    data-testid="end"
  >
    <h2 class="text-center text-2xl font-black text-amber-300">
      {winner === view.me
        ? t("naval.youWon")
        : t("naval.won", { name: view.seats[winner]?.name ?? "" })}
    </h2>
    <div class="mt-3 grid min-h-0 grid-cols-2 gap-3 overflow-y-auto">
      {#each [near, other(near as Side)] as seat, i (seat)}
        <figure class="min-w-0 text-center">
          <div class="mx-auto max-w-[max(9rem,calc(100dvh-15rem))]">
            <SeaChart sea={seaOf(view, seat)} label={names[i]} />
          </div>
          <figcaption class="mt-1.5 text-sm">
            <b class="block truncate">{names[i]}</b>
            <span class="text-amber-100/80">
              {view.seats[other(seat as Side)].name}: {t("naval.accuracy", shots(seat))}
            </span>
          </figcaption>
        </figure>
      {/each}
    </div>
    <div class="mt-4"><NextGame {view} /></div>
  </section>
</div>
