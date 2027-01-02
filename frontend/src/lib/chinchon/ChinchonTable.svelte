<script lang="ts">
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import CardHand from "$lib/table/CardHand.svelte";
  import CardTable from "$lib/table/CardTable.svelte";
  import { spotOf, type Flights } from "$lib/table/flights";
  import Key from "$lib/table/Key.svelte";
  import { tableKeys } from "$lib/table/keys.svelte";
  import ScorePlate from "$lib/table/ScorePlate.svelte";
  import Summary from "$lib/table/Summary.svelte";
  import CardFace from "./Card.svelte";
  import HandResult from "./HandResult.svelte";
  import { summaryOf } from "./summary";
  import { cardText, eventText } from "./text";
  import { variantOf } from "./variants";
  import {
    byNumber,
    bySuit,
    cardKey,
    movesOf,
    sameCard,
    type Card,
    type ChinchonEvent,
    type ChinchonView,
  } from "./types";

  // Chinchón on the kit's card table, and conga too (`variants.ts`). On your turn you take from the
  // stock or the pile, then pick a card and throw it, with its button or letting it go over the
  // felt, or cut with it. Picking never plays, and cutting takes two taps: it can't be undone.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    flights = null,
    onDraw,
    onThrow,
    onCut,
  }: {
    view: ChinchonView;
    /** The events of the move on screen (the beat), else none. */
    events: ChinchonEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    flights?: Flights | null;
    onDraw: (source: "stock" | "pile") => void;
    onThrow: (card: Card) => void;
    onCut: (card: Card) => void;
  } = $props();
  const variant = $derived(variantOf(view));
  const rules = $derived(variant.rules[i18n.locale === "en" ? "en" : "es"]);
  const SOURCES = ["stock", "pile"] as const;

  const me = $derived(view.me ?? null);
  const n = $derived(view.seats.length);
  // Everyone else, in turn order from the viewer (a spectator sees every seat up here).
  const others = $derived(
    me === null
      ? view.seats
      : Array.from({ length: n - 1 }, (_, i) => view.seats[(me + 1 + i) % n]),
  );
  const myTurn = $derived(me !== null && view.to_act === me && !busy);
  const drawing = $derived(myTurn && view.phase === "draw");
  const throwing = $derived(myTurn && view.phase === "discard");

  // --- the hand: how it is sorted, and the card picked --------------------------------------

  type Sort = "melds" | "suit" | "number";
  const SORTS: Sort[] = ["melds", "suit", "number"];
  let sort = $state<Sort>("melds");
  /** The player's own order, once they moved a card. */
  let order = $state.raw<string[] | null>(null);

  const sorted = $derived.by((): { cards: Card[]; joined: boolean }[] => {
    if (sort === "suit") return [{ cards: bySuit(view.my_cards), joined: false }];
    if (sort === "number") return [{ cards: byNumber(view.my_cards), joined: false }];
    const a = view.arrangement;
    if (!a) return [{ cards: view.my_cards, joined: false }];
    return [
      ...a.melds.map((m) => ({ cards: m as Card[], joined: true })),
      { cards: bySuit(a.loose), joined: false },
    ].filter((g) => g.cards.length);
  });
  const groups = $derived.by(() => {
    if (!order) return sorted;
    const places = order;
    // One just drawn goes last.
    const at = (c: Card) => (places.indexOf(cardKey(c)) + 99) % 99;
    return [{ cards: [...view.my_cards].sort((a, b) => at(a) - at(b)), joined: false }];
  });
  const shown = $derived(groups.flatMap((g) => g.cards));
  function nextSort() {
    if (!order) sort = SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length];
    order = null;
  }
  function moveCard(c: Card, to: number) {
    const keys = shown.map(cardKey).filter((k) => k !== cardKey(c));
    keys.splice(to, 0, cardKey(c));
    order = keys;
  }

  let selected = $state.raw<Card | null>(null);
  let cutting = $state(false);
  // Unpick a card that left the hand, or when the turn passes; a new hand is sorted again.
  $effect(() => {
    if (!throwing || (selected && !view.my_cards.some((c) => sameCard(c, selected!))))
      selected = null;
  });
  $effect(() => {
    void cardKey(selected ?? { number: 0, suit: "" });
    cutting = false;
  });
  $effect(() => {
    void view.hand_number;
    order = null;
  });

  const options = $derived(selected && throwing ? movesOf(view.moves, selected) : []);
  const throwMove = $derived(options.find((m) => m.kind === "discard") ?? null);
  const cutMove = $derived(options.find((m) => m.kind === "cut") ?? null);
  const canCut = (c: Card) =>
    throwing && view.moves.some((m) => m.kind === "cut" && m.card && sameCard(m.card, c));
  const canDraw = (source: "stock" | "pile") =>
    drawing && view.moves.some((m) => m.kind === "draw" && m.source === source);

  const cutWorth = $derived.by(() => {
    if (!cutMove) return null;
    if (cutMove.chinchon) return t(variant.cut);
    if (cutMove.points === 0 && view.minus_ten) return t("chinchon.hand.minusTen");
    return t("chinchon.cutPoints", { n: cutMove.points ?? 0 });
  });

  function pick(c: Card) {
    selected = selected && sameCard(selected, c) ? null : c;
  }
  function throwCard(card = selected) {
    if (!card || !movesOf(view.moves, card).some((m) => m.kind === "discard")) return;
    selected = null;
    onThrow(card);
  }
  function cut() {
    if (!selected || !cutMove) return;
    if (!cutting) {
      cutting = true;
      return;
    }
    const card = selected;
    selected = null;
    onCut(card);
  }
  const draw = (source: "stock" | "pile") => canDraw(source) && onDraw(source);

  const keydown = tableKeys(() => ({
    ...(throwing
      ? Object.fromEntries(shown.map((c, i) => [String(i + 1), () => pick(c)]))
      : undefined),
    m: () => draw("stock"),
    p: () => draw("pile"),
    t: () => throwing && throwCard(),
    c: cut,
    o: nextSort,
    escape: () => (selected = null),
  }));

  // --- words --------------------------------------------------------------------------------

  // A lesson: the server's hint for this turn, on the stock, the pile or a card.
  const hint = $derived(myTurn ? (view.hint ?? null) : null);
  const hintSource = (source: "stock" | "pile") => hint?.kind === "draw" && hint.source === source;
  const isHintCard = (c: Card) =>
    hint !== null && hint.kind !== "draw" && !!hint.card && sameCard(hint.card, c);
  const hintText = $derived.by(() => {
    if (hint === null) return null;
    if (hint.kind === "draw")
      return t(hint.source === "pile" ? "chinchon.hint.take" : "chinchon.hint.draw");
    const card = hint.card ? cardText(hint.card) : "";
    return t(hint.kind === "cut" ? "chinchon.hint.cut" : "chinchon.hint.discard", { card });
  });

  // What to do with the card in hand: the hand opens conga's pile, and a hand low enough to
  // cut says why it may not yet.
  const throwPrompt = $derived.by(() => {
    if (view.cut_blocked) return t(`conga.blocked.${view.cut_blocked}`);
    return t(view.pile || view.drawn ? "chinchon.throwHint" : "conga.open");
  });

  const line = $derived.by(() => {
    const now = thinking ? [] : events.length ? events : view.events.slice(-2);
    const texts = now.map((e) => eventText(e, view)).filter((x): x is string => x !== null);
    return texts.at(-1) ?? null;
  });
  const won = $derived(!thinking && events.some((e) => e.kind === "chinchon"));

  const handOver = $derived(view.phase === "over" || view.finished);
  const showHand = $derived(!view.ended && handOver && !busy && view.last_hand !== null);
  const seatName = (seat: number) => view.seats[seat]?.name ?? "";
  const isDrawn = (c: Card) => !!view.drawn && sameCard(view.drawn, c);
  const nameOf = (c: Card) =>
    variant.wild(c, view) ? `${cardText(c)}, ${t("chinchon.wild")}` : cardText(c);
