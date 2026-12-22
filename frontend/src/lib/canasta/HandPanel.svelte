<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import NextGame from "$lib/table/NextGame.svelte";
  import CardFace from "./Card.svelte";
  import { teamName } from "./text";
  import { cardKeys, type CanastaView, type Card } from "./types";

  // Between hands: who cut, what each team scored line by line (K10), the cards everyone was
  // left with and the score; once someone reached the target, who won and where to go next.
  let { view }: { view: CanastaView } = $props();

  const hand = $derived(view.last_hand!);
  const won = $derived(view.finished && view.winner !== null && view.winner !== undefined);
  const teams = $derived(Array.from({ length: view.teams }, (_, i) => i));
  const outcome = $derived(
    hand.cutter === null || hand.cutter === undefined
      ? t("canasta.hand.noCut")
      : t(hand.hidden ? "canasta.hand.hidden" : "canasta.hand.cut", {
          name: view.seats[hand.cutter].name,
        }),
  );
  const ROWS = [
    ["cards", "canasta.hand.cards"],
    ["canastas", "canasta.hand.canastas"],
    ["red_threes", "canasta.hand.redThrees"],
    ["cut", "canasta.hand.cutPoints"],
    ["left", "canasta.hand.left"],
  ] as const;
  const signed = (points: number) => (points > 0 ? `+${points}` : points < 0 ? `−${-points}` : "0");
  const holding = $derived(view.seats.filter((s) => hand.left[s.seat]?.length));
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3" role="dialog">
  <section
    class="theme-table table-glass max-h-full w-full max-w-md overflow-y-auto rounded-2xl p-4"
    data-testid="hand-result"
  >
    {#if won}
      <h2 class="mb-1 text-center text-2xl font-black text-amber-300">
        {t("canasta.won", { name: teamName(view, view.winner!) })}
      </h2>
    {/if}
    <h3 class="mb-2 text-center text-lg font-black">{outcome}</h3>

    <table class="w-full table-fixed text-sm tabular-nums">
      <thead>
        <tr class="align-bottom">
          <td class="w-[34%]"></td>
          {#each teams as team (team)}
            <th class="px-1 pb-1 text-right font-semibold break-words" scope="col"
              >{teamName(view, team)}</th
            >
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each ROWS as [key, label] (key)}
          <tr>
            <th class="py-0.5 text-left font-normal text-amber-100/75" scope="row">{t(label)}</th>
            {#each teams as team (team)}
              {@const points = key === "left" ? -hand.counts[team].left : hand.counts[team][key]}
              <td
                class="px-1 text-right {points < 0
                  ? 'text-rose-200'
                  : points
                    ? ''
                    : 'text-amber-100/40'}">{signed(points)}</td
              >
            {/each}
          </tr>
        {/each}
        <tr class="border-t border-amber-100/20 font-bold text-amber-300">
          <th class="py-1 text-left" scope="row">{t("canasta.hand.points")}</th>
          {#each teams as team (team)}
            <td class="px-1 text-right" data-testid="points-{team}"
              >{signed(hand.counts[team].points)}</td
            >
          {/each}
        </tr>
        <tr class="text-lg font-black">
          <th class="text-left" scope="row"
            >{t("canasta.hand.score")}
            <span class="text-xs font-normal text-amber-100/50">/ {view.target}</span></th
          >
          {#each teams as team (team)}
            <td class="px-1 text-right">{view.score[team]}</td>
          {/each}
        </tr>
      </tbody>
    </table>

    {#if holding.length}
      <ul class="mt-3 space-y-1.5 border-t border-amber-100/20 pt-2">
        {#each holding as s (s.seat)}
          {@const left = hand.left[s.seat] as Card[]}
          <li class="flex items-center gap-2 text-sm" data-testid="left-{s.seat}">
            <span class="w-20 shrink-0 truncate font-semibold">{s.name}</span>
            <!-- every card shows its corner, however many there are -->
            <span class="flex min-w-0 flex-1 pr-5">
              {#each cardKeys(left) as key, i (key)}
                <span class="min-w-0 flex-[0_1_1.1rem]">
                  <CardFace card={left[i]} class="w-7 max-w-none" />
                </span>
              {/each}
            </span>
          </li>
        {/each}
      </ul>
    {/if}
    {#if view.finished}
      <div class="mt-4"><NextGame {view} /></div>
    {:else}
      <p class="mt-3 text-center text-xs text-amber-100/60">{t("canasta.hand.next")}</p>
    {/if}
  </section>
</div>
