<script lang="ts">
  import { MediaQuery } from "svelte/reactivity";
  import { play as sound } from "$lib/audio.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { MOBILE_QUERY } from "$lib/controls";
  import { i18n, t } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import { profile } from "$lib/profile.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { off } from "$lib/view";
  import BetPanel from "./BetPanel.svelte";
  import Chips from "./Chips.svelte";
  import EndPanel from "./EndPanel.svelte";
  import PokerCard from "./PokerCard.svelte";
  import { POKER_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { MY_BET, places } from "./seating";
  import SeatPlace from "./SeatPlace.svelte";
  import { chips, eventText, handName, outcome } from "./text";
  import {
    asCard,
    cardKey,
    sameCard,
    type CardModel,
    type PokerEvent,
    type PokerMove,
    type PokerView,
  } from "./types";

  // Poker's table, inside the table kit's shell: the others around an oval felt with the board
  // and the pot in the middle, and this seat's cards and betting panel below it.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    onMove,
  }: {
    view: PokerView;
    /** The events of the move on screen (the beat), else none. */
    events: PokerEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onMove: (move: PokerMove) => Promise<void> | void;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);
  const phone = new MediaQuery(MOBILE_QUERY, false);

  const me = $derived(view.me ?? null);
  const mine = $derived(me === null ? null : view.seats[me]);
  const n = $derived(view.seats.length);
  // Everyone else, in turn order from the viewer (a spectator sees every seat up here).
  const others = $derived(
    me === null
      ? view.seats
      : Array.from({ length: n - 1 }, (_, i) => view.seats[(me + 1 + i) % n]),
  );
  // How the room for the table is shaped decides where everyone sits.
  let room = $state({ width: 0, height: 0 });
  const tall = $derived(room.width ? room.width < room.height * 1.35 : phone.current);
  const spots = $derived(places(others.length, tall));

  let sending = $state(false); // a move is on its way: a second tap must not send another
  const options = $derived(busy || sending ? null : (view.options ?? null));
  const spot = $derived(
    options && mine ? { options, bet: mine.bet ?? 0, pot: view.pot ?? 0 } : null,
  );
  const raising = $derived(view.seats.some((s) => (s.bet ?? 0) > 0));
  const turn = $derived(thinking ? beatSeat : busy ? null : (view.to_act ?? null));

  const myTurn = $derived(options !== null);
  let hadTurn = false;
  $effect(() => {
    if (myTurn && !hadTurn) sound("turn");
    hadTurn = myTurn;
  });

  async function send(move: PokerMove) {
    sending = true;
    try {
      await onMove(move);
    } finally {
      sending = false;
    }
  }

  // --- the end of a hand ---------------------------------------------------------------------

  const over = $derived(view.hand_over ?? false);
  const result = $derived(outcome(view));
  /** The cards that won: with a showdown on, every other one goes dark. */
  const winning = $derived(
    over && view.showdown ? view.seats.flatMap((s) => (s.won ? (s.made?.cards ?? []) : [])) : null,
  );
  const dims = (card: CardModel) =>
    winning !== null && winning.length > 0 && !winning.some((w) => sameCard(w, card));

  const board = $derived(view.board ?? []);
  const pots = $derived((view.pots ?? []).length > 1 ? view.pots : []);

  // --- words -----------------------------------------------------------------------------------

  const line = $derived.by(() => {
    if (thinking) return "";
    const shown = events.length ? events : view.events.slice(-1);
    return shown.map((e) => eventText(e, view)).findLast((x) => x !== null) ?? "";
  });
  const out = $derived(mine?.place !== null && mine?.place !== undefined && !view.finished);
  const hint = $derived(options ? (view.hint ?? null) : null);
  const hintText = $derived.by(() => {
    if (!hint) return "";
    const move =
      hint.kind === "apostar"
        ? hint.to === options?.max_to
          ? t("poker.hint.allIn")
          : t(raising ? "poker.hint.subir" : "poker.hint.apostar", { n: chips(hint.to ?? 0) })
        : t(`poker.hint.${hint.kind}`);
    return t("poker.hint", { move, chance: hint.chance });
  });
  const prompt = $derived.by(() => {
    if (out) return t("poker.youAreOut", { n: mine!.place! });
    if (options) {
      return options.call
        ? t("poker.yourCall", { n: chips(options.call), pot: chips(view.pot ?? 0) })
        : t("poker.yourTurn");
    }
    if (turn !== null && turn !== me) return t("poker.turnOf", { name: view.seats[turn].name });
    return "";
  });
  const soon = $derived((view.level_hands ?? 0) <= 1);
