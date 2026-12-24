<script lang="ts">
  import { untrack } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { off } from "$lib/view";
  import BurakoTile from "./BurakoTile.svelte";
  import { BURAKO_GUIDE } from "./guide";
  import HandPanel from "./HandPanel.svelte";
  import { fit, rack, TALL } from "./layout";
  import { Plan } from "./plan.svelte";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import Side from "./Side.svelte";
  import { eventText, hintText, teamName, tileText } from "./text";
  import {
    sameTile,
    tileKeys,
    type BurakoEvent,
    type BurakoView,
    type Lay,
    type Tile,
  } from "./types";

  // Burako's table, inside the table kit's shell: the other players across the top; on the felt
  // the rivals' juegos, the mazo and the pozo (all of it in sight), and ours; the buttons and
  // this seat's rack at the bottom. You pick tiles in the rack and say what to do with them.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    onDraw,
    onTake,
    onSwap,
    onLay,
    onThrow,
  }: {
    view: BurakoView;
    /** The events of the move on screen (the beat), else none. */
    events: BurakoEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onDraw: () => Promise<void> | void;
    onTake: () => Promise<void> | void;
    onSwap: () => Promise<void> | void;
    onLay: (lays: Lay[]) => Promise<void> | void;
    onThrow: (tile: Tile) => Promise<void> | void;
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
  const teams = [0, 1];
  const teamOfMe = $derived(me !== null ? view.seats[me].team : null);
  /** Whose juegos are in our place: a spectator sees the last team there. */
  const near = $derived(teamOfMe ?? 1);
  const sideName = (team: number) => {
    if (teamOfMe === null || !pairs)
      return team === teamOfMe ? t("burako.mine") : teamName(view, team);
    return t(team === teamOfMe ? "burako.us" : "burako.them");
  };

  let sending = $state(false); // a move is on its way: a second tap must not send another
  const myTurn = $derived(me !== null && view.to_act === me && !busy && !sending);
  const drawing = $derived(myTurn && view.phase === "robar");
  const playing = $derived(myTurn && view.phase === "jugar");
  const handOver = $derived(view.phase === "terminada" || view.finished);

  const plan = new Plan(() => view);
  $effect(() => {
    void view.my_tiles;
    untrack(() => plan.prune());
  });
  const deal = $derived(`${view.me} ${view.hand_number}`);
  $effect(() => {
    void deal;
    untrack(() => plan.clear());
  });

  async function send(move: () => Promise<void> | void) {
    sending = true;
    try {
      await move();
    } finally {
      sending = false;
    }
  }

  // --- the moves ---

  const pozo = $derived(view.pozo as Tile[]);
  const canDraw = $derived(drawing && view.mazo > 0);
  const canTake = $derived(drawing && pozo.length > 0);
  const oneToThrow = $derived(plan.picked.length === 1 ? (plan.selected[0] ?? null) : null);
  const isBarred = $derived(
    oneToThrow !== null && !!view.barred && sameTile(oneToThrow, view.barred as Tile),
  );
  const leftToThrow = $derived(
    plan.hand.length > 1 || !plan.side?.muerto || plan.side.canastas > 0,
  );
  const canThrow = $derived(playing && oneToThrow !== null && !isBarred && leftToThrow);
  const canSwap = $derived(playing && view.can_swap);
  const enough = $derived(plan.target !== null && plan.leavesEnough(plan.target.meld));
  const canLay = $derived(playing && enough);

  function lay(meld: number | null) {
    const tiles = plan.selected;
    void send(() => onLay([{ tiles, meld }]));
  }
  const pickable = (i: number) => playing && plan.reading.onto.includes(i) && plan.leavesEnough(i);
  function throwTile() {
    const tile = oneToThrow;
    if (canThrow && tile) void send(() => onThrow(tile));
  }
  function tapPozo() {
    if (canThrow) throwTile();
    else if (canTake) void send(onTake);
  }

  // --- the rack ---

  let rackWidth = $state(0);
  let pozoWidth = $state(0);
  let pozoHeight = $state(0);
  let innerHeight = $state(0);
  let innerWidth = $state(0);
  const phone = $derived(innerWidth < 640);
  const short = $derived(innerHeight < 700); // a small phone: the felt needs the room more
  const spread = $derived(
    rack(
      plan.hand.length,
      rackWidth,
      phone ? (short ? 36 : 42) : Math.max(40, Math.min(66, innerHeight * 0.075)),
      phone ? (short ? 27 : 31) : 40,
      phone ? 2 : 1,
    ),
  );
  const rows = $derived(
    Array.from({ length: spread.rows }, (_, i) =>
      plan.hand.slice(i * spread.perRow, (i + 1) * spread.perRow),
    ),
  );
  const pozoTile = $derived(
    fit(
      pozo.map(() => 1),
      pozoWidth - 8,
      pozoHeight - 8,
      phone ? 34 : 52,
      0.08,
    ),
  );
  /** The tiles just taken, by their key. */
  const drawn = $derived(keysOf(view.drawn as Tile[]));

  /** The hand's keys for some tiles, the last copy of each. */
  function keysOf(tiles: readonly Tile[]): Set<string> {
    const found = new Set<string>();
    for (const tile of tiles) {
      const own = plan.hand.findLast((c) => sameTile(c.tile, tile) && !found.has(c.key));
      if (own) found.add(own.key);
    }
    return found;
  }

  // Assisted mode: the server's hint for this turn, on the mazo, the pozo, a button or tiles.
  const hint = $derived(myTurn ? (view.hint ?? null) : null);
  const hinted = $derived(
    hint
      ? keysOf([
          // one juego at a time: that is how they go down, and the next hint has the next one
          ...((hint.lays[0]?.tiles ?? []) as Tile[]),
          ...(hint.tile ? [hint.tile as Tile] : []),
        ])
      : new Set<string>(),
  );
  const isHint = (kind: string) => hint?.kind === kind;

  // --- words ---

  /** Why the tiles picked can't be used as they are, if they were meant to. */
  const trouble = $derived.by((): string | null => {
    if (!playing || !plan.picked.length) return null;
    if (isBarred) return t("burako.barred");
    if (oneToThrow && !leftToThrow) return t("burako.keepTwo");
    if (plan.target && !enough && !oneToThrow) return t("burako.keepTwo");
    if (!plan.target && plan.reading.onto.length > 1) return t("burako.pickMeld");
    if (oneToThrow || !plan.reading.why) return null;
    return t(`burako.why.${plan.reading.why}`);
  });
  const prompt = $derived.by((): string => {
    if (view.to_act === null || view.to_act === undefined || handOver || busy || sending) return "";
    if (me === null || view.to_act !== me)
      return t("burako.turnOf", { name: view.seats[view.to_act].name });
    if (drawing) return t(canTake ? "burako.drawOrTake" : "burako.drawHint");
    return trouble ?? t(view.can_swap ? "burako.swapHint" : "burako.playHint");
  });

  const line = $derived.by(() => {
    const shown = thinking ? [] : events.length ? events : view.events.slice(-3);
    const texts = shown.map((e) => eventText(e, view)).filter((x): x is string => x !== null);
    return texts.at(-1) ?? "";
  });
  /** What a player says out loud. */
  const said = (seat: number) => {
    if (thinking) return null;
    const kinds = events.filter((e) => e.seat === seat).map((e) => e.kind);
    if (kinds.includes("cerrar")) return t("burako.said.close");
    if (kinds.includes("muerto")) return t("burako.said.muerto");
    return kinds.includes("canasta") ? t("burako.said.canasta") : null;
  };
  const freshOf = (team: number) =>
    thinking
      ? []
      : events
          .filter(
            (e) =>
              e.kind === "bajar" &&
              e.seat !== null &&
              e.seat !== undefined &&
              view.seats[e.seat].team === team,
          )
          .map((e) => e.meld ?? -1);
  const showHand = $derived(!view.ended && handOver && !busy && view.last_hand !== null);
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
  class="theme-table table-panel fixed inset-0 z-30 flex flex-col gap-1.5 overflow-hidden p-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-amber-50 select-none sm:gap-2 md:pt-[max(1.5rem,env(safe-area-inset-top))]"
>
  <MascotFloor game="burako" gameId={view.id} over={view.finished} />
  <!-- the score: each team (or player) against the target -->
  <header class="flex items-start gap-2 text-xs sm:text-sm">
    <TableMenu home="/burako" guide={BURAKO_GUIDE} {rules} />
    <div class="flex min-w-0 flex-1 items-center justify-center gap-1.5" data-testid="score">
      {#each teams as team (team)}
        <div
          class="flex min-w-0 rounded-full px-2.5 py-1 {team === teamOfMe
            ? 'bg-amber-400/25 ring-1 ring-amber-300/60'
            : 'bg-black/30'}"
        >
          <span class="truncate font-semibold">{pairs ? sideName(team) : teamName(view, team)}</span
          >
          <span class="ml-1 font-black tabular-nums">{view.score[team]}</span>
        </div>
      {/each}
      <span class="text-xs whitespace-nowrap text-amber-100/60"
        >/ {view.target}<span class="max-sm:sr-only"
          >{" "}· {t("burako.handNumber", { n: view.hand_number })}</span
        ></span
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
            title={t("burako.tilesLeft", { n: s.tiles })}
          >
            <BurakoTile class="w-2.5" />
            <span class="font-bold tabular-nums" data-testid="tiles-{s.seat}">{s.tiles}</span>
            {#if pairs && s.team === teamOfMe}
              <span class="truncate text-amber-200 max-sm:sr-only">{t("burako.partner")}</span>
            {/if}
          </div>
        </div>
      </div>
    {/each}
  </section>

  <!-- the felt: the rivals' juegos, the mazo and the pozo, ours -->
  <section data-solid class="felt felt-inset relative min-h-0 flex-1 rounded-3xl">
    <div class="board">
      <div class="flex min-h-0 min-w-0" data-testid="rivals">
        {#if view.sides[1 - near]}
          <Side
            side={view.sides[1 - near]}
            name={sideName(1 - near)}
            most={phone ? 34 : 46}
            fresh={freshOf(1 - near)}
          />
        {/if}
      </div>

      <div class="piles">
        <button
          type="button"
          class="mazo relative rounded-lg transition {canDraw
            ? `ring-4 hover:-translate-y-1 ${isHint('robar') ? 'ring-emerald-300' : 'ring-amber-300'}`
            : ''}"
          disabled={!canDraw}
          aria-label={t("burako.mazoLabel", { n: view.mazo })}
          data-testid="mazo"
          onclick={() => void send(onDraw)}
        >
          {@render bulb(isHint("robar"))}
          <BurakoTile class="w-full {view.mazo ? '' : 'opacity-25'}" />
          <span class="count">{view.mazo}</span>
          <span class="name">{t("burako.mazo")}</span>
        </button>
        <button
          type="button"
          class="pozo relative rounded-xl transition {canTake
            ? `ring-4 ${isHint('levantar') ? 'ring-emerald-300' : 'ring-amber-300'}`
            : canThrow
              ? 'ring-2 ring-amber-300/70'
              : ''}"
          disabled={!canTake && !canThrow}
          aria-label={pozo.length
            ? t("burako.pozoLabel", { n: pozo.length, tile: tileText(pozo[pozo.length - 1]) })
            : t("burako.emptyPozo")}
          data-testid="pozo"
          onclick={tapPozo}
        >
          {@render bulb(isHint("levantar"))}
          <span
            class="absolute inset-0 overflow-hidden"
            bind:clientWidth={pozoWidth}
            bind:clientHeight={pozoHeight}
          >
            <span class="flex flex-wrap content-start p-1" style="gap: {pozoTile * 0.08}px">
              {#each pozo as tile, i (i)}
                <BurakoTile
                  {tile}
                  class="shrink-0 {i === pozo.length - 1 ? 'pozo-in' : ''}"
                  style="width: {pozoTile}px"
                />
              {/each}
            </span>
          </span>
          <span class="name">{t("burako.pozo")}{pozo.length ? ` · ${pozo.length}` : ""}</span>
        </button>
      </div>

      <div class="flex min-h-0 min-w-0" data-testid="ours">
        {#if view.sides[near]}
          <Side
            side={view.sides[near]}
            name={sideName(near)}
            most={phone ? 34 : 46}
            fresh={freshOf(near)}
            {pickable}
            onPick={lay}
          />
        {/if}
      </div>
    </div>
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

  <!-- this seat: the buttons, each in its place, and the rack -->
  {#if me !== null}
    <section class="relative pb-[max(0.25rem,env(safe-area-inset-bottom))]">
      {@render bubble(me)}
      <div class="mx-auto grid max-w-xl grid-cols-4 gap-1.5" data-testid="actions">
        <button
          class="btn act"
          disabled={!canLay}
          onclick={() => plan.target && lay(plan.target.meld)}
          >{@render bulb(isHint("bajar"))}{t("burako.lay")}</button
        >
        <button class="btn act" disabled={!canThrow} onclick={throwTile}
          >{@render bulb(isHint("tirar"))}{t("burako.throw")}</button
        >
        <button
          class="btn act text-xs"
          disabled={!canSwap}
          title={t("burako.swapHint")}
          onclick={() => void send(onSwap)}
          >{@render bulb(isHint("cambiar"))}{t("burako.swap")}</button
        >
        <button
          class="btn act text-xs"
          onclick={() => (plan.by = plan.by === "color" ? "number" : "color")}
          >{t(plan.by === "color" ? "burako.byNumber" : "burako.byColor")}</button
        >
      </div>
      <div data-solid class="rack mx-auto mt-3 max-w-5xl">
        <div
          role="group"
          aria-label={t("burako.myHand")}
          bind:clientWidth={rackWidth}
          data-testid="my-hand"
        >
          {#each rows as row, r (r)}
            <div class="row" style="height: {spread.tile * TALL + 6}px">
              {#each row as { tile, key } (key)}
                {@const picked = plan.isPicked(key)}
                <button
                  type="button"
                  class="mine relative shrink-0"
                  class:picked
                  class:drawn={drawn.has(key)}
                  style="width: {spread.tile}px"
                  disabled={handOver}
                  aria-pressed={picked}
                  aria-label={tileText(tile)}
                  title={drawn.has(key) ? t("burako.drawn") : undefined}
                  onclick={() => plan.toggle(key)}
                >
                  {@render bulb(hinted.has(key))}
                  <BurakoTile {tile} class="w-full" />
                </button>
              {/each}
            </div>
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
  }
  .piles {
    display: flex;
    align-items: stretch;
    gap: 0.75rem;
    height: clamp(3.75rem, 19cqh, 7rem);
    padding-bottom: 0.5rem;
  }
  .mazo {
    align-self: center;
    width: clamp(2.3rem, 10cqh, 4rem);
    flex-shrink: 0;
  }
  .count {
    position: absolute;
    inset-inline: 0;
    top: 32%;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
    text-shadow: 0 1px 2px rgb(0 0 0 / 0.7);
  }
  .pozo {
    flex: 1;
    min-width: 0;
    background: rgb(0 0 0 / 0.18);
  }
  .name {
    position: absolute;
    bottom: -0.55rem;
    left: 50%;
    transform: translateX(-50%);
    border-radius: 9999px;
    padding: 0 0.45rem;
    background: rgb(20 12 6 / 0.85);
    font-size: 0.7rem;
    font-weight: 700;
    line-height: 1.5;
    white-space: nowrap;
  }
  /* A wide felt: the rivals on the left, the piles in the middle, ours on the right. */
  @container (min-width: 34rem) and (min-aspect-ratio: 3 / 2) {
    .board {
      grid-template-rows: minmax(0, 1fr);
      grid-template-columns: minmax(0, 1fr) minmax(12rem, 20cqw) minmax(0, 1fr);
      gap: 1.25rem;
      padding: 0.75rem 1.25rem;
    }
    .piles {
      flex-direction: column;
      height: auto;
      min-height: 0;
      gap: 1.1rem;
    }
    .mazo {
      width: clamp(2.6rem, 17cqh, 4.5rem);
    }
  }
  .act {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 2.75rem;
    padding: 0.15rem 0.35rem;
    line-height: 1.15;
  }
  /* the wooden rack: a step per row */
  .rack {
    border-radius: 0.75rem;
    padding: 0.4rem 0.4rem 0.35rem;
    background: linear-gradient(#8a5a30, #5b3617);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.18);
  }
  .row {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 2px;
    border-bottom: 3px solid rgb(48 26 8 / 0.75);
  }
  .mine {
    border-radius: 15%/11%;
    transition: transform 0.12s ease-out;
  }
  .mine:not(:disabled):hover {
    transform: translateY(-0.15rem);
  }
  .mine.drawn {
    box-shadow: 0 0 0 2px #7dd3fc;
  }
  .mine.picked {
    z-index: 1;
    transform: translateY(-22%);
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
