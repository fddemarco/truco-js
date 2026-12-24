<script lang="ts">
  import { untrack } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import EnglishCard from "$lib/components/EnglishCard.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { off } from "$lib/view";
  import CardFace from "./Card.svelte";
  import HandPanel from "./HandPanel.svelte";
  import { layHand, TALL } from "./layout";
  import { Plan } from "./plan.svelte";
  import { CANASTA_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import Side from "./Side.svelte";
  import { cardText, eventText, hintText, numberText, shortText, teamName } from "./text";
  import {
    cardKeys,
    sameCard,
    type CanastaEvent,
    type CanastaView,
    type Card,
    type Lay,
  } from "./types";

  // Canasta's table, inside the table kit's shell: the other players across the top; on the
  // felt the rivals' juegos, the mazo and the pozo, and ours; the buttons and this seat's hand
  // at the bottom. You pick cards in the hand and say what to do with them; until the side has
  // opened, juegos are set aside on the felt until they are worth enough.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    onDraw,
    onTake,
    onStop,
    onLay,
    onThrow,
    onCut,
    onAsk,
    onAnswer,
  }: {
    view: CanastaView;
    /** The events of the move on screen (the beat), else none. */
    events: CanastaEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onDraw: () => Promise<void> | void;
    onTake: (lays: Lay[]) => Promise<void> | void;
    onStop: () => Promise<void> | void;
    onLay: (lays: Lay[]) => Promise<void> | void;
    onThrow: (card: Card) => Promise<void> | void;
    onCut: () => Promise<void> | void;
    onAsk: () => Promise<void> | void;
    onAnswer: (yes: boolean) => Promise<void> | void;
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
  const pairs = $derived(view.format === "parejas");
  const teams = $derived(Array.from({ length: view.teams }, (_, i) => i));
  const teamOfMe = $derived(me !== null ? view.seats[me].team : null);
  /** Whose juegos are in our place: a spectator sees the last team there. */
  const near = $derived(teamOfMe ?? view.teams - 1);
  const rivals = $derived(teams.filter((x) => x !== near));
  const sideName = (team: number) => {
    if (teamOfMe === null || !pairs)
      return team === teamOfMe ? t("canasta.mine") : teamName(view, team);
    return t(team === teamOfMe ? "canasta.us" : "canasta.them");
  };

  let sending = $state(false); // a move is on its way: a second tap must not send another
  const myTurn = $derived(me !== null && view.to_act === me && !busy && !sending);
  const drawing = $derived(myTurn && view.phase === "robar");
  const playing = $derived(myTurn && view.phase === "jugar");
  const answering = $derived(myTurn && view.phase === "responder");
  const handOver = $derived(view.phase === "terminada" || view.finished);

  const plan = new Plan(() => view);
  $effect(() => {
    void view.my_cards;
    untrack(() => plan.prune());
  });
  const deal = $derived(`${view.me} ${view.hand_number}`);
  $effect(() => {
    void deal;
    untrack(() => plan.clear());
  });

  let choosing = $state(false); // how to take the pozo
  $effect(() => {
    if (!drawing) choosing = false;
  });

  async function send(move: () => Promise<void> | void) {
    choosing = false;
    sending = true;
    try {
      await move();
    } finally {
      sending = false;
    }
  }

  // --- taking cards ---

  const top = $derived((view.pozo_top ?? null) as Card | null);
  const takes = $derived.by((): Lay[][] => {
    const own = plan.takeAside;
    const server = view.takes as Lay[][];
    if (!own) return server;
    return [own, ...server.filter((x) => takeText(x) !== takeText(own))];
  });
  const canTake = $derived(drawing && takes.length > 0);
  const canDraw = $derived(drawing && view.mazo > 0);
  const oneToThrow = $derived(plan.picked.length === 1 ? plan.selected[0] : null);
  const canThrow = $derived(playing && oneToThrow !== null);

  function take(lays: Lay[]) {
    void send(() => onTake(lays));
  }
  function tapPozo() {
    if (canThrow) return throwCard();
    if (!canTake) return;
    // Nothing leaves the hand: there is nothing to choose.
    if (takes.length === 1 && takes[0].every((x) => !x.cards.length)) take(takes[0]);
    else choosing = !choosing;
  }

  // --- laying down, throwing, cutting ---

  const layable = $derived(plan.lays.length > 0 && plan.why === null);
  /** Whether the "Bajar" button sends the juegos, or sets the picked ones aside. */
  const sends = $derived(playing && plan.enough);
  const keepsTwo = $derived(plan.left >= 2);
  const canLay = $derived(
    layable && me !== null && !handOver && !sending
      ? sends
        ? keepsTwo
        : !plan.opened && plan.reading.lays !== null && !plan.enough
      : false,
  );
  const layLabel = $derived(
    plan.opened ? t("canasta.lay") : plan.enough ? t("canasta.open") : t("canasta.setAside"),
  );

  function lay() {
    if (!canLay) return;
    if (!sends) return plan.setAside();
    const lays = plan.lays;
    void send(() => onLay(lays));
  }
  function pickMeld(number: number) {
    const lays = plan.onto(number);
    if (!lays) return;
    if (!plan.opened) plan.setAside(lays);
    else if (playing) void send(() => onLay(lays));
  }
  const pickable = (number: number) =>
    plan.takes(number) && (!plan.opened || (playing && plan.hand.length - plan.picked.length >= 2));

  function throwCard() {
    const card = oneToThrow;
    if (canThrow && card) void send(() => onThrow(card));
  }

  const canStop = $derived(drawing && view.mazo === 0);
  const canCut = $derived(playing && !!view.way_out);
  const canAsk = $derived(playing && view.can_ask);

  // --- the hand ---

  let handWidth = $state(0);
  let innerHeight = $state(0);
  let innerWidth = $state(0);
  const phone = $derived(innerWidth < 640);
  const cardWidth = $derived(
    Math.round(Math.max(44, Math.min(92, innerHeight * 0.088, innerWidth * 0.16))),
  );
  const STRIP = 22; // what shows of a covered card, at least: its corner, and room for a finger
  const ROW = 0.82; // how far down the next row starts, in card widths
  const hand = $derived(plan.loose);
  const spread = $derived(
    layHand(
      hand.map((c) => c.card),
      handWidth,
      cardWidth,
      STRIP,
    ),
  );
  // With the longer hands a phone always leaves room for a second row, so that drawing moves
  // nothing.
  const handHeight = $derived(
    cardWidth * (TALL + (Math.max(spread.rows, phone && !pairs ? 2 : 1) - 1) * ROW),
  );
  const fromTop = (row: number) => handHeight - cardWidth * (TALL + (spread.rows - 1 - row) * ROW);
  /** The cards just taken, by their key. */
  const drawn = $derived.by(() => keysOf(view.drawn as Card[]));

  /** The hand's keys for some cards, the last copy of each. */
  function keysOf(cards: readonly Card[]): Set<string> {
    const found = new Set<string>();
    for (const card of cards) {
      const own = plan.hand.findLast((c) => sameCard(c.card, card) && !found.has(c.key));
      if (own) found.add(own.key);
    }
    return found;
  }

  // Assisted mode: the server's hint for this turn, on the mazo, the pozo, a button or cards.
  const hint = $derived(myTurn ? (view.hint ?? null) : null);
  const hinted = $derived(
    hint
      ? keysOf([
          ...(hint.lays.flatMap((x) => x.cards) as Card[]),
          ...(hint.card ? [hint.card as Card] : []),
        ])
      : new Set<string>(),
  );
  const isHint = (kind: string) => hint?.kind === kind;

  // --- words ---

  /** Why the cards picked can't go down as they are, if they were meant to. */
  const trouble = $derived.by((): string | null => {
    if (!playing) return null;
    if (plan.why && (plan.picked.length > 1 || (plan.why === "pickWild" && plan.opened)))
      return whyText(plan.why);
    if (layable && sends && !keepsTwo)
      return t(view.answer === false ? "canasta.saidNo" : "canasta.keepTwo");
    return null;
  });
  const prompt = $derived.by((): string => {
    if (view.to_act === null || view.to_act === undefined || handOver) return "";
    if (busy || sending) return "";
    if (me === null || view.to_act !== me)
      return t("canasta.turnOf", { name: view.seats[view.to_act].name });
    if (answering) return "";
    if (drawing) {
      if (view.mazo === 0) return t("canasta.lastTake");
      return t(canTake ? "canasta.drawOrTake" : "canasta.drawHint");
    }
    if (trouble) return trouble;
    if (!plan.opened && plan.points > 0)
      return t("canasta.opening", { n: plan.points, min: plan.minimum });
    return t("canasta.playHint");
  });
  function whyText(why: NonNullable<Plan["why"]>): string {
    if (why === "pickWild") return t("canasta.pickWild");
    if (why === "oneByOne" || why === "number") return t("canasta.oneByOne");
    return t(`canasta.problem.${why}`);
  }

  const line = $derived.by(() => {
    const shown = thinking ? [] : events.length ? events : view.events.slice(-3);
    const texts = shown.map((e) => eventText(e, view)).filter((x): x is string => x !== null);
    return texts.at(-1) ?? "";
  });
  /** What a player says out loud. */
  const said = (seat: number) => {
    if (thinking) return null;
    const e = events.find((x) => x.seat === seat && x.kind in SAID);
    return e ? SAID[e.kind](e) : null;
  };
  const SAID: Record<string, (e: CanastaEvent) => string> = {
    preguntar: () => t("canasta.ask"),
    responder: (e) => t(e.yes ? "canasta.yes" : "canasta.no"),
    cortar: () => t("canasta.said.cut"),
  };
  const freshOf = (team: number) =>
    thinking
      ? []
      : events
          .filter(
            (e) =>
              (e.kind === "bajar" || e.kind === "canasta") &&
              e.seat !== null &&
              e.seat !== undefined &&
              view.seats[e.seat].team === team,
          )
          .map((e) => e.number ?? 0);

  const asker = $derived(
    me !== null && pairs
      ? (view.seats.find((s) => s.team === teamOfMe && s.seat !== me) ?? null)
      : null,
  );
  const showHand = $derived(!view.ended && handOver && !busy && view.last_hand !== null);

  const takeText = (lays: Lay[]) => {
    const down = shortText(lays.flatMap((x) => x.cards));
    return down
      ? t("canasta.takeWith", { cards: down, top: numberText(top?.number ?? 0) })
      : t("canasta.takeJoin", { number: numberText(top?.number ?? 0) });
  };
</script>

<svelte:window bind:innerHeight bind:innerWidth />

{#snippet bubble(seat: number)}
  {@const words = said(seat)}
  {#if words}
    <span
      class="absolute -bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-black whitespace-nowrap text-amber-950 shadow"
      data-testid="said-{seat}">{words}</span
    >
  {/if}
{/snippet}

{#snippet bulb(on: boolean)}
  <span
    class="absolute -top-2 left-0 z-10 rounded-full bg-emerald-300 px-1 text-[0.65rem]"
    title={t("table.hint")}
    data-testid={on ? "hint-mark" : undefined}
    {...off(!on)}>💡</span
  >
{/snippet}

<div
  class="theme-table table-panel fixed inset-0 z-30 flex flex-col gap-1.5 overflow-hidden p-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-amber-50 md:pt-[max(1.5rem,env(safe-area-inset-top))] select-none sm:gap-2"
>
  <MascotFloor game="canasta" gameId={view.id} over={view.finished} />
  <!-- the score: each team (or player) against the target -->
  <header class="flex items-start gap-2 text-xs sm:text-sm">
    <TableMenu home="/canasta" guide={CANASTA_GUIDE} {rules} />
    <div
      class="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-1.5"
      data-testid="score"
    >
      {#each teams as team (team)}
        <div
          class="rounded-full px-2.5 py-1 {team === teamOfMe
            ? 'bg-amber-400/25 ring-1 ring-amber-300/60'
            : 'bg-black/30'}"
        >
          <span class="font-semibold">{pairs ? sideName(team) : teamName(view, team)}</span>
          <span class="ml-1 font-black tabular-nums">{view.score[team]}</span>
        </div>
      {/each}
      <span class="text-xs text-amber-100/60"
        >/ {view.target} · {t("canasta.handNumber", { n: view.hand_number })}</span
      >
    </div>
    <ScreenButton class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45" />
  </header>

  <!-- the other players -->
  <section class="flex justify-around gap-1 max-md:pl-16">
    {#each others as s (s.seat)}
      <div
        class="relative flex min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1 transition {view.to_act ===
        s.seat
          ? 'bg-amber-300/20 ring-2 ring-amber-300'
          : ''}"
        data-testid="seat-{s.seat}"
      >
        {@render bubble(s.seat)}
        <Avatar character={s.character} label={s.name} class="w-9 shrink-0 sm:w-12" />
        <div class="min-w-0 leading-tight">
          <div
            class="truncate text-xs font-semibold sm:text-sm {pairs && s.team === teamOfMe
              ? 'text-amber-300'
              : ''}"
          >
            {s.name}{#if thinking && beatSeat === s.seat}<span class="animate-pulse">&nbsp;…</span
              >{/if}
          </div>
          <div
            class="flex items-center gap-1 text-[0.7rem] text-amber-100/75"
            title={t("canasta.cardsLeft", { n: s.cards })}
          >
            <EnglishCard faceDown class="w-2.5" />
            <span class="font-bold tabular-nums" data-testid="cards-{s.seat}">{s.cards}</span>
            {#if pairs && s.team === teamOfMe}
              <span class="truncate text-amber-200 max-sm:sr-only">{t("canasta.partner")}</span>
            {/if}
          </div>
        </div>
      </div>
    {/each}
  </section>

  <!-- the felt: the rivals' juegos, the mazo and the pozo, ours -->
  <section data-solid class="felt felt-inset relative min-h-0 flex-1 rounded-3xl">
    <div class="board">
      <div class="flex min-h-0 min-w-0 gap-3 rivals" data-testid="rivals">
        {#each rivals as team (team)}
          {#if view.sides[team]}
            <Side
              side={view.sides[team]}
              name={sideName(team)}
              canastasToCut={view.canastas_to_cut}
              fresh={freshOf(team)}
            />
          {/if}
        {/each}
      </div>

      <div class="piles">
        <div class="flex flex-col items-center gap-1">
          <button
            type="button"
            class="pileCard relative rounded-lg transition {canDraw
              ? `ring-4 hover:-translate-y-1 ${isHint('robar') ? 'ring-emerald-300' : 'ring-amber-300'}`
              : ''}"
            disabled={!canDraw}
            aria-label={t("canasta.mazo")}
            data-testid="mazo"
            onclick={() => void send(onDraw)}
          >
            {@render bulb(isHint("robar"))}
            {#if view.mazo > 0}
              <EnglishCard faceDown class="w-full" />
            {:else}
              <span class="hole"></span>
            {/if}
          </button>
          <span class="text-xs text-emerald-50/80 tabular-nums"
            >{t("canasta.mazo")} · {view.mazo}</span
          >
        </div>
        <div class="flex flex-col items-center gap-1">
          <button
            type="button"
            class="pileCard relative rounded-lg transition {canTake
              ? `ring-4 hover:-translate-y-1 ${isHint('levantar') ? 'ring-emerald-300' : 'ring-amber-300'}`
              : canThrow
                ? 'ring-2 ring-amber-300/70'
                : ''}"
            class:frozen={view.frozen}
            disabled={!canTake && !canThrow}
            aria-expanded={choosing}
            aria-label={top
              ? t("canasta.pozoTop", { n: view.pozo, card: cardText(top) })
              : t("canasta.emptyPozo")}
            data-testid="pozo"
            onclick={tapPozo}
          >
            {@render bulb(isHint("levantar"))}
            {#if top}
              {#key `${view.pozo} ${top.number} ${top.suit}`}
                <CardFace card={top} class="pozo-in w-full" />
              {/key}
            {:else}
              <span class="hole"></span>
            {/if}
            <span class="ice" title={t("canasta.frozenHint")} {...off(!view.frozen)}
              >❄ {t("canasta.frozen")}</span
            >
          </button>
          <span class="text-xs text-emerald-50/80 tabular-nums"
            >{t("canasta.pozo")} · {view.pozo}</span
          >
        </div>
      </div>

      <div class="flex min-h-0 min-w-0" data-testid="ours">
        {#if view.sides[near]}
          <Side
            side={view.sides[near]}
            name={sideName(near)}
            canastasToCut={view.canastas_to_cut}
            aside={plan.aside}
            fresh={freshOf(near)}
            {pickable}
            onPick={pickMeld}
            onTakeBack={plan.takeBack}
          />
        {/if}
      </div>
    </div>

    {#if choosing && canTake}
      <div class="ask" role="dialog" aria-label={t("canasta.takeTitle", { n: view.pozo })}>
        <div class="panel table-glass" data-testid="takes">
          <h3 class="text-center font-black">{t("canasta.takeTitle", { n: view.pozo })}</h3>
          {#each takes as lays, i (i)}
            {@const down = lays.flatMap((x) => x.cards)}
            <button type="button" class="btn w-full justify-start gap-2" onclick={() => take(lays)}>
              <span class="flex shrink-0">
                {#each cardKeys(down) as key, j (key)}
                  <CardFace card={down[j]} class="w-7 {j ? '-ml-3.5' : ''}" />
                {/each}
              </span>
              <span class="text-left text-sm">{takeText(lays)}</span>
            </button>
          {/each}
          <button type="button" class="btn w-full justify-center" onclick={() => (choosing = false)}
            >{t("canasta.cancel")}</button
          >
        </div>
      </div>
    {/if}
    {#if answering}
      <div class="ask" role="dialog" aria-label={t("canasta.asks", { name: asker?.name ?? "" })}>
        <div class="panel table-glass" data-testid="answer">
          <h3 class="text-center font-black">{t("canasta.asks", { name: asker?.name ?? "" })}</h3>
          <p class="text-center text-sm text-amber-100/80">{t("canasta.binding")}</p>
          <div class="flex gap-2">
            {#each [true, false] as yes (yes)}
              <button
                type="button"
                class="btn relative min-h-11 flex-1 justify-center"
                onclick={() => void send(() => onAnswer(yes))}
                >{@render bulb(isHint("responder") && hint?.yes === yes)}{t(
                  yes ? "canasta.yes" : "canasta.no",
                )}</button
              >
            {/each}
          </div>
        </div>
      </div>
    {/if}
  </section>

  <!-- what is going on: always in the same place -->
  <div class="h-10 text-center text-sm leading-tight">
    <p class="truncate font-semibold" aria-live="polite">{line}</p>
    {#if hint && !trouble}
      <p class="truncate font-semibold text-emerald-200" data-testid="hint">💡 {hintText(hint)}</p>
    {:else}
      <p
        class="truncate {myTurn ? 'font-bold text-amber-300' : 'text-amber-100/70'}"
        data-testid="prompt"
      >
        {prompt}
      </p>
    {/if}
  </div>

  <!-- this seat: the buttons, each in its place, and the hand -->
  {#if me !== null}
    <section class="relative pb-[max(0.25rem,env(safe-area-inset-bottom))]">
      {@render bubble(me)}
      <div
        class="mx-auto grid max-w-xl gap-1.5 {pairs ? 'grid-cols-4' : 'grid-cols-3'}"
        data-testid="actions"
      >
        <button class="btn act" disabled={!canLay} onclick={lay}
          >{@render bulb(isHint("bajar"))}<span>{layLabel}</span>{#if !plan.opened}<span
              class="text-[0.7rem] font-semibold opacity-80 tabular-nums"
              data-testid="opening">{plan.points}/{plan.minimum}</span
            >{/if}</button
        >
        <button class="btn act" disabled={!canThrow} onclick={throwCard}
          >{@render bulb(isHint("tirar"))}{t("canasta.throw")}</button
        >
        {#if pairs}
          <button class="btn act" disabled={!canAsk} onclick={() => void send(onAsk)}
            >{@render bulb(isHint("preguntar"))}<span class="text-xs leading-tight"
              >{t("canasta.ask")}</span
            ></button
          >
        {/if}
        <button
          class="btn act"
          disabled={!canCut && !canStop}
          onclick={() => void send(canStop ? onStop : onCut)}
          >{@render bulb(isHint("cortar") || isHint("terminar"))}<span
            class={canStop ? "text-xs leading-tight" : ""}
            >{t(canStop ? "canasta.stop" : "canasta.cut")}</span
          ></button
        >
      </div>
      <div class="px-1 pt-4">
        <div
          class="relative mx-auto max-w-5xl"
          style="height: {handHeight}px; --card: {cardWidth}px"
          role="group"
          aria-label={t("canasta.myHand")}
          bind:clientWidth={handWidth}
          data-testid="my-hand"
        >
          {#each hand as { card, key }, i (key)}
            {@const place = spread.places[i]}
            {@const picked = plan.isPicked(key)}
            <button
              type="button"
              class="mine absolute rounded-lg"
              class:picked
              class:drawn={drawn.has(key)}
              style="width: {cardWidth}px; left: {place.x}px; top: {fromTop(place.row)}px"
              disabled={handOver}
              aria-pressed={picked}
              aria-label={cardText(card)}
              title={drawn.has(key) ? t("canasta.drawn") : undefined}
              onclick={() => plan.toggle(key)}
            >
              {@render bulb(hinted.has(key))}
              <CardFace {card} class="w-full" />
            </button>
          {/each}
        </div>
      </div>
    </section>
  {/if}

  {#if showHand}
    <HandPanel {view} />
  {/if}
</div>

<style>
  .felt {
    container-type: size;
  }
  .board {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: 0.4rem;
    padding: 0.5rem 0.75rem;
    --pile: clamp(2.6rem, 15cqh, 5rem);
  }
  .piles {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
  }
  .pileCard {
    width: var(--pile);
  }
  .hole {
    display: block;
    aspect-ratio: 2 / 3;
    width: 100%;
    border: 2px dashed rgb(209 250 229 / 0.3);
    border-radius: 0.5rem;
  }
  /* A wide felt: the rivals on the left, the piles in the middle, ours on the right. */
  @container (min-aspect-ratio: 3 / 2) {
    .board {
      grid-template-rows: none;
      grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      gap: 1.25rem;
      padding: 0.75rem 1.25rem;
      --pile: clamp(3rem, min(30cqh, 9cqw), 7rem);
    }
    .rivals {
      flex-direction: column;
    }
  }
  .ice {
    position: absolute;
    inset-inline: -0.35rem;
    top: 38%;
    border-radius: 0.3rem;
    background: #dbeafe;
    color: #1e3a5f;
    font-size: 0.6rem;
    font-weight: 800;
    line-height: 1.5;
    text-align: center;
    white-space: nowrap;
  }
  .ask {
    position: absolute;
    inset: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: inherit;
    background: rgb(0 0 0 / 0.35);
    padding: 0.5rem;
  }
  .panel {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: min(21rem, 100%);
    max-height: 100%;
    overflow-y: auto;
    border-radius: 1rem;
    padding: 0.75rem;
  }
  .act {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0;
    min-height: 2.75rem;
    padding: 0.15rem 0.35rem;
    line-height: 1.15;
  }
  .mine {
    transition:
      left calc(0.25s / var(--pace, 1)) ease-out,
      top calc(0.25s / var(--pace, 1)) ease-out,
      transform 0.12s ease-out;
  }
  .mine:not(:disabled):hover {
    transform: translateY(-0.2rem);
  }
  .mine.drawn {
    box-shadow: 0 0 0 2px #7dd3fc;
  }
  .mine.picked {
    transform: translateY(calc(var(--card) * -0.24));
    box-shadow: 0 0 0 3px #fcd34d;
  }
  :global(.pozo-in) {
    animation: pozo-in calc(0.3s / var(--pace, 1)) ease-out;
  }
  @keyframes pozo-in {
    from {
      transform: translateY(-1rem) rotate(-6deg);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :global(.pozo-in) {
      animation: none;
    }
    .mine {
      transition: none;
    }
  }
</style>
