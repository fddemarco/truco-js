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
  import CardFace from "./Card.svelte";
  import HandPanel from "./HandPanel.svelte";
  import { CHINCHON_PARTY } from "./party";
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

  // Chinchón's table, inside the table kit's shell: the other players across the top, the
  // mazo and the pozo on the felt, this seat's hand at the bottom. On your turn you tap the
  // mazo or the pozo to draw, then pick a card and throw it (a second tap throws it too) or
  // cut with it. Conga is played on this same table (`variants.ts`). Buttons keep their place and grey out when they can't be used.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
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
    onDraw: (source: "mazo" | "pozo") => void;
    onThrow: (card: Card) => void;
    onCut: (card: Card) => void;
  } = $props();
  const variant = $derived(variantOf(view));
  const rules = $derived(variant.rules[i18n.locale === "en" ? "en" : "es"]);

  type Sort = "juegos" | "palo" | "numero";
  const SORTS: Sort[] = ["juegos", "palo", "numero"];

  const me = $derived(view.me ?? null);
  const n = $derived(view.seats.length);
  // Everyone else, in turn order from the viewer (a spectator sees every seat up here).
  const others = $derived(
    me === null
      ? view.seats
      : Array.from({ length: n - 1 }, (_, i) => view.seats[(me + 1 + i) % n]),
  );
  const myTurn = $derived(me !== null && view.to_act === me && !busy);
  const drawing = $derived(myTurn && view.phase === "robar");
  const throwing = $derived(myTurn && view.phase === "tirar");

  let sort = $state<Sort>("juegos");
  let selected = $state<Card | null>(null);
  // Unpick a card that left the hand, or when the turn passes.
  $effect(() => {
    if (selected && !view.my_cards.some((c) => sameCard(c, selected!))) selected = null;
    if (!throwing) selected = null;
  });

  /** The hand in groups: each juego, then the loose cards; or one group in a plain order. */
  const groups = $derived.by((): { cards: Card[]; juego: boolean }[] => {
    if (sort === "palo") return [{ cards: bySuit(view.my_cards), juego: false }];
    if (sort === "numero") return [{ cards: byNumber(view.my_cards), juego: false }];
    const a = view.arrangement;
    if (!a) return [{ cards: view.my_cards, juego: false }];
    return [
      ...a.melds.map((m) => ({ cards: m, juego: true })),
      { cards: bySuit(a.loose), juego: false },
    ].filter((g) => g.cards.length);
  });

  const options = $derived(selected && throwing ? movesOf(view.moves, selected) : []);
  const throwMove = $derived(options.find((m) => m.kind === "tirar") ?? null);
  const cutMove = $derived(options.find((m) => m.kind === "cortar") ?? null);
  const canCut = (c: Card) =>
    throwing && view.moves.some((m) => m.kind === "cortar" && m.card && sameCard(m.card, c));
  const canDraw = (source: "mazo" | "pozo") =>
    drawing && view.moves.some((m) => m.kind === "robar" && m.source === source);

  const cutLabel = $derived.by(() => {
    if (!cutMove) return t("chinchon.cut");
    if (cutMove.chinchon) return t(variant.cut);
    if (cutMove.points === 0 && view.menos_diez) return t("chinchon.cutMenosDiez");
    return t("chinchon.cutPoints", { n: cutMove.points ?? 0 });
  });

  // Assisted mode: the server's hint for this turn, on the mazo, the pozo or a card.
  const hint = $derived(myTurn ? (view.hint ?? null) : null);
  const hintSource = (source: "mazo" | "pozo") => hint?.kind === "robar" && hint.source === source;
  const isHintCard = (c: Card) =>
    hint !== null && hint.kind !== "robar" && !!hint.card && sameCard(hint.card, c);
  const hintText = $derived.by(() => {
    if (hint === null) return null;
    if (hint.kind === "robar") return t("chinchon.hint.robar", { source: hint.source ?? "mazo" });
    const card = hint.card ? cardText(hint.card) : "";
    return t(hint.kind === "cortar" ? "chinchon.hint.cortar" : "chinchon.hint.tirar", { card });
  });

  function pick(c: Card) {
    if (!throwing) return;
    if (selected && sameCard(selected, c)) {
      // A second tap throws it, unless it could also cut: then the buttons decide.
      if (throwMove && !cutMove) throwCard();
      return;
    }
    selected = c;
  }

  function throwCard() {
    if (!selected || !throwMove) return;
    const card = selected;
    selected = null;
    onThrow(card);
  }

  function cut() {
    if (!selected || !cutMove) return;
    const card = selected;
    selected = null;
    onCut(card);
  }

  // What to do with the card in hand: the mano opens conga's pozo, and a hand low enough to
  // cut says why it may not yet.
  const throwPrompt = $derived.by(() => {
    if (view.cut_blocked) return t(`conga.blocked.${view.cut_blocked}`);
    return t(view.pozo || view.drawn ? "chinchon.throwHint" : "conga.open");
  });

  const line = $derived.by(() => {
    const shown = events.length ? events : view.events.slice(-2);
    const texts = shown.map((e) => eventText(e, view)).filter((x): x is string => x !== null);
    return texts.at(-1) ?? null;
  });
  const chinchon = $derived(events.some((e) => e.kind === "chinchon"));

  const handOver = $derived(view.phase === "terminada" || view.finished);
  const showHand = $derived(!view.ended && handOver && !busy && view.last_hand !== null);
  // Card width on the felt and in the hand: eight cards and the gaps between juegos fit a
  // phone's width.
  const handCard = "width: min(4.75rem, calc((100vw - 3rem) / 8.6))";
  const seatName = (seat: number) => view.seats[seat]?.name ?? "";
