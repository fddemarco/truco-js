<script lang="ts">
  import type { components } from "$lib/api/schema";
  import { t } from "$lib/i18n.svelte";
  import { modName, modText, type Catalogue } from "$lib/party/catalog";
  import PartyMarker from "./PartyMarker.svelte";

  type TablePartyView = components["schemas"]["TablePartyView"];
  type Active = components["schemas"]["PartyRevealView"];

  // Modo Fiesta at a card game's table (escoba, chinchón): the deck's slots in a row, face
  // down until each reveal, and the rules in play now. A tap opens the list with what each one
  // does. Truco's richer strip, with powers to use, is PartyHud.
  let {
    party,
    catalogue,
    sideName,
    nextText,
  }: {
    party: TablePartyView;
    catalogue: Catalogue;
    /** A side's name: a team (escoba) or a seat (chinchón). */
    sideName: (side: number) => string;
    /** When the next one turns up, in the game's words (points, or the hand). */
    nextText: (at: number) => string;
  } = $props();

  let open = $state(false);

  // The panel hangs centred under the strip, moved in when it would leave the window (the
  // strip can wrap to either end of the score's row).
  const EDGE = 8;
  let strip = $state<HTMLElement>();
  let panelWidth = $state(0);
  let windowWidth = $state(0);
  const nudge = $derived.by(() => {
    // Read before the early return: the strip moves as the deck is revealed.
    void party;
    if (!open || !strip || !panelWidth) return 0;
    const box = strip.getBoundingClientRect();
    const left = box.left + box.width / 2 - panelWidth / 2;
    return Math.max(EDGE, Math.min(left, windowWidth - EDGE - panelWidth)) - left;
  });

  const hidden = $derived(Math.max(0, party.slots - party.revealed.length));
  const active = $derived<Active[]>([...(party.stage ? [party.stage] : []), ...party.permanents]);
  const isActive = (r: Active) => active.some((a) => a.id === r.id && a.side === r.side);
  const label = (r: Active) =>
    modName(r.id, catalogue) + (r.side !== null ? ` · ${sideName(r.side)}` : "");
</script>

<svelte:window bind:innerWidth={windowWidth} />

<div class="relative" bind:this={strip} data-testid="party-strip">
  <button
    type="button"
    class="flex items-center gap-1 rounded-full bg-black/30 px-2 py-1 hover:bg-black/45"
    aria-expanded={open}
    aria-label={t("party.title")}
    onclick={() => (open = !open)}
  >
    {#each party.revealed as r, i (i)}
      <PartyMarker id={r.id} size={22} {catalogue} dim={!isActive(r)} />
    {/each}
    {#each Array.from({ length: hidden }, (_, i) => i) as i (i)}
      <PartyMarker id={null} size={18} dim />
    {/each}
    {#if party.stage_hands !== null && party.stage_hands !== undefined && party.stage}
      <span class="ml-0.5 text-[0.65rem] font-bold text-amber-200 tabular-nums"
        >{party.stage_hands}</span
      >
    {/if}
  </button>

  {#if open}
    <div
      class="absolute top-full left-1/2 z-40 mt-1 w-72 -translate-x-1/2 space-y-2 rounded-2xl border border-amber-100/20 bg-[var(--panel-dark,#1c1209)]/95 p-3 text-left text-amber-50 shadow-xl backdrop-blur"
      style="margin-left: {nudge}px"
      bind:offsetWidth={panelWidth}
      data-testid="party-panel"
    >
      <p class="text-[0.7rem] font-black tracking-widest text-amber-200/80 uppercase">
        {t("party.title")} · {t(`play.party.${party.intensity}`)}
      </p>
      {#if party.revealed.length}
        <ul class="space-y-2">
          {#each party.revealed as r, i (i)}
            <li
              class="flex gap-2 {isActive(r) || i === party.revealed.length - 1
                ? ''
                : 'opacity-60'}"
            >
              <PartyMarker id={r.id} size={28} {catalogue} />
              <div class="min-w-0">
                <p class="text-sm font-bold">
                  {label(r)}
                  {#if party.stage && r.id === party.stage.id && party.stage_hands}
                    <span class="text-xs font-semibold text-amber-200">
                      · {party.stage_hands === 1
                        ? t("party.lastMano")
                        : t("party.manosLeft", { n: party.stage_hands })}</span
                    >
                  {/if}
                </p>
                <p class="text-xs text-amber-100/75">{modText(r.id, catalogue)}</p>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
      <p class="text-xs text-amber-100/70">
        {party.next_at !== null ? nextText(party.next_at) : t("party.allRevealed")}
      </p>
    </div>
  {/if}
</div>
