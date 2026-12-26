<script lang="ts" generics="V extends TableView, B extends Beat<V>">
  /**
   * How long each event of this game is shown, set while playing: a change is seen from the next
   * event on, and "Ver" shows the last of that kind again. Only in a developer build, when /dev
   * asks for it; what is set is /dev's draft, and is published from there.
   */
  import TimeSliders from "./TimeSliders.svelte";
  import { choose, readChosen } from "$lib/flags";
  import { GAME_TIMES } from "$lib/gameTimes";
  import { timeOfKind } from "$lib/times.svelte";
  import type { Beat } from "$lib/table/beats";
  import type { TableSession } from "$lib/table/session.svelte";
  import type { TableView } from "$lib/table/types";

  let { game, onClose }: { game: TableSession<V, B>; onClose: () => void } = $props();

  // Truco's own view doesn't say its game.
  const id = $derived(game.view?.game ?? "truco");
  const times = $derived(GAME_TIMES[id]);
  let open = $state(false);
  const kinds = (key: string) => times[key].kinds ?? [key];
  const seen = (key: string) => kinds(key).find((kind) => game.seen[kind]);
  // The last event stays marked, since most are gone before one looks.
  let last = $state.raw<B | null>(null);
  $effect(() => {
    if (game.beat) last = game.beat;
  });

  function close() {
    choose({ ...readChosen(), tuning: false });
    onClose();
  }
</script>

{#if times}
  <aside
    class="fixed top-14 left-1/2 z-[70] w-[min(22rem,calc(100vw-1rem))] -translate-x-1/2 rounded-xl md:top-16 md:left-2 md:translate-x-0 bg-white text-slate-900 shadow-2xl"
    aria-label="Tiempos en pantalla"
  >
    <div class="flex items-center justify-between gap-2 p-2">
      <button
        type="button"
        class="btn min-w-0 flex-1 truncate text-left text-sm"
        aria-expanded={open}
        onclick={() => (open = !open)}
      >
        Tiempos{#if last}: {last.kind}, {(last.ms / 1000).toLocaleString("es", {
            maximumFractionDigits: 2,
          })} s{/if}
      </button>
      <a class="btn text-sm" href="/dev">Dev</a>
      <button type="button" class="btn text-sm" aria-label="Sacar el panel" onclick={close}
        >✕</button
      >
    </div>
    {#if open}
      <div class="max-h-[30vh] overflow-y-auto p-2 pt-0">
        <TimeSliders
          game={id}
          {times}
          active={last && timeOfKind(times, last.kind)}
          replay={{
            can: (key) => !game.busy && !!seen(key),
            show: (key) => game.replay(seen(key)!),
          }}
        />
      </div>
    {/if}
  </aside>
{/if}
