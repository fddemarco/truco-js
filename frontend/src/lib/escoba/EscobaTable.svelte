<script lang="ts">
  import Avatar from "$lib/components/Avatar.svelte";
  import Hand from "$lib/components/Hand.svelte";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import PartyReveal from "$lib/components/party/PartyReveal.svelte";
  import TablePartyStrip from "$lib/components/party/TablePartyStrip.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { ESCOBA_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import CountPanel from "./CountPanel.svelte";
  import { ESCOBA_PARTY } from "./party";
  import { cardsText, eventText, teamName } from "./text";
  import {
    movesOf,
    sameCard,
    suitOf,
    type Card,
    type EscobaEvent,
    type EscobaMove,
    type EscobaView,
  } from "./types";

  // Escoba's table, inside the table kit's shell: the other players across the top, the table
  // cards on the felt, this seat's hand at the bottom. A card is played in two taps: pick it,
  // then pick what it lifts (each legal set is a button; the cards of the one under the
  // pointer light up on the felt), or play it again to drop it when it lifts nothing.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    onPlay,
  }: {
    view: EscobaView;
    /** The events of the move on screen (the beat), else none. */
    events: EscobaEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onPlay: (card: Card, take: Card[]) => void;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);

  const me = $derived(view.me ?? null);
  const n = $derived(view.seats.length);
  // Everyone else, in turn order from the viewer (a spectator sees every seat up here).
  const others = $derived(
    me === null
      ? view.seats
      : Array.from({ length: n - 1 }, (_, i) => view.seats[(me + 1 + i) % n]),
  );
  const myTurn = $derived(me !== null && view.to_act === me && !busy);

  let selected = $state<Card | null>(null);
  let hovered = $state<EscobaMove | null>(null);
  const options = $derived(selected && myTurn ? movesOf(view.moves, selected) : []);
  // Unpick a card that left the hand (played, or a new deal).
  $effect(() => {
    if (selected && !view.my_cards.some((c) => sameCard(c, selected!))) selected = null;
    if (!myTurn) selected = null;
  });

  const lit = (c: Card) =>
    (hovered ?? (options.length === 1 ? options[0] : null))?.take.some((x) => sameCard(x, c)) ??
    false;
  const option = (c: Card) => options.some((m) => m.take.some((x) => sameCard(x, c)));

  // Assisted mode: the server's hint for this turn, marked on its card and its option.
  const hint = $derived(myTurn ? (view.hint ?? null) : null);
  const isHintCard = (c: Card) => hint !== null && sameCard(hint.card, c);
  const isHint = (m: EscobaMove) =>
    hint !== null &&
    sameCard(m.card, hint.card) &&
    m.take.length === hint.take.length &&
    m.take.every((x) => hint.take.some((y) => sameCard(x, y)));
  const hintText = $derived(
    hint === null
      ? null
      : hint.take.length
        ? t("escoba.hint.take", { card: cardsText([hint.card]), cards: cardsText(hint.take) })
        : t("escoba.hint.drop", { card: cardsText([hint.card]) }),
  );

  function pick(c: Card) {
    if (!myTurn) return;
    if (selected && sameCard(selected, c)) {
      // A second tap plays it when there is only one thing it can do.
      if (options.length === 1) play(options[0]);
      return;
    }
    selected = c;
    hovered = null;
  }

  function play(m: EscobaMove) {
    selected = null;
    hovered = null;
    onPlay(m.card, m.take);
  }

  const line = $derived.by(() => {
    const shown = events.length ? events : view.events.slice(-2);
    const texts = shown.map((e) => eventText(e, view)).filter((x): x is string => x !== null);
    return texts.at(-1) ?? null;
  });
  const swept = $derived(events.some((e) => e.kind === "escoba"));

  const handOver = $derived(view.to_act === null || view.to_act === undefined);
  const showCount = $derived(
    !view.ended && handOver && !busy && view.last_count !== null && view.hand_number > 0,
  );

  const teamOfMe = $derived(me !== null ? view.seats[me].team : null);
  const teams = $derived(Array.from({ length: view.teams }, (_, i) => i));
  // Modo Fiesta's a la vista: everyone's cards face up.
  const openHand = (seat: number) => view.open_hands?.[seat] ?? [];