</script>

<svelte:window onkeydown={keydown} />

<CardTable
  {view}
  home={variant.home}
  guide={variant.guide}
  {rules}
  {others}
  playing={me !== null}
  turn={view.to_act ?? null}
  dealer={view.dealer ?? null}
  dealerLabel={t("chinchon.dealer")}
  thinking={thinking ? beatSeat : null}
  {line}
  loud={won}
  {flights}
>
  {#snippet score()}
    {#each view.seats as s (s.seat)}
      <ScorePlate name={s.name} value={s.score} of={view.limit} mine={s.seat === me} out={s.out} />
    {/each}
  {/snippet}
  {#snippet note(s)}
    {#if s.out}<span class="text-rose-200">{t("chinchon.out")}</span>
    {:else if s.rejoined}{t("chinchon.rejoined")}{/if}
  {/snippet}
  {#snippet cards(s)}
    {#each { length: s.cards } as _, i (i)}<PlayingCard
        faceDown
        class="w-5 {i ? '-ml-4' : ''}"
      />{/each}
  {/snippet}

  {#snippet felt()}
    <span class="absolute top-2 left-1/2 -translate-x-1/2 text-xs text-emerald-50/80"
      >{t("chinchon.handNumber", { n: view.hand_number })}</span
    >
    <div class="stacks">
      {#each SOURCES as source (source)}
        {@const pile = source === "pile" ? view.pile : null}
        <div class="stack">
          <button
            type="button"
            class="source"
            class:can={canDraw(source)}
            class:hinted={hintSource(source)}
            data-hint={hintSource(source) || undefined}
            data-draw
            data-spot={source}
            data-card
            disabled={!canDraw(source)}
            aria-label={source === "stock"
              ? t("chinchon.stock")
              : pile
                ? `${t("chinchon.pile")}: ${cardText(pile)}`
                : t("chinchon.emptyPile")}
            onclick={() => draw(source)}
          >
            {#if source === "stock" && view.stock > 1}
              <PlayingCard faceDown class="absolute top-1 left-1 w-full opacity-70" />
            {/if}
            {#if source === "stock" && view.stock > 0}
              <PlayingCard faceDown class="relative w-full" />
            {:else if pile}
              <span class="block" data-spot={spotOf(cardKey(pile))}
                ><CardFace card={pile} class="w-full" /></span
              >
            {:else}
              <span class="empty"></span>
            {/if}
            {#if canDraw(source)}<Key k={source === "stock" ? "M" : "P"} />{/if}
          </button>
          <span
            >{source === "stock"
              ? t("chinchon.stockCount", { n: view.stock })
              : t("chinchon.pile")}</span
          >
        </div>
      {/each}
    </div>
  {/snippet}

  {#snippet prompt()}
    {#if hintText}
      <span class="font-semibold text-emerald-200" data-testid="hint">💡 {hintText}</span>
    {:else if cutting}
      <span class="font-semibold text-amber-300">{t("chinchon.cutSure")}</span>
    {:else if drawing}
      <span class="text-amber-200">{t("chinchon.yourTurn")} · {t("chinchon.drawHint")}</span>
    {:else if throwing}
      <span class="text-amber-200">{throwPrompt}</span>
    {:else if view.to_act !== null && view.to_act !== undefined && !handOver}
      <span class="text-amber-100/80"
        >{view.to_act === me
          ? t("chinchon.yourTurn")
          : t("chinchon.turnOf", { name: view.seats[view.to_act].name })}</span
      >
    {/if}
  {/snippet}

  {#snippet actions()}
    <button type="button" class="tool" onclick={nextSort}>
      {t("chinchon.sort")}
      <small>{t(order ? "chinchon.sort.hand" : `chinchon.sort.${sort}`)}</small>
    </button>
    <button
      type="button"
      class="tool main"
      class:soft={cutting}
      disabled={!throwMove}
      onclick={() => throwCard()}
    >
      {t("chinchon.throw")}
      {#if throwMove}<Key k="T" />{/if}
    </button>
    <button
      type="button"
      class="tool"
      class:main={cutting}
      class:cuttable={cutMove}
      disabled={!cutMove}
      onclick={cut}
    >
      {cutting ? t("chinchon.cutNow") : t("chinchon.cut")}
      {#if cutWorth}<small>{cutWorth}</small>
      {:else if view.arrangement}<small>{t("chinchon.loose", { n: view.arrangement.points })}</small
        >{/if}
      {#if cutMove}<Key k="C" />{/if}
    </button>
  {/snippet}

  {#snippet hand()}
    <CardHand
      {groups}
      label={t("game.myHand")}
      {nameOf}
      keyOf={cardKey}
      usable={() => throwing}
      {selected}
      onTap={pick}
      onDrop={throwCard}
      onMove={moveCard}
      ring={(c) =>
        isHintCard(c) ? "ring-4 ring-emerald-300" : isDrawn(c) ? "ring-2 ring-sky-300" : ""}
    >
      {#snippet face(c)}<CardFace card={c} wild={variant.wild(c, view)} class="w-full" />{/snippet}
      {#snippet badge(c)}
        {#if isHintCard(c)}<span
            class="absolute -top-2 -left-1.5 rounded-full bg-emerald-300 px-1 text-xs"
            title={t("table.hint")}
            data-testid="hint-card">💡</span
          >{:else if canCut(c)}<span
            class="absolute bottom-1 left-1 rounded-full bg-amber-300 px-1 text-xs text-amber-950"
            aria-hidden="true">✂</span
          >{/if}
      {/snippet}
    </CardHand>
  {/snippet}
  {#snippet flying(flight)}
    {#if flight.card}<CardFace
        card={flight.card}
        wild={variant.wild(flight.card, view)}
        class="w-full"
      />{:else}<PlayingCard faceDown class="w-full" />{/if}
  {/snippet}

  {#if showHand && !view.finished}
    <div
      class="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-3"
      role="dialog"
      aria-label={t("chinchon.hand.title")}
    >
      <section
        class="table-glass flex max-h-full w-full max-w-lg flex-col rounded-2xl p-3 sm:p-4"
        data-testid="hand-result"
      >
        <HandResult {view} />
        <p class="mt-2 text-center text-xs text-amber-100/70">{t("chinchon.hand.next")}</p>
      </section>
    </div>
  {:else if showHand}
    <Summary
      {view}
      end={summaryOf(view)}
      more={{ label: t("chinchon.hand.title"), body: lastHand }}
    />
  {/if}
</CardTable>

{#snippet lastHand()}<HandResult {view} />{/snippet}

<style>
  .stacks {
    position: absolute;
    inset: 1.6rem 0.5rem 2rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2rem;
  }
  .stack {
    display: grid;
    justify-items: center;
    gap: 0.35rem;
    font-size: 0.75rem;
    color: #ecfdf5;
  }
  .source {
    position: relative;
    width: min(var(--card), 4.75rem);
    border-radius: 4% / 2.7%;
    transition: transform 0.15s ease-out;
  }
  .source.can {
    cursor: pointer;
    box-shadow: 0 0 0 4px var(--table-accent-lit);
  }
  .source.can.hinted {
    box-shadow: 0 0 0 4px #6ee7b7;
  }
  .source.can:hover {
    transform: translateY(-0.25rem);
  }
  .source:focus-visible {
    outline: 3px solid var(--table-line);
    outline-offset: 5px;
  }
  .empty {
    display: block;
    aspect-ratio: 2 / 3.1;
    border: 2px dashed rgb(236 253 245 / 0.35);
    border-radius: 0.5rem;
  }
  .tool.soft {
    filter: saturate(0.4);
  }
  .tool.cuttable {
    border-color: var(--table-accent-lit);
  }
  @media (min-width: 768px) and (min-height: 501px) {
    .stacks {
      gap: 3.5rem;
    }
    .source {
      width: 6.25rem;
    }
  }
  @media (max-height: 500px) {
    .stacks {
      inset: 0.3rem 0.5rem 1.6rem;
    }
    .source {
      width: 3rem;
    }
  }
</style>
