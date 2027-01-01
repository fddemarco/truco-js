<script lang="ts">
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import PartyReveal from "$lib/components/party/PartyReveal.svelte";
  import TablePartyStrip from "$lib/components/party/TablePartyStrip.svelte";
  import CardHand from "$lib/table/CardHand.svelte";
  import CardTable from "$lib/table/CardTable.svelte";
  import { spotOf, type Flights } from "$lib/table/flights";
  import Key from "$lib/table/Key.svelte";
  import { tableKeys } from "$lib/table/keys.svelte";
  import ScorePlate from "$lib/table/ScorePlate.svelte";
  import Summary from "$lib/table/Summary.svelte";
  import { ESCOBA_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import Count from "./Count.svelte";
  import { ESCOBA_PARTY } from "./party";
  import { summaryOf } from "./summary";
  import { cardsText, cardText, eventText, teamName } from "./text";
  import {
    cardKey,
    movesOf,
    sameCard,
    sameCards,
    suitOf,
    value,
    type Card,
    type EscobaEvent,
    type EscobaView,
  } from "./types";

  // Escoba on the kit's card table. A card is picked and then what it lifts, off the felt: what
  // they add up to is told all along, and the button plays it once it is 15. When a card can lift
  // only one thing that is picked with it, and a second tap plays it; let go over the felt, it is
  // played at once.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    flights = null,
    onPlay,
  }: {
    view: EscobaView;
    /** The events of the move on screen (the beat), else none. */
    events: EscobaEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    flights?: Flights | null;
    onPlay: (card: Card, take: Card[]) => void;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);
  const FIFTEEN = 15;

  const me = $derived(view.me ?? null);
  const n = $derived(view.seats.length);
  // Everyone else, in turn order from the viewer (a spectator sees every seat up here).
  const others = $derived(
    me === null
      ? view.seats
      : Array.from({ length: n - 1 }, (_, i) => view.seats[(me + 1 + i) % n]),
  );
  const turn = $derived(view.to_act ?? null);
  const myTurn = $derived(me !== null && turn === me && !busy);

  // --- the move: a card, and what it lifts --------------------------------------------------

  let selected = $state.raw<Card | null>(null);
  let lifted = $state.raw<readonly Card[]>([]);
  const options = $derived(selected && myTurn ? movesOf(view.moves, selected) : []);
  const ready = $derived(options.find((m) => sameCards(m.take, lifted)) ?? null);
  const sum = $derived([...(selected ? [selected] : []), ...lifted].map(value));
  const total = $derived(sum.reduce((a, b) => a + b, 0));

  $effect(() => {
    // A card that left the hand, or the turn that went by.
    if (!myTurn || (selected && !view.my_cards.some((c) => sameCard(c, selected!))))
      [selected, lifted] = [null, []];
  });

  const isLifted = (c: Card) => lifted.some((x) => sameCard(x, c));

  function pick(c: Card) {
    if (!myTurn) return;
    if (selected && sameCard(selected, c)) {
      if (ready) play();
      else [selected, lifted] = [null, []];
      return;
    }
    const moves = movesOf(view.moves, c);
    selected = c;
    if (moves.length === 1) lifted = moves[0].take;
    else if (!moves.some((m) => sameCards(m.take, lifted))) lifted = [];
  }
  function lift(c: Card) {
    if (!myTurn) return;
    lifted = isLifted(c) ? lifted.filter((x) => !sameCard(x, c)) : [...lifted, c];
  }
  function play() {
    if (!ready) return;
    const { card, take } = ready;
    [selected, lifted] = [null, []];
    onPlay(card, take);
  }
  /** Let go over the felt: played, unless it is still to say what it lifts. */
  function drop(c: Card) {
    if (!selected || !sameCard(selected, c)) pick(c);
    play();
  }

  const keydown = tableKeys(() => ({
    ...Object.fromEntries(view.my_cards.map((c, i) => [String(i + 1), () => pick(c)])),
    enter: play,
    escape: () => ([selected, lifted] = [null, []]),
  }));

  // --- words --------------------------------------------------------------------------------

  // A lesson: the server's hint for this turn, on its card and on those it lifts.
  const hint = $derived(myTurn ? (view.hint ?? null) : null);
  const isHintCard = (c: Card) => hint !== null && sameCard(hint.card, c);
  const hintText = $derived(
    hint === null
      ? null
      : hint.take.length
        ? t("escoba.hint.take", { card: cardsText([hint.card]), cards: cardsText(hint.take) })
        : t("escoba.hint.drop", { card: cardsText([hint.card]) }),
  );
  const line = $derived.by(() => {
    const shown = thinking ? [] : events.length ? events : view.events.slice(-2);
    const texts = shown.map((e) => eventText(e, view)).filter((x): x is string => x !== null);
    return texts.at(-1) ?? null;
  });
  const swept = $derived(!thinking && events.some((e) => e.kind === "escoba"));

  const handOver = $derived(turn === null);
  const showCount = $derived(
    !view.ended && handOver && !busy && view.last_count !== null && view.hand_number > 0,
  );

  const teamOfMe = $derived(me !== null ? view.seats[me].team : null);
  const teams = $derived(Array.from({ length: view.teams }, (_, i) => i));
  // Modo Fiesta's a la vista: everyone's cards face up.
  const openHand = (seat: number) => view.open_hands?.[seat] ?? [];
