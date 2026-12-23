<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import NextGame from "$lib/table/NextGame.svelte";
  import type { BackgammonView } from "./types";

  // A partida is over: who won it, why it is worth that, and the score. Once someone reached
  // the target, who won the partido and where to go next.
  let { view }: { view: BackgammonView } = $props();
  const last = $derived(view.last!);
  const nameOf = (seat: number) => view.seats[seat].name;
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3" role="dialog">
  <section
    class="theme-table table-glass max-h-full w-full max-w-md overflow-y-auto rounded-2xl p-4"
    data-testid="end"
  >
    <h2 class="text-center text-2xl font-black text-amber-300">
      {view.winner !== null && view.winner !== undefined
        ? t("backgammon.won", { name: nameOf(view.winner) })
        : t("backgammon.partidaWon", { name: nameOf(last.winner) })}
    </h2>
    <p class="mt-1 text-center text-sm font-semibold">{t(`backgammon.win.${last.win}`)}</p>
    {#if last.cube > 1}
      <p class="text-center text-sm text-amber-100/70">
        {t("backgammon.withCube", { n: last.cube })}
      </p>
    {/if}
    <table class="mt-3 w-full border-t border-amber-100/20">
      <tbody>
        {#each view.seats as s (s.seat)}
          <tr>
            <td class="pt-2 font-semibold">{s.name}</td>
            <td class="pt-2 text-right text-amber-300 tabular-nums"
              >{s.seat === last.winner ? `+${last.points}` : ""}</td
            >
            {#if view.target > 1}
              <td class="w-24 pt-2 text-right text-lg font-black tabular-nums"
                >{view.score[s.seat]}<span class="text-xs text-amber-100/50">
                  / {view.target}</span
                ></td
              >
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
    {#if view.finished}
      <div class="mt-4"><NextGame {view} /></div>
    {:else}
      <p class="mt-3 text-center text-xs text-amber-100/60">{t("backgammon.next")}</p>
    {/if}
  </section>
</div>