</script>

<div
  class="table-panel fixed inset-0 z-30 flex flex-col overflow-hidden p-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-amber-50 select-none md:pt-[max(1.25rem,env(safe-area-inset-top))]"
>
  <MascotFloor game="poker" gameId={view.id} over={view.finished} />
  <header class="flex items-center gap-2 text-xs sm:text-sm">
    <TableMenu home="/poker" guide={POKER_GUIDE} {rules} />
    <p class="blinds min-w-0 flex-1 text-center" data-testid="blinds">
      <span class="font-bold"
        >{t("poker.blinds", { small: chips(view.small), big: chips(view.big) })}</span
      >
      <span class="text-amber-100/70 {soon ? 'text-amber-300' : ''}">
        · {soon
          ? t("poker.blindsNext", {
              small: chips(view.next_blinds[0]),
              big: chips(view.next_blinds[1]),
            })
          : t("poker.blindsIn", { n: view.level_hands })}</span
      >
      <span class="hidden text-amber-100/50 sm:inline"
        >· {t("poker.handNumber", { n: view.hand_number ?? 0 })}</span
      >
    </p>
    <ScreenButton class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45" />
  </header>

  <!-- the table -->
  <section class="relative mx-auto min-h-0 w-full max-w-6xl flex-1">
    <div
      class="absolute inset-0"
      bind:clientWidth={room.width}
      bind:clientHeight={room.height}
      data-testid="mesa"
    >
      <div data-solid class="felt-inset oval" class:tall></div>

      {#each others as s, i (s.seat)}
        <div class="place seat z-10" style="left: {spots[i].x}%; top: {spots[i].y}%">
          <SeatPlace
            seat={s}
            button={view.button === s.seat}
            active={turn === s.seat}
            thinking={thinking && beatSeat === s.seat}
            {over}
            {dims}
          />
        </div>
        {#if s.bet}
          <div class="place bet" style="left: {spots[i].betX}%; top: {spots[i].betY}%">
            <Chips n={s.bet} />
          </div>
        {/if}
      {/each}
      {#if mine?.bet}
        <div class="place bet" style="left: {MY_BET.x}%; top: {MY_BET.y}%" data-testid="my-bet">
          <Chips n={mine.bet} />
        </div>
      {/if}

      <div class="place middle flex flex-col items-center">
        <p class="mb-1 flex h-5 items-center gap-1.5 text-sm" data-testid="pot">
          <span class="text-emerald-50/80">{t("poker.pot")}</span>
          <Chips n={view.pot ?? 0} />
        </p>
        <div class="flex gap-1 sm:gap-2" role="group" aria-label={t("poker.board")}>
          {#each { length: 5 } as _, i (i)}
            {@const card = board[i]}
            <div class="slot">
              {#if card}
                {#key cardKey(card)}
                  <PokerCard {...asCard(card)} dim={dims(card)} class="dealt w-full" />
                {/key}
              {/if}
            </div>
          {/each}
        </div>
        <div
          class="mt-1 flex min-h-10 flex-col items-center justify-start text-center text-xs sm:text-sm"
          aria-live="polite"
        >
          {#if result.length}
            {#each result as text (text)}
              <p class="font-bold text-amber-200" data-testid="outcome">{text}</p>
            {/each}
          {:else}
            <p class="font-semibold text-emerald-50/90" data-testid="line">{line}</p>
            {#if pots.length}
              <p class="text-emerald-50/70" data-testid="side-pots">
                {pots
                  .map((p, i) => t(i ? "poker.sidePot" : "poker.mainPot", { n: chips(p.amount) }))
                  .join(" · ")}
              </p>
            {/if}
          {/if}
        </div>
      </div>
    </div>
  </section>

  <!-- this seat: its cards, what they make and the betting panel -->
  {#if mine}
    <section
      class="mx-auto flex w-full max-w-5xl flex-col gap-2 pb-[max(0.25rem,env(safe-area-inset-bottom))] md:flex-row md:items-end md:gap-6 md:pb-3"
    >
      <div class="flex min-w-0 flex-1 items-end gap-3">
        <div
          class="flex shrink-0 gap-1 {mine.folded ? 'opacity-45 grayscale' : ''}"
          data-testid="my-cards"
        >
          {#each { length: 2 } as _, i (i)}
            {@const card = view.my_cards?.[i]}
            <div class="slot mine">
              {#if card}
                {#key `${view.hand_number}-${cardKey(card)}`}
                  <PokerCard {...asCard(card)} dim={dims(card)} class="dealt w-full" />
                {/key}
              {/if}
            </div>
          {/each}
        </div>
        <div class="min-w-0 flex-1 pb-1 text-sm">
          <p class="flex flex-wrap items-center gap-x-2">
            <span class="truncate font-semibold">{mine.name}</span>
            <Chips n={mine.chips} class="text-base text-amber-200" />
            {#if view.button === me}
              <span
                class="flex h-5 w-5 items-center justify-center rounded-full bg-amber-50 text-[0.65rem] font-black text-slate-900"
                title={t("poker.button")}
                aria-label={t("poker.button")}>D</span
              >
            {/if}
            {#if over && mine.won}
              <span class="rounded-full bg-amber-300 px-2 text-xs font-black text-amber-950"
                >+{chips(mine.won)}</span
              >
            {:else if mine.all_in}
              <span class="rounded-full bg-rose-200 px-2 text-xs font-bold text-rose-950"
                >{t("poker.allIn")}</span
              >
            {/if}
          </p>
          <p class="min-h-5 font-bold" data-testid="my-hand">
            {view.my_hand ? handName(view.my_hand) : mine.folded ? t("poker.did.irse") : ""}
          </p>
          <p
            class="min-h-5 {options ? 'font-bold text-amber-300' : 'text-amber-100/70'}"
            data-testid="prompt"
          >
            {prompt}
          </p>
          {#if view.assisted}
            <p class="min-h-8 text-xs font-semibold text-emerald-200" data-testid="hint">
              {hintText}
            </p>
          {/if}
        </div>
      </div>
      <div class="md:w-[26rem]" {...off(out)}>
        <BetPanel
          {spot}
          {raising}
          stack={mine.chips}
          big={view.big}
          {hint}
          keys={profile.keyHints && !phone.current}
          onMove={send}
        />
      </div>
    </section>
  {/if}

  {#if view.finished && !view.ended && !busy}
    <EndPanel {view} />
  {/if}
</div>

<style>
  /* The oval: as big as the room, a leather rim around the felt. */
  .oval {
    position: absolute;
    inset: 9% 5% 5%;
    border-radius: 9999px;
    outline: 0.6rem solid var(--table-rim);
    box-shadow:
      var(--table-felt-shade),
      0 0 0 0.7rem var(--table-rim-lit),
      0 1rem 2.5rem 0.5rem rgb(0 0 0 / 0.5);
  }
  .oval.tall {
    inset: 7% 7% 2%;
    border-radius: 45% / 32%;
    outline-width: 0.4rem;
    box-shadow:
      var(--table-felt-shade),
      0 0 0 0.45rem var(--table-rim-lit);
  }
  .place {
    position: absolute;
    translate: -50% -50%;
  }
  .middle {
    left: 50%;
    top: 51%;
  }
  /* On a big screen the players grow with the table. */
  @media (min-width: 1280px) and (min-height: 850px) {
    .seat {
      scale: 1.35;
    }
    .bet {
      scale: 1.25;
    }
  }
  .bet {
    border-radius: 9999px;
    background: rgb(0 0 0 / 0.4);
    padding: 0.1rem 0.5rem 0.1rem 0.3rem;
    font-size: 0.8rem;
    animation: bet-in calc(0.3s / var(--pace, 1)) ease-out;
  }
  .slot {
    width: min(14.5vw, 3.6rem);
    aspect-ratio: 2 / 3;
    border-radius: 0.4rem;
    border: 1px solid rgb(209 250 229 / 0.18);
    background: rgb(0 0 0 / 0.08);
  }
  .slot.mine {
    width: 4.25rem;
    border-color: color-mix(in srgb, var(--table-ink) 15%, transparent);
  }
  @media (min-width: 768px) and (min-height: 501px) {
    .slot {
      width: clamp(3.4rem, 9.5vh, 6.5rem);
    }
    .slot.mine {
      width: clamp(4.5rem, 12.5vh, 7.5rem);
    }
  }
  /* A phone on its side: everything smaller, and the board under the player at the top. */
  @media (orientation: landscape) and (max-height: 500px) {
    .blinds {
      text-align: left;
    }
    .slot:not(.mine) {
      width: 2.5rem;
    }
    .seat {
      scale: 0.8;
    }
    .middle {
      top: 67%;
    }
  }
  :global(.dealt) {
    animation: deal-in calc(0.35s / var(--pace, 1)) ease-out;
  }
  @keyframes deal-in {
    from {
      transform: translateY(-1.5rem) rotateY(70deg);
      opacity: 0;
    }
  }
  @keyframes bet-in {
    from {
      scale: 0.6;
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :global(.dealt),
    .bet {
      animation: none;
    }
  }
</style>
