<script lang="ts">
  import { untrack } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import Hand from "$lib/components/Hand.svelte";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { off } from "$lib/view";
  import House from "./House.svelte";
  import ResultPanel from "./ResultPanel.svelte";
  import {
    cardPlace,
    flightsOf,
    handPlace,
    housePlace,
    placesIn,
    type Flight,
    type Places,
  } from "./flights";
  import { CASITA_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { cardText, moveText, stepText } from "./text";
  import {
    arrange,
    cardKey,
    movesOf,
    sameCard,
    suitOf,
    type Card,
    type CasitaEvent,
    type CasitaMove,
    type CasitaView,
  } from "./types";

  // Casita robada's table, inside the table kit's shell: the other players across the top, each
  // with their casita beside them, the table's cards on the felt, this seat's casita and hand
  // at the bottom. A card that does one thing is played with one tap; one that could do more
  // lights up the places it can go, and the next tap chooses.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    onPlay,
  }: {
    view: CasitaView;
    /** The events of the move on screen (the beat), else none. */
    events: CasitaEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onPlay: (move: CasitaMove) => Promise<void> | void;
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

  let sending = $state(false); // a move is on its way: a second tap must not send another
  const myTurn = $derived(me !== null && view.to_act === me && !busy && !sending);
  const mustDrop = $derived(myTurn && view.moves.every((m) => m.kind === "tirar"));

  let selected = $state<Card | null>(null);
  let pointed = $state<Card | null>(null); // the card under the pointer or in focus
  $effect(() => {
    if (!myTurn) selected = pointed = null;
  });
  const options = $derived(myTurn && selected ? movesOf(view.moves, selected) : []);
  // What lights up: where the picked card can go, or what the one pointed at would take.
  const shown = $derived(
    options.length ? options : myTurn && pointed ? movesOf(view.moves, pointed) : [],
  );
  const onTable = (moves: CasitaMove[], c: Card) =>
    moves.find((m) => m.kind === "levantar" && m.card.number === c.number);
  const onHouse = (moves: CasitaMove[], seat: number) =>
    moves.find((m) => (seat === me ? m.kind === "agregar" : m.target === seat));

  async function play(move: CasitaMove) {
    selected = pointed = null;
    sending = true;
    try {
      await onPlay(move);
    } finally {
      sending = false;
    }
  }

  function pick(c: Card) {
    const moves = myTurn ? movesOf(view.moves, c) : [];
    if (moves.length === 1) void play(moves[0]);
    else if (moves.length) selected = selected && sameCard(selected, c) ? null : c;
  }

  function onKey(e: KeyboardEvent) {
    const target = e.target as HTMLElement | null;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
    if (e.key === "Escape") selected = null;
    const c = /^[1-3]$/.test(e.key) ? view.my_cards[Number(e.key) - 1] : undefined;
    if (c) pick(c);
  }

  // Assisted mode: the server's hint for this turn.
  const hint = $derived(myTurn ? (view.hint ?? null) : null);

  const prompt = $derived.by(() => {
    if (view.to_act === null || view.to_act === undefined || busy || sending) return "";
    if (view.to_act !== me) return t("casita.turnOf", { name: view.seats[view.to_act].name });
    if (options.length) return t("casita.pickPlace", { card: cardText(options[0].card) });
    return t(mustDrop ? "casita.mustDrop" : "casita.yourTurn");
  });

  const line = $derived.by(() => {
    if (thinking) return "";
    if (events.length) return stepText(events, view);
    return stepText(view.events.slice(-1), view);
  });
  const theft = $derived(thinking ? undefined : events.find((e) => e.kind === "robar"));

  // The felt: four places a row, two rows at least, and every card stays where it is.
  let places: (Card | null)[] = [];
  const spots = $derived((places = arrange(places, view.table)));
  const cells = $derived(Math.max(8, Math.ceil(spots.length / 4) * 4));

  // Cards on their way: the places before the page changes, then after it.
  let root = $state<HTMLElement>();
  let before: Places = new Map();
  let flights = $state<Flight[]>([]);
  $effect.pre(() => {
    void view;
    if (root) before = placesIn(root);
  });
  $effect(() => {
    void view;
    const moved = thinking ? [] : events;
    untrack(() => {
      const still = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      flights = root && moved.length && !still ? flightsOf(moved, before, placesIn(root)) : [];
    });
  });

  const handOver = $derived(view.to_act === null || view.to_act === undefined);
  const showResult = $derived(
    !view.ended && handOver && !busy && view.last_hand !== null && view.hand_number > 0,
  );
</script>

<svelte:window onkeydown={onKey} />

{#snippet house(seat: number, width: string)}
  {@const s = view.seats[seat]}
  {@const move = onHouse(options, seat)}
  <button
    type="button"
    class="rounded-xl p-1 transition {onHouse(shown, seat)
      ? 'bg-amber-300/25 ring-4 ring-amber-300'
      : ''} {theft?.target === seat ? 'robbed' : ''}"
    disabled={!move}
    aria-label={move ? moveText(move, view) : undefined}
    data-testid="house-{seat}"
    onclick={() => move && void play(move)}
  >
    <span class="block" data-place={housePlace(seat)}>
      <House top={s.top ?? null} count={s.casita} owner={s.name} {width} />
    </span>
  </button>
{/snippet}

{#snippet deals(seat: number)}
  {#if view.dealer === seat}
    <span
      class="absolute -right-2 -bottom-1 rounded-full bg-amber-400 px-1.5 text-[0.6rem] font-bold text-amber-950"
      >{t("casita.dealer")}</span
    >
  {/if}
{/snippet}

<div
  bind:this={root}
  class="table-panel fixed inset-0 z-30 flex flex-col gap-2 overflow-hidden p-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-amber-50 select-none md:pt-4"
>
  <MascotFloor game="casita" gameId={view.id} over={view.finished} />
  <!-- the hands won, in a partida of more than one; on a phone it leaves the kit's ping its row -->
  <header class="flex items-start gap-2 text-sm max-md:min-h-[4.25rem]">
    <TableMenu home="/casita" guide={CASITA_GUIDE} {rules} />
    <div
      class="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2"
      data-testid="score"
    >
      {#if view.target > 1}
        {#each view.seats as s (s.seat)}
          <div
            class="rounded-full px-2 py-1 sm:px-3 {s.seat === me
              ? 'bg-amber-400/25 ring-1 ring-amber-300/60'
              : 'bg-black/30'}"
          >
            <span class="font-semibold">{s.name}</span>
            <span class="ml-1 font-black tabular-nums">{view.score[s.seat]}</span>
            <span class="text-amber-100/60 max-sm:hidden">/ {view.target}</span>
          </div>
        {/each}
        <span class="text-xs text-amber-100/60 max-sm:hidden"
          >{t("casita.handNumber", { n: view.hand_number })}</span
        >
      {/if}
    </div>
    <ScreenButton class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45" />
  </header>

  <!-- the other players, each with their casita -->
  <section class="mx-auto flex w-full max-w-4xl justify-around gap-1">
    {#each others as s (s.seat)}
      <div
        class="flex min-w-0 items-center gap-1 rounded-xl px-1.5 py-1 transition sm:gap-3 sm:px-3 {view.to_act ===
        s.seat
          ? 'bg-amber-300/20 ring-2 ring-amber-300'
          : ''}"
        data-testid="seat-{s.seat}"
      >
        <div class="flex min-w-0 flex-col items-center">
          <div class="relative">
            <Avatar character={s.character} label={s.name} class="w-11 sm:w-16" />
            {@render deals(s.seat)}
          </div>
          <span class="max-w-14 truncate text-xs font-semibold sm:max-w-24">{s.name}</span>
          <div class="h-7" data-place={handPlace(s.seat)}>
            {#if thinking && beatSeat === s.seat}
              <span class="animate-pulse text-sm font-black" data-testid="thinking">…</span>
            {:else if s.cards}
              <Hand cards={s.cards} width={14} label={s.name} />
            {/if}
          </div>
        </div>
        {@render house(s.seat, "var(--house)")}
      </div>
    {/each}
  </section>

  <!-- the table's cards -->
  <section
    data-solid
    class="felt-inset mx-auto min-h-0 w-full max-w-4xl flex-1 rounded-[2rem] p-3"
    data-testid="mesa"
  >
    <div class="felt" style="--rows: {cells / 4}">
      {#each { length: cells } as _, i (i)}
        {@const c = spots[i] ?? null}
        <div
          class={c && flights.some((f) => f.id === cardKey(c)) ? "landing" : ""}
          data-place={c ? cardPlace(c) : undefined}
        >
          {#if c}
            {@const move = onTable(options, c)}
            <button
              type="button"
              class="block w-full rounded-lg transition {onTable(shown, c)
                ? '-translate-y-1 ring-4 ring-amber-300'
                : ''}"
              disabled={!move}
              aria-label={move ? moveText(move, view) : undefined}
              onclick={() => move && void play(move)}
            >
              <PlayingCard number={c.number} suit={suitOf(c)} class="block w-full" />
            </button>
          {/if}
        </div>
      {/each}
    </div>
  </section>

  <!-- what is going on, and the mazo: always in the same place -->
  <section class="mx-auto flex w-full max-w-4xl items-center gap-2">
    <div class="min-h-12 min-w-0 flex-1 text-center text-sm">
      <p class="font-semibold {theft ? 'text-base text-amber-300' : ''}" aria-live="polite">
        {line}
      </p>
      <p class={myTurn ? "font-bold text-amber-300" : "text-amber-100/70"} data-testid="prompt">
        {prompt}
      </p>
      {#if view.assisted}
        <p class="min-h-4 text-xs font-semibold text-emerald-200" data-testid="hint">
          {hint ? `💡 ${moveText(hint, view)}` : ""}
        </p>
      {/if}
    </div>
    <div
      class="flex shrink-0 items-center gap-2 rounded-xl bg-black/30 px-3 py-1 text-xs leading-tight"
      data-testid="mazo"
    >
      <PlayingCard faceDown class="w-5 {view.stock ? '' : 'opacity-25'}" />
      <span
        >{t("casita.mazo")}<br /><span class="text-base font-bold tabular-nums">{view.stock}</span
        ></span
      >
    </div>
  </section>

  <!-- this seat: its casita and its hand -->
  {#if me !== null}
    <section
      class="flex items-end justify-center gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:gap-8"
    >
      <div class="relative flex flex-col items-center">
        {@render house(me, "var(--mine)")}
        <span class="mt-2 text-xs font-semibold text-amber-100/80">{t("casita.yours")}</span>
      </div>
      <div class="flex flex-col items-center gap-1">
        <div
          class="hand lively flex gap-1.5 sm:gap-2"
          data-testid="my-hand"
          data-place={handPlace(me)}
        >
          {#each view.my_cards as c, i (cardKey(c))}
            {@const playable = myTurn && movesOf(view.moves, c).length > 0}
            {@const chosen = selected !== null && sameCard(selected, c)}
            {@const hinted = hint !== null && sameCard(hint.card, c)}
            <button
              type="button"
              class="relative rounded-lg transition {chosen
                ? '-translate-y-3 ring-4 ring-amber-300'
                : playable
                  ? 'ring-2 ring-amber-300/80 hover:-translate-y-1'
                  : myTurn
                    ? 'opacity-50'
                    : 'opacity-90'}"
              disabled={!playable}
              aria-pressed={chosen}
              aria-keyshortcuts={String(i + 1)}
              data-place={cardPlace(c)}
              onclick={() => pick(c)}
              onpointerenter={(e) => e.pointerType === "mouse" && (pointed = c)}
              onpointerleave={() => (pointed = null)}
              onfocus={() => (pointed = c)}
              onblur={() => (pointed = null)}
            >
              <PlayingCard number={c.number} suit={suitOf(c)} style="width: var(--hand)" />
              <span
                class="absolute -top-2 -left-1.5 rounded-full bg-emerald-300 px-1 text-xs"
                title={t("table.hint")}
                data-testid={hinted ? "hint-card" : undefined}
                {...off(!hinted)}>💡</span
              >
            </button>
          {/each}
        </div>
        <span class="relative text-xs font-semibold text-amber-100/70"
          >{view.seats[me].name}{#if view.dealer === me}<span
              class="ml-1 rounded-full bg-amber-400 px-1.5 text-[0.6rem] font-bold text-amber-950"
              >{t("casita.dealer")}</span
            >{/if}</span
        >
      </div>
    </section>
  {/if}

  {#each flights as f (f)}
    <div
      class="flight"
      class:pile={f.pile}
      style="left: {f.from.x}px; top: {f.from.y}px; width: {f.from.width}px; --dx: {f.to.x -
        f.from.x}px; --dy: {f.to.y - f.from.y}px; --size: {f.to.width / f.from.width}"
      aria-hidden="true"
    >
      <PlayingCard number={f.card.number} suit={suitOf(f.card)} class="block w-full" />
    </div>
  {/each}

  {#if showResult}
    <ResultPanel {view} />
  {/if}
</div>

<style>
  .table-panel {
    --house: clamp(2.1rem, 10vw, 4.2rem);
    --mine: clamp(3rem, min(15vw, 11dvh), 5.2rem);
    --hand: clamp(3.6rem, min(19vw, 13dvh), 6.2rem);
  }
  .hand {
    min-height: calc(var(--hand) * 1.5);
    min-width: calc(var(--hand) * 3 + 0.75rem);
    justify-content: center;
  }
  .felt-inset {
    container-type: size;
  }
  .felt {
    --card: min(
      (100cqw - 1.5rem) / 4,
      (100cqh - (var(--rows) - 1) * 0.5rem) / var(--rows) / 1.5,
      7rem
    );
    display: grid;
    height: 100%;
    grid-template-columns: repeat(4, calc(var(--card)));
    grid-auto-rows: calc(var(--card) * 1.5);
    gap: 0.5rem;
    place-content: center;
  }
  .flight {
    position: fixed;
    z-index: 45;
    pointer-events: none;
    transform-origin: 0 0;
    animation: fly 0.5s ease-in-out both;
  }
  .flight.pile {
    animation-duration: 0.85s;
    filter: drop-shadow(3px 3px 0 #f6eedb) drop-shadow(3px 3px 0 #a8957a);
  }
  @keyframes fly {
    85% {
      opacity: 1;
    }
    to {
      transform: translate(var(--dx), var(--dy)) scale(var(--size));
      opacity: 0;
    }
  }
  .landing {
    animation: land 0.5s step-end both;
  }
  @keyframes land {
    from {
      opacity: 0;
    }
  }
  .robbed {
    animation: robbed 0.5s ease-in-out;
  }
  @keyframes robbed {
    25% {
      transform: rotate(-5deg);
    }
    50% {
      transform: rotate(4deg);
    }
    75% {
      transform: rotate(-3deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .robbed {
      animation: none;
    }
  }
</style>
