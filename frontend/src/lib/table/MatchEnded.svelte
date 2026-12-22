<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { endOutcome, newGame, tableExit } from "./exit";
  import type { TableView } from "./types";

  // A game that ended before its rules ended it, for any table game: who gave up or left (or
  // that the host ended it), who wins by it, and where to go next.
  let { view, mySeats }: { view: TableView; mySeats: number[] } = $props();

  const exit = tableExit();
  const ended = $derived(view.ended!);
  const outcome = $derived(endOutcome(view, mySeats));
  const title = $derived(
    outcome === "win" ? t("exit.won") : outcome === "lose" ? t("exit.lost") : t("exit.over"),
  );
  const mine = $derived(ended.seat != null && mySeats.length === 1 && mySeats[0] === ended.seat);
  const why = $derived.by(() => {
    const name = ended.seat != null ? view.seats[ended.seat].name : "";
    if (ended.reason === "host") return t("exit.byHost");
    if (ended.reason === "away") return mine ? t("exit.youLeft") : t("exit.left", { name });
    return mine ? t("exit.youForfeited") : t("exit.forfeited", { name });
  });
  const winners = $derived(ended.winners.map((s) => view.seats[s].name).join(", "));
</script>

<div
  class="fixed inset-0 z-[58] flex items-center justify-center bg-black/75 p-4"
  role="dialog"
  aria-modal="true"
  aria-labelledby="ended-title"
  data-testid="match-ended"
  data-outcome={outcome ?? "neutral"}
>
  <div class="theme-table table-panel w-full max-w-sm space-y-3 rounded-2xl p-6 text-center">
    <h2
      id="ended-title"
      class="text-3xl font-black {outcome === 'lose' ? 'text-slate-300' : 'text-amber-300'}"
    >
      {title}
    </h2>
    <p class="text-amber-50">{why}</p>
    {#if winners && outcome === null}
      <p class="font-semibold text-amber-200">{t("exit.winners", { names: winners })}</p>
    {:else if !winners}
      <p class="text-sm text-amber-100/70">{t("exit.noWinner")}</p>
    {/if}
    <nav class="flex flex-wrap justify-center gap-2 pt-2">
      {#if exit?.again}
        <button class="btn btn-primary" onclick={exit.again.go}
          >{t(exit.again.open ? "room.back" : "room.again")}</button
        >
      {:else}
        <a class="btn btn-primary" href={newGame(view)}>{t("end.newGame")}</a>
      {/if}
      <a class="btn" href="/">{t("escoba.games")}</a>
    </nav>
  </div>
</div>
