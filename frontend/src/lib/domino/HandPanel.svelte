<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import NextGame from "$lib/table/NextGame.svelte";
  import DominoTile from "./DominoTile.svelte";
  import { teamName } from "./text";
  import { pips, type DominoView } from "./types";

  // Between hands: how the last one ended (D6), the tiles everyone was left with, what it
  // scored (D7) and the score; once someone reached the target, who won and where to go next.
  let { view }: { view: DominoView } = $props();

  const hand = $derived(view.last_hand!);
  const won = $derived(view.finished && view.winner !== null && view.winner !== undefined);
  const outcome = $derived(
    hand.winner === null || hand.winner === undefined
      ? t("domino.hand.tie")
      : t("domino.hand.wins", {
          name: teamName(view, hand.winner),
          points: hand.points[hand.winner],
        }),
  );
  const teams = $derived(Array.from({ length: view.teams }, (_, i) => i));
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3" role="dialog">
  <section
    class="theme-table table-glass max-h-full w-full max-w-md overflow-y-auto rounded-2xl p-4"
    data-testid="hand-result"
  >
    {#if won}
      <h2 class="mb-2 text-center text-2xl font-black text-amber-300">
        {t("domino.won", { name: teamName(view, view.winner!) })}
      </h2>
    {/if}
    <h3 class="text-center text-lg font-black">
      {hand.out === null || hand.out === undefined ? t("domino.hand.cierre") : t("domino.domino")}
    </h3>
    <p class="mb-3 text-center text-sm font-semibold text-amber-200">{outcome}</p>

    <ul class="space-y-2 border-y border-amber-100/20 py-3">
      {#each view.seats as s (s.seat)}
        {@const left = hand.left[s.seat]}
        <li class="text-sm" data-testid="left-{s.seat}">
          <div class="flex justify-between gap-2">
            <span class="font-semibold">{s.name}</span>
            <span class="text-amber-100/70 tabular-nums"
              >{left.length
                ? t("domino.hand.pips", { n: pips(left) })
                : t("domino.hand.none")}</span
            >
          </div>
          {#if left.length}
            <div class="mt-1 flex flex-wrap gap-1">
              {#each left as tile, i (i)}
                <DominoTile a={tile.a} b={tile.b} class={left.length > 10 ? "w-4" : "w-6"} />
              {/each}
            </div>
          {/if}
        </li>
      {/each}
    </ul>

    <table class="mt-2 w-full text-sm">
      <tbody>
        {#each teams as team (team)}
          <tr>
            <td class="py-1 font-semibold">{teamName(view, team)}</td>
            <td class="py-1 text-right text-amber-300 tabular-nums"
              >{hand.points[team] ? `+${hand.points[team]}` : ""}</td
            >
            <td class="w-24 py-1 text-right text-lg font-black tabular-nums"
              >{view.score[team]}<span class="text-xs text-amber-100/50"> / {view.target}</span></td
            >
          </tr>
        {/each}
      </tbody>
    </table>
    {#if view.finished}
      <div class="mt-4"><NextGame {view} /></div>
    {:else}
      <p class="mt-3 text-center text-xs text-amber-100/60">{t("domino.hand.next")}</p>
    {/if}
  </section>
</div>