</script>

<div
  class="theme-table table-panel fixed inset-0 z-30 flex flex-col gap-2 overflow-hidden p-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-amber-50 select-none"
>
  <MascotFloor game={view.game} gameId={view.id} over={view.finished} />
  <!-- the score: every player against the limit -->
  <header class="flex items-start gap-2 text-xs">
    <TableMenu home={variant.home} guide={variant.guide} {rules} />
    <div
      class="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-1.5"
      data-testid="score"
    >
      {#each view.seats as s (s.seat)}
        <div
          class="rounded-full px-2.5 py-1 {s.seat === me
            ? 'bg-amber-400/25 ring-1 ring-amber-300/60'
            : 'bg-black/30'} {s.out ? 'opacity-50' : ''}"
        >
          <span class="font-semibold {s.out ? 'line-through' : ''}">{s.name}</span>
          <span class="ml-1 font-black tabular-nums">{s.score}</span>
          <span class="text-amber-100/60">/ {view.limit}</span>
        </div>
      {/each}
      <span class="text-amber-100/60">{t("chinchon.handNumber", { n: view.hand_number })}</span>
      {#if view.party}
        <TablePartyStrip
          party={view.party}
          catalogue={CHINCHON_PARTY}
          sideName={seatName}
          nextText={(n) => t("chinchon.party.next", { n: n + 1 })}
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
          : ''} {s.out ? 'opacity-40 grayscale' : ''}"
        data-testid="seat-{s.seat}"
      >
        <div class="relative">
          <Avatar character={s.character} label={s.name} class="w-12 sm:w-16" />
          {#if view.dealer === s.seat}
            <span
              class="absolute -right-2 -bottom-1 rounded-full bg-amber-400 px-1.5 text-[0.6rem] font-bold text-amber-950"
              >{t("chinchon.dealer")}</span
            >
          {/if}
        </div>
        <span class="max-w-24 truncate text-xs font-semibold">{s.name}</span>
        {#if s.out}
          <span class="text-[0.65rem] text-rose-200">{t("chinchon.out")}</span>
        {:else if s.rejoined}
          <span class="text-[0.65rem] text-amber-200">{t("chinchon.rejoined")}</span>
        {/if}
        <div class="mt-0.5 h-8">
          {#if s.cards}
            <Hand cards={s.cards} width={14} label={s.name} />
          {/if}
        </div>
        {#if thinking && beatSeat === s.seat}
          <span class="animate-pulse text-xs">…</span>
        {/if}
      </div>
    {/each}
  </section>

  <!-- the mazo and the pozo -->
  <section
    data-solid
    class="felt-inset relative flex min-h-0 flex-1 items-center justify-center gap-6 rounded-[2rem] p-3 {chinchon
      ? 'chinchon-flash'
      : ''}"
    data-testid="mesa"
  >
    <div class="flex flex-col items-center gap-1">
      <button
        class="relative rounded-lg transition {canDraw('mazo')
          ? `ring-4 hover:-translate-y-1 ${hintSource('mazo') ? 'ring-emerald-300' : 'ring-amber-300'}`
          : ''}"
        data-hint={hintSource("mazo") || undefined}
        disabled={!canDraw("mazo")}
        aria-label={t("chinchon.mazo")}
        onclick={() => onDraw("mazo")}
      >
        {#if view.stock > 1}
          <PlayingCard faceDown class="absolute top-1 left-1 w-20 opacity-70 sm:w-24" />
        {/if}
        {#if view.stock > 0}
          <PlayingCard faceDown class="relative w-20 sm:w-24" />
        {:else}
          <div
            class="aspect-[2/3] w-20 rounded-lg border-2 border-dashed border-emerald-100/30 sm:w-24"
          ></div>
        {/if}
      </button>
      <span class="text-xs text-emerald-50/80">{t("chinchon.mazoCount", { n: view.stock })}</span>
    </div>
    <div class="flex flex-col items-center gap-1">
      <button
        class="rounded-lg transition {canDraw('pozo')
          ? `ring-4 hover:-translate-y-1 ${hintSource('pozo') ? 'ring-emerald-300' : 'ring-amber-300'}`
          : ''}"
        data-hint={hintSource("pozo") || undefined}
        disabled={!canDraw("pozo")}
        aria-label={view.pozo
          ? `${t("chinchon.pozo")}: ${cardText(view.pozo)}`
          : t("chinchon.emptyPozo")}
        onclick={() => onDraw("pozo")}
      >
        {#if view.pozo}
          {#key cardKey(view.pozo)}
            <CardFace card={view.pozo} class="pozo-in w-20 sm:w-24" />
          {/key}
        {:else}
          <div
            class="aspect-[2/3] w-20 rounded-lg border-2 border-dashed border-emerald-100/30 sm:w-24"
          ></div>
        {/if}
      </button>
      <span class="text-xs text-emerald-50/80">{t("chinchon.pozo")}</span>
    </div>
  </section>

  <p
    class="min-h-6 text-center text-sm font-semibold {chinchon ? 'text-amber-300' : ''}"
    aria-live="polite"
  >
    {line ?? ""}
  </p>

  <!-- this seat: the prompt, the buttons, then the hand -->
  {#if me !== null}
    <section class="flex flex-col items-center gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {#if hintText}
        <p class="text-center text-xs font-semibold text-emerald-200" data-testid="hint">
          💡 {hintText}
        </p>
      {/if}
      <div class="min-h-5 text-center text-sm">
        {#if drawing}
          <span class="text-amber-200">{t("chinchon.yourTurn")} · {t("chinchon.drawHint")}</span>
        {:else if throwing}
          <span class="text-amber-200">{throwPrompt}</span>
        {:else if view.to_act !== null && view.to_act !== undefined && !handOver}
          <span class="text-amber-100/70"
            >{t("chinchon.turnOf", { name: view.seats[view.to_act].name })}</span
          >
        {/if}
      </div>
      <div class="flex w-full max-w-md items-center justify-between gap-2">
        <div class="flex gap-1" role="group" aria-label={t("chinchon.sort")}>
          {#each SORTS as s (s)}
            <button
              class="rounded-full px-2 py-1 text-xs {sort === s
                ? 'bg-amber-300/30 font-semibold'
                : 'bg-black/25 text-amber-100/70'}"
              aria-pressed={sort === s}
              onclick={() => (sort = s)}>{t(`chinchon.sort.${s}`)}</button
            >
          {/each}
        </div>
        <div class="flex gap-2">
          <button class="btn min-h-10" disabled={!throwMove} onclick={throwCard}
            >{t("chinchon.throw")}</button
          >
          <button class="btn btn-primary min-h-10" disabled={!cutMove} onclick={cut}
            >{cutLabel}</button
          >
        </div>
      </div>
      <div class="lively flex items-end justify-center gap-2" data-testid="my-hand">
        {#each groups as g, gi (gi)}
          <div
            class="flex gap-0.5 rounded-lg pb-1 {g.juego ? 'border-b-2 border-amber-300/70' : ''}"
          >
            {#each g.cards as c (cardKey(c))}
              {@const isSelected = selected !== null && sameCard(selected, c)}
              {@const isDrawn =
                view.drawn !== null && view.drawn !== undefined && sameCard(view.drawn, c)}
              <button
                class="relative rounded-lg transition {isSelected
                  ? '-translate-y-3 ring-4 ring-amber-300'
                  : throwing
                    ? 'hover:-translate-y-1'
                    : ''} {isDrawn && !isSelected ? 'ring-2 ring-sky-300' : ''} {isHintCard(c) &&
                !isSelected
                  ? 'ring-2 ring-emerald-300'
                  : ''}"
                disabled={!throwing}
                aria-pressed={isSelected}
                aria-label={variant.wild(c, view)
                  ? `${cardText(c)}, ${t("chinchon.wild")}`
                  : cardText(c)}
                title={isDrawn ? t("chinchon.drawn") : undefined}
                onclick={() => pick(c)}
              >
                <CardFace card={c} wild={variant.wild(c, view)} style={handCard} />
                {#if isHintCard(c)}
                  <span
                    class="absolute -top-2 -left-1.5 rounded-full bg-emerald-300 px-1 text-[0.65rem]"
                    title={t("table.hint")}
                    data-testid="hint-card">💡</span
                  >
                {/if}
                {#if canCut(c)}
                  <span
                    class="absolute -top-1.5 -right-1 rounded-full bg-amber-300 px-1 text-[0.6rem] text-amber-950"
                    aria-hidden="true">✂</span
                  >
                {/if}
              </button>
            {/each}
          </div>
        {/each}
      </div>
      <div class="flex items-center gap-2 text-xs text-amber-100/70">
        <span class="font-semibold">{view.seats[me].name}</span>
        {#if view.dealer === me}<span
            class="rounded-full bg-amber-400 px-1.5 font-bold text-amber-950"
            >{t("chinchon.dealer")}</span
          >{/if}
        {#if view.arrangement}
          <span>· {t("chinchon.loose", { n: view.arrangement.points })}</span>
        {/if}
      </div>
    </section>
  {/if}

  {#if showHand}
    <HandPanel {view} />
  {/if}
  {#if view.party}
    <PartyReveal revealed={view.party.revealed} sideName={seatName} catalogue={CHINCHON_PARTY} />
  {/if}
</div>

<style>
  .chinchon-flash {
    animation: chinchon calc(1.2s / var(--pace, 1)) ease-out;
  }
  @keyframes chinchon {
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
  :global(.pozo-in) {
    animation: pozo-in calc(0.35s / var(--pace, 1)) ease-out;
  }
  @keyframes pozo-in {
    from {
      transform: translateY(-1.5rem) rotate(-8deg);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .chinchon-flash,
    :global(.pozo-in) {
      animation: none;
    }
  }
</style>
