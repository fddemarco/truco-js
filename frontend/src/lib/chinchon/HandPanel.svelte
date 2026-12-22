<script lang="ts">
  import Avatar from "$lib/components/Avatar.svelte";
  import { t } from "$lib/i18n.svelte";
  import CardFace from "./Card.svelte";
  import { cardKey, type ChinchonView } from "./types";
  import { variantOf } from "./variants";
  import NextGame from "$lib/table/NextGame.svelte";

  // Between hands: how everyone laid down (their juegos, what they added to others' juegos
  // and what was left loose), the points of the hand and the score; once one player is left
  // (or a chinchón), who won and where to go next.
  let { view }: { view: ChinchonView } = $props();

  const result = $derived(view.last_hand);
  const cutter = $derived(result?.cutter ?? null);
  const name = (seat: number | null | undefined) =>
    seat !== null && seat !== undefined ? (view.seats[seat]?.name ?? "") : "";
  const variant = $derived(variantOf(view));
  const mini = "w-7 sm:w-9";
</script>

<div class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3" role="dialog">
  <section
    class="theme-table table-glass flex max-h-full w-full max-w-lg flex-col rounded-2xl p-4"
    data-testid="hand-result"
  >
    {#if view.finished && view.winner !== null && view.winner !== undefined}
      <h2 class="mb-1 text-center text-2xl font-black text-amber-300">
        {t("chinchon.won", { name: name(view.winner) })}
      </h2>
    {/if}
    {#if result}
      <p class="mb-2 text-center text-sm font-semibold text-amber-100/80">
        {#if result.chinchon}
          <span class="text-amber-300">{t(variant.won, { name: name(cutter) })}</span>
        {:else if cutter !== null}
          {t("chinchon.hand.cutBy", { name: name(cutter) })}
        {:else}
          {t("chinchon.hand.noCut")}
        {/if}
      </p>
      <ul class="min-h-0 space-y-2 overflow-y-auto">
        {#each result.seats as s (s.seat)}
          {@const seat = view.seats[s.seat]}
          <li
            class="rounded-xl p-2 {s.seat === view.me ? 'bg-amber-400/15' : 'bg-black/20'}"
            data-testid="result-{s.seat}"
          >
            <div class="mb-1 flex items-center gap-2 text-sm">
              <Avatar character={seat.character} label={seat.name} class="w-7" />
              <span class="font-semibold">{seat.name}</span>
              {#if s.seat === cutter}<span aria-hidden="true">✂</span>{/if}
              <span class="ml-auto font-black tabular-nums {s.points < 0 ? 'text-emerald-300' : ''}"
                >{s.points > 0 ? `+${s.points}` : s.points}</span
              >
              {#if s.points < 0}<span class="text-xs text-emerald-200"
                  >{t("chinchon.hand.menosDiez")}</span
                >{/if}
              <span class="w-16 text-right text-xs text-amber-100/70 tabular-nums"
                >{seat.score} / {view.limit}</span
              >
            </div>
            <div class="flex flex-wrap items-end gap-2">
              {#each s.melds as meld, i (i)}
                <div class="flex gap-0.5 border-b-2 border-amber-300/70 pb-0.5">
                  {#each meld as c (cardKey(c))}<CardFace
                      card={c}
                      wild={variant.wild(c, view)}
                      class={mini}
                    />{/each}
                </div>
              {/each}
              {#if s.laid_off.length}
                <div class="flex items-end gap-0.5">
                  <span class="mr-0.5 text-[0.65rem] text-amber-100/60"
                    >{t("chinchon.hand.laidOff")}</span
                  >
                  {#each s.laid_off as c (cardKey(c))}<CardFace
                      card={c}
                      wild={variant.wild(c, view)}
                      class={mini}
                    />{/each}
                </div>
              {/if}
              {#if s.loose.length}
                <div class="flex items-end gap-0.5 opacity-80">
                  <span class="mr-0.5 text-[0.65rem] text-rose-200">{t("chinchon.hand.loose")}</span
                  >
                  {#each s.loose as c (cardKey(c))}<CardFace
                      card={c}
                      wild={variant.wild(c, view)}
                      class={mini}
                    />{/each}
                </div>
              {/if}
            </div>
            {#if seat.out}
              <p class="mt-1 text-xs text-rose-200">
                {t("chinchon.ev.eliminado", { name: seat.name })}
              </p>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if view.finished}
      <div class="mt-4"><NextGame {view} /></div>
    {:else}
      <p class="mt-3 text-center text-xs text-amber-100/60">{t("chinchon.hand.next")}</p>
    {/if}
  </section>
</div>
