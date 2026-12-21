<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { secondsLeft } from "./exit";
  import type { TableSeatView } from "./types";

  // The players who left: everyone at the table sees how long the game waits for each before
  // it ends, and the host can free the seat for someone else instead (that stops the count).
  let {
    seats,
    offset,
    isHost,
    onReset,
  }: {
    seats: TableSeatView[];
    /** Server clock minus this device's. */
    offset: number;
    isHost: boolean;
    onReset: (seat: number) => void;
  } = $props();

  let now = $state(Date.now());
  $effect(() => {
    if (!seats.some((s) => s.forfeit_at)) return;
    now = Date.now();
    const id = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(id);
  });
</script>

{#if seats.length}
  <div
    class="theme-table table-glass fixed top-20 left-1/2 z-[55] w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 space-y-1 rounded-xl px-3 py-2 text-sm"
    data-testid="away"
  >
    {#each seats as s (s.seat)}
      <div class="flex items-center gap-3">
        <p role="status">
          {#if s.forfeit_at}
            {t("game.awayWait", { name: s.name })}
            <!-- counted aloud every second it would drown everything else -->
            <span class="font-black tabular-nums" aria-live="off"
              >{t("game.seconds", { n: secondsLeft(s.forfeit_at, now, offset) })}</span
            >
          {:else}
            {s.name} · <span class="text-red-400">{t("game.away")}</span>
          {/if}
        </p>
        {#if isHost}
          <button class="btn shrink-0" title={t("game.resetHint")} onclick={() => onReset(s.seat)}>
            {t("game.resetSeat")}
          </button>
        {/if}
      </div>
    {/each}
  </div>
{/if}
