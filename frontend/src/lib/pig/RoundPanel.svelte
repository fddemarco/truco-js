<script lang="ts">
  import { WORDS } from "./rules";
  import { inLocale, t } from "$lib/i18n.svelte";
  import { numberName } from "./text";
  import { type PigView } from "./types";
  import NextGame from "$lib/table/NextGame.svelte";

  // Between rounds: who had pig, the hands in the order they went down (and how long
  // each took), who got a letter; once the match is over, the pig (or, with
  // elimination, the winner) and where to go next.
  let { view }: { view: PigView } = $props();

  const result = $derived(view.last_round!);
  const name = (seat: number) => view.seats[seat]?.name ?? "";
  const lettered = (seat: number) => result.letters.includes(seat);
  const missed = $derived(result.letters.filter((s) => !result.order.some((p) => p.seat === s)));
  const standings = $derived(
    [...view.seats].sort((a, b) => Number(a.out) - Number(b.out) || a.letters - b.letters),
  );
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3" role="dialog">
  <section class="theme-table table-glass w-full max-w-md rounded-2xl p-4" data-testid="round">
    {#if view.finished}
      <h2 class="mb-2 text-center text-2xl font-black text-amber-300">
        {#if view.elimination && view.winner !== null && view.winner !== undefined}
          {t("pig.won", { name: name(view.winner) })}
        {:else}
          {t("pig.lost", { names: view.pigs.map(name).join(", ") })}
        {/if}
      </h2>
    {/if}
    {#if result.false_call !== null && result.false_call !== undefined}
      <p class="text-center text-lg font-bold text-rose-200">
        {t("pig.round.false_call", { name: name(result.false_call) })}
      </p>
    {:else if result.first !== null && result.first !== undefined}
      <p class="text-center text-lg font-bold text-amber-100">
        {t("pig.round.first", {
          name: name(result.first),
          number: numberName(result.number ?? 0),
        })}
      </p>
      <ol class="mt-2 space-y-1 text-sm">
        {#each result.order as p, i (p.seat)}
          <li
            class="flex justify-between rounded-lg px-2 py-1 {lettered(p.seat)
              ? 'bg-rose-500/25 font-bold text-rose-100'
              : 'bg-black/20'}"
          >
            <span>{i + 1}. {name(p.seat)}</span>
            <span class="tabular-nums">{i === 0 ? "✋" : `+${(p.ms / 1000).toFixed(2)} s`}</span>
          </li>
        {/each}
        {#each missed as seat (seat)}
          <li
            class="flex justify-between rounded-lg bg-rose-500/25 px-2 py-1 font-bold text-rose-100"
          >
            <span>{name(seat)}</span><span>{t("pig.round.missed")}</span>
          </li>
        {/each}
      </ol>
    {/if}
    <table class="mt-3 w-full text-sm">
      <tbody>
        {#each standings as s (s.seat)}
          <tr class="border-t border-amber-100/10 {s.out ? 'opacity-50' : ''}">
            <td class="py-1">{s.name}</td>
            <td class="py-1 text-right font-black tracking-widest">
              <span class="text-rose-300">{inLocale(WORDS).slice(0, s.letters)}</span><span
                class="text-amber-100/25">{inLocale(WORDS).slice(s.letters)}</span
              >
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
    {#if view.finished}
      <div class="mt-4"><NextGame {view} /></div>
    {:else}
      <p class="mt-3 text-center text-xs text-amber-100/60">{t("pig.round.next")}</p>
    {/if}
  </section>
</div>