</script>

<svelte:window onkeydown={keydown} />

<CardTable
  {view}
  home="/escoba"
  guide={ESCOBA_GUIDE}
  {rules}
  {others}
  playing={me !== null}
  {turn}
  dealer={view.dealer ?? null}
  dealerLabel={t("escoba.dealer")}
  thinking={thinking ? beatSeat : null}
  {line}
  loud={swept}
  {flights}
>
  {#snippet score()}
    {#each teams as team (team)}
      <ScorePlate
        name={teamName(view, team)}
        value={view.score[team]}
        of={view.target}
        mine={team === teamOfMe}
        extra={view.escobas[team] ? `🧹${view.escobas[team]}` : ""}
      />
    {/each}
    {#if view.party}
      <TablePartyStrip
        party={view.party}
        catalogue={ESCOBA_PARTY}
        sideName={(team) => teamName(view, team)}
        nextText={(n) => t("escoba.party.next", { n })}
      />
    {/if}
  {/snippet}
  {#snippet note(s)}
    {#if teamOfMe !== null && s.team === teamOfMe && view.format === "parejas"}{t(
        "escoba.partner",
      )}{/if}
  {/snippet}
  {#snippet cards(s)}
    {#if openHand(s.seat).length}
      <div class="flex gap-0.5" data-testid="open-hand-{s.seat}">
        {#each openHand(s.seat) as c, k (k)}
          <PlayingCard number={c.number} suit={suitOf(c)} class="w-5 sm:w-7" />
        {/each}
      </div>
    {:else}
      {#each { length: s.cards } as _, i (i)}<PlayingCard
          faceDown
          class="w-4 {i ? '-ml-2.5' : ''}"
        />{/each}
    {/if}
  {/snippet}

  {#snippet felt()}
    <div class="mesa" class:many={view.table.length > 8} class:crowd={teams.length > 2}>
      {#each view.table as c (cardKey(c))}
        <button
          type="button"
          class="lying"
          class:lifted={isLifted(c)}
          class:hinted={hint?.take.some((x) => sameCard(x, c))}
          disabled={!myTurn}
          aria-pressed={isLifted(c)}
          aria-label={cardText(c)}
          data-spot={spotOf(cardKey(c))}
          onclick={() => lift(c)}
        >
          <PlayingCard number={c.number} suit={suitOf(c)} class="w-full" />
        </button>
      {/each}
    </div>
    <!-- what each team has lifted, with its escobas across it, and the cards to be dealt -->
    <div class="corner left" class:crowd={teams.length > 2}>
      {#each teams as team (team)}
        <div class="pile" title={teamName(view, team)}>
          <span class="cards" data-spot="pile-{team}" data-card>
            {#if view.piles[team]}<PlayingCard faceDown class="w-full" />{/if}
            {#each { length: Math.min(view.escobas[team] ?? 0, 4) } as _, i (i)}
              <span class="across" style:--i={i}><PlayingCard faceDown class="w-full" /></span>
            {/each}
          </span>
          <span class="truncate">{teamName(view, team)} · {view.piles[team] ?? 0}</span>
        </div>
      {/each}
    </div>
    <div class="corner right">
      <div class="pile">
        <span class="cards" data-spot="mazo" data-card>
          {#if view.stock}<PlayingCard faceDown class="w-full" />{/if}
        </span>
        <span>{t("escoba.stock", { n: view.stock })}</span>
      </div>
    </div>
  {/snippet}

  {#snippet prompt()}
    {#if selected && options.length}
      <span data-testid="sum">
        {#if !options[0].take.length}{t("escoba.stays")}
        {:else}{sum.join(" + ")} =
          <b class={total === FIFTEEN ? "text-amber-300" : total > FIFTEEN ? "text-rose-300" : ""}
            >{total}</b
          >
          {#if total !== FIFTEEN}<span class="opacity-75">{t("escoba.of15")}</span>{/if}{/if}
      </span>
    {:else if hintText}
      <span class="font-semibold text-emerald-200" data-testid="hint">💡 {hintText}</span>
    {:else if myTurn}
      <span class="text-amber-200">{t("escoba.yourTurn")} · {t("escoba.pickCard")}</span>
    {:else if turn !== null}
      <span class="text-amber-100/80"
        >{turn === me
          ? t("escoba.yourTurn")
          : t("escoba.turnOf", { name: view.seats[turn].name })}</span
      >
    {/if}
  {/snippet}

  {#snippet actions()}
    <button type="button" class="tool main" disabled={!ready} onclick={play}>
      {ready?.escoba
        ? t("escoba.sweep")
        : ready && !ready.take.length
          ? t("escoba.drop")
          : t("escoba.take")}
      {#if ready?.take.length}<small>{cardsText(ready.take)}</small>{/if}
      {#if ready}<Key k="↵" />{/if}
    </button>
  {/snippet}

  {#snippet hand()}
    <CardHand
      groups={[{ cards: view.my_cards }]}
      label={t("game.myHand")}
      nameOf={cardText}
      keyOf={cardKey}
      usable={() => myTurn}
      {selected}
      onTap={pick}
      onDrop={drop}
      ring={(c) => (isHintCard(c) ? "ring-4 ring-emerald-300" : "")}
    >
      {#snippet face(c)}<PlayingCard number={c.number} suit={suitOf(c)} class="w-full" />{/snippet}
      {#snippet badge(c)}
        {#if isHintCard(c)}<span
            class="absolute -top-2 -left-1.5 rounded-full bg-emerald-300 px-1 text-xs"
            title={t("table.hint")}
            data-testid="hint-card">💡</span
          >{/if}
      {/snippet}
    </CardHand>
  {/snippet}

  {#if showCount && !view.finished}
    <div
      class="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-3"
      role="dialog"
      aria-label={t("escoba.count.title")}
    >
      <section
        class="table-glass max-h-full w-full max-w-md overflow-y-auto rounded-2xl p-4"
        data-testid="count"
      >
        <h3
          class="mb-2 text-center text-sm font-semibold tracking-wider text-amber-100/80 uppercase"
        >
          {t("escoba.count.title")} · {t("escoba.handNumber", { n: view.hand_number })}
        </h3>
        <Count {view} />
        <p class="mt-3 text-center text-xs text-amber-100/70">{t("escoba.count.next")}</p>
      </section>
    </div>
  {:else if view.finished && !view.ended && !busy}
    <Summary {view} end={summaryOf(view)} more={{ label: t("escoba.count.title"), body: count }} />
  {/if}
  {#if view.party}
    <PartyReveal
      revealed={view.party.revealed}
      sideName={(team) => teamName(view, team)}
      catalogue={ESCOBA_PARTY}
    />
  {/if}
</CardTable>

{#snippet count()}<Count {view} />{/snippet}

<style>
  /* As many cards as there may be, always in the middle and over the line of text. */
  .mesa {
    position: absolute;
    inset: 0.6rem 0.6rem 2.2rem;
    display: flex;
    flex-wrap: wrap;
    align-content: center;
    justify-content: center;
    gap: 0.5rem;
    padding-inline: 3.4rem;
    --w: min(calc(var(--card) * 0.9), 3.9rem);
  }
  .mesa.many {
    gap: 0.3rem;
    --w: min(calc(var(--card) * 0.72), 3.1rem);
  }
  .lying {
    width: var(--w);
    border-radius: 4% / 2.7%;
    transition: transform 0.15s ease-out;
  }
  .lying:not(:disabled) {
    cursor: pointer;
  }
  .lying.hinted {
    box-shadow: 0 0 0 3px #6ee7b7;
  }
  .lying.lifted {
    transform: translateY(-0.5rem);
    box-shadow: 0 0 0 4px var(--table-accent-lit);
  }
  .lying:focus-visible {
    outline: 3px solid var(--table-line);
    outline-offset: 2px;
  }
  .corner {
    position: absolute;
    top: 0.7rem;
    display: grid;
    gap: 0.5rem;
    width: 3.2rem;
    font-size: 0.68rem;
    line-height: 1.1;
  }
  .left {
    left: 0.7rem;
  }
  .right {
    right: 0.7rem;
    text-align: center;
  }
  .pile {
    display: grid;
    min-width: 0;
    justify-items: center;
    gap: 0.15rem;
    color: #ecfdf5;
  }
  .pile > span:last-child {
    max-width: 100%;
  }
  .cards {
    position: relative;
    display: block;
    width: 1.7rem;
    height: calc(1.7rem * 1.55);
    border-radius: 3px;
    box-shadow: inset 0 0 0 1px rgb(236 253 245 / 0.25);
  }
  .crowd .cards {
    width: 1.25rem;
    height: calc(1.25rem * 1.55);
  }
  .left.crowd {
    gap: 0.3rem;
  }
  .across {
    position: absolute;
    top: calc(20% + var(--i) * 12%);
    left: 0.25rem;
    width: 100%;
    transform: rotate(90deg) scale(0.8);
  }
  @media (min-width: 768px) and (min-height: 501px) {
    .mesa {
      --w: 5rem;
      padding-inline: 6rem;
    }
    .mesa.many {
      --w: 4rem;
    }
    .corner {
      width: 5.5rem;
      font-size: 0.8rem;
    }
    .cards {
      width: 2.6rem;
      height: calc(2.6rem * 1.55);
    }
  }
  @media (max-height: 500px) and (orientation: landscape) {
    .mesa {
      --w: 2.9rem;
      padding-inline: 4rem;
    }
    .mesa.many {
      --w: 2.2rem;
    }
    .left {
      grid-template-rows: auto auto;
      grid-auto-flow: column;
      width: auto;
    }
    .mesa.crowd {
      padding-inline: 7.5rem 4rem;
    }
    .pile {
      max-width: 3rem;
    }
  }
</style>