</script>

<div
  class="table-panel fixed inset-0 z-30 flex flex-col overflow-hidden gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-amber-50 select-none"
>
  <MascotFloor game="escoba" gameId={view.id} over={view.finished} />
  <!-- the score: each team (or player) against the target -->
  <header class="flex items-start gap-2 text-sm">
    <TableMenu home="/escoba" guide={ESCOBA_GUIDE} {rules} />
    <div
      class="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2"
      data-testid="score"
    >
      {#each teams as team (team)}
        <div
          class="rounded-full px-3 py-1 {team === teamOfMe
            ? 'bg-amber-400/25 ring-1 ring-amber-300/60'
            : 'bg-black/30'}"
        >
          <span class="font-semibold">{teamName(view, team)}</span>
          <span class="ml-1 font-black tabular-nums">{view.score[team]}</span>
          <span class="text-amber-100/60">/ {view.target}</span>
          {#if view.escobas[team]}
            <span class="ml-1 text-amber-300" title={t("escoba.count.escobas")}
              >{"🧹".repeat(Math.min(view.escobas[team], 5))}</span
            >
          {/if}
        </div>
      {/each}
      <span class="text-xs text-amber-100/60"
        >{t("escoba.handNumber", { n: view.hand_number })}</span
      >
      {#if view.party}
        <TablePartyStrip
          party={view.party}
          catalogue={ESCOBA_PARTY}
          sideName={(team) => teamName(view, team)}
          nextText={(n) => t("escoba.party.next", { n })}
        />
      {/if}
    </div>
    <ScreenButton class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45" />
  </header>

  <!-- the other players -->
  <section class="flex justify-around gap-1">
    {#each others as s (s.seat)}
      <div
        class="flex min-w-0 flex-col items-center rounded-xl px-1 py-1 transition {view.to_act ===
        s.seat
          ? 'bg-amber-300/20 ring-2 ring-amber-300'
          : ''}"
        data-testid="seat-{s.seat}"
      >
        <div class="relative">
          <Avatar character={s.character} label={s.name} class="w-12 sm:w-16" />
          {#if view.dealer === s.seat}
            <span
              class="absolute -right-2 -bottom-1 rounded-full bg-amber-400 px-1.5 text-[0.6rem] font-bold text-amber-950"
              >{t("escoba.dealer")}</span
            >
          {/if}
        </div>
        <span class="max-w-24 truncate text-xs font-semibold">{s.name}</span>
        {#if teamOfMe !== null && s.team === teamOfMe && view.format === "parejas"}
          <span class="text-[0.65rem] text-amber-200">{t("escoba.partner")}</span>
        {/if}
        <div class="mt-0.5 h-8">
          {#if openHand(s.seat).length}
            <div class="flex gap-0.5" data-testid="open-hand-{s.seat}">
              {#each openHand(s.seat) as c, k (k)}
                <PlayingCard number={c.number} suit={suitOf(c)} class="w-6 sm:w-8" />
              {/each}
            </div>
          {:else if s.cards}
            <Hand cards={s.cards} width={16} label={s.name} />
          {/if}
        </div>
        {#if thinking && beatSeat === s.seat}
          <span class="animate-pulse text-xs">…</span>
        {/if}
      </div>
    {/each}
  </section>

  <!-- the table cards -->
  <section
    data-solid
    class="felt-inset relative flex min-h-0 flex-1 flex-wrap content-center items-center justify-center gap-2 rounded-[2rem] p-3 {swept
      ? 'escoba-flash'
      : ''}"
    data-testid="mesa"
  >
    {#each view.table as c, i (`${c.number}-${c.suit}-${i}`)}
      <div
        class="rounded-lg transition {lit(c)
          ? '-translate-y-2 ring-4 ring-amber-300'
          : option(c)
            ? 'ring-2 ring-amber-200/60'
            : ''}"
      >
        <PlayingCard number={c.number} suit={suitOf(c)} class="w-14 sm:w-20" />
      </div>
    {/each}
    {#if view.table.length === 0}
      <p class="text-sm text-emerald-100/60">—</p>
    {/if}
    <span class="absolute right-3 bottom-2 text-xs text-emerald-50/70">
      {t("escoba.stock", { n: view.stock })}
    </span>
  </section>

  <p
    class="min-h-6 text-center text-sm font-semibold {swept ? 'text-amber-300' : ''}"
    aria-live="polite"
  >
    {line ?? ""}
  </p>

  <!-- this seat: what the picked card can do, then the hand -->
  {#if me !== null}
    <section class="flex flex-col items-center gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {#if hintText}
        <p class="text-center text-xs font-semibold text-emerald-200" data-testid="hint">
          💡 {hintText}
        </p>
      {/if}
      <div class="flex min-h-10 flex-wrap justify-center gap-2">
        {#if myTurn && !selected}
          <span class="text-sm text-amber-200">{t("escoba.yourTurn")} · {t("escoba.pickCard")}</span
          >
        {:else if !myTurn && view.to_act !== null && view.to_act !== undefined}
          <span class="text-sm text-amber-100/70"
            >{t("escoba.turnOf", { name: view.seats[view.to_act].name })}</span
          >
        {/if}
        {#each options as m, i (i)}
          <button
            class="btn btn-primary"
            onclick={() => play(m)}
            onpointerenter={() => (hovered = m)}
            onpointerleave={() => (hovered = null)}
            onfocus={() => (hovered = m)}
            onblur={() => (hovered = null)}
          >
            {#if isHint(m)}<span aria-label={t("table.hint")}>💡</span>{/if}
            {m.take.length ? t("escoba.take", { cards: cardsText(m.take) }) : t("escoba.drop")}
            {#if m.escoba}🧹{/if}
          </button>
        {/each}
      </div>
      <div class="lively flex justify-center gap-2" data-testid="my-hand">
        {#each view.my_cards as c (`${c.number}-${c.suit}`)}
          <button
            class="relative rounded-lg transition {selected && sameCard(selected, c)
              ? '-translate-y-3 ring-4 ring-amber-300'
              : myTurn
                ? 'hover:-translate-y-1'
                : 'opacity-90'} {isHintCard(c) && !(selected && sameCard(selected, c))
              ? 'ring-2 ring-emerald-300'
              : ''}"
            disabled={!myTurn}
            aria-pressed={selected !== null && sameCard(selected, c)}
            onclick={() => pick(c)}
          >
            <PlayingCard number={c.number} suit={suitOf(c)} class="w-20 sm:w-24" />
            {#if isHintCard(c)}
              <span
                class="absolute -top-2 -left-1.5 rounded-full bg-emerald-300 px-1 text-xs"
                title={t("table.hint")}
                data-testid="hint-card">💡</span
              >
            {/if}
          </button>
        {/each}
      </div>
      <div class="flex items-center gap-2 text-xs text-amber-100/70">
        <span class="font-semibold">{view.seats[me].name}</span>
        {#if view.dealer === me}<span
            class="rounded-full bg-amber-400 px-1.5 font-bold text-amber-950"
            >{t("escoba.dealer")}</span
          >{/if}
        {#if teamOfMe !== null && view.piles[teamOfMe]}
          <span>· {t("escoba.lifted", { n: view.piles[teamOfMe] })}</span>
        {/if}
      </div>
    </section>
  {/if}

  {#if showCount}
    <CountPanel {view} />
  {/if}
  {#if view.party}
    <PartyReveal
      revealed={view.party.revealed}
      sideName={(team) => teamName(view, team)}
      catalogue={ESCOBA_PARTY}
    />
  {/if}
</div>

<style>
  .escoba-flash {
    animation: escoba 0.9s ease-out;
  }
  @keyframes escoba {
    0% {
      box-shadow: inset 0 0 0 0 rgb(252 211 77 / 0.9);
    }
    40% {
      box-shadow: inset 0 0 60px 12px rgb(252 211 77 / 0.7);
    }
    100% {
      box-shadow: inset 0 0 24px rgb(0 0 0 / 0.5);
    }
  }
</style>
