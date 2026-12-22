<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import NextGame from "$lib/table/NextGame.svelte";
  import Planilla from "./Planilla.svelte";
  import type { GeneralaView } from "./types";

  // The partida is over: who won and everyone's whole sheet.
  let { view }: { view: GeneralaView } = $props();
  const names = $derived((view.winners ?? []).map((seat) => view.seats[seat].name));
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3" role="dialog">
  <section
    class="theme-table table-glass flex max-h-full w-full max-w-xl flex-col rounded-2xl p-4"
    data-testid="end"
  >
    <h2 class="text-center text-2xl font-black text-amber-300">
      {names.length > 1
        ? t("generala.tied", { names: names.join(", ") })
        : t("generala.won", { name: names[0] ?? "" })}
    </h2>
    {#if view.servida !== null && view.servida !== undefined}
      <p class="mt-1 text-center text-sm text-amber-100/80">{t("generala.byServida")}</p>
    {/if}
    <div class="mt-3 min-h-0 overflow-y-auto"><Planilla {view} turn={null} /></div>
    <div class="mt-4"><NextGame {view} /></div>
  </section>
</div>
