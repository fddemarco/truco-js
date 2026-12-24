<script lang="ts">
  import { untrack } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import type { Insets } from "$lib/stage/stage";
  import StageCanvas from "$lib/stage/StageCanvas.svelte";
  import { hasWebGL } from "$lib/stage/webgl";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { cellAt, colOf, drawFleet, fits, moved, nudged, rowOf, turned } from "./board";
  import EndPanel from "./EndPanel.svelte";
  import FlatSeas from "./FlatSeas.svelte";
  import FleetRow from "./FleetRow.svelte";
  import { NAVAL_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { pace } from "./session.svelte";
  import { other, seaOf, type SeaAsks, type SeaShow, type SeaTable, type Side } from "./show";
  import { cellNames, eventText } from "./text";
  import type { NavalEvent, NavalView, Ship } from "./types";

  // Batalla naval's table, inside the table kit's shell: the two seas on the 3D bar table (or
  // flat, where there is no WebGL), both in sight in a wide window and one at a time in an
  // upright one. The ships start placed at random and are dragged from there; a shot is aimed
  // first and fired with the button (or a second tap), since it can't be undone.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    onPlace,
    onFire,
    flat: wantsFlat = !hasWebGL(),
  }: {
    view: NavalView;
    /** The events of the move on screen (the beat), else none. */
    events: NavalEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onPlace: (ships: readonly Ship[]) => Promise<void>;
    onFire: (cells: readonly number[]) => Promise<void>;
    flat?: boolean;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);

  // svelte-ignore state_referenced_locally
  let flat = $state(wantsFlat);
  let show = $state.raw<SeaShow | null>(null);
  let bar = $state<HTMLElement>();
  let dock = $state<HTMLElement>();

  const me = $derived(view.me ?? null);
  /** Whose sea is the near one; who only watches sits with the first player. */
  const near = $derived(me ?? 0);
  const running = $derived(!view.finished && !view.ended);
  let sending = $state(false); // a move is on its way: nothing else until it is answered

  // --- a volley in the air: what it did isn't told until it lands ----------------------------

  // svelte-ignore state_referenced_locally
  let seen = $state.raw(view); // the table as far as it has been told
  let firing = $state(false);
  let told: NavalEvent | null = null;
  const volley = $derived(busy && !thinking ? events.find((e) => e.kind === "tirar") : undefined);
  $effect(() => {
    const [now, e, stage] = [view, volley, show];
    untrack(() => {
      if (!e || !stage) {
        [seen, firing, told] = [now, false, null];
        return;
      }
      if (e === told) return;
      told = e;
      firing = true;
      stage.fire(e.seat === near ? 1 : 0, e.shots).then(() => {
        if (told !== e) return; // another one is already in the air
        [seen, firing] = [view, false];
      });
    });
  });

  const placing = $derived(running && me !== null && !seen.seats[me].ready);
  const turn = $derived(
    busy && beatSeat !== null && events.length ? beatSeat : (seen.to_act ?? null),
  );
  const myTurn = $derived(
    running && !busy && !sending && !view.placing && me !== null && view.to_act === me,
  );

  // --- placing the ships --------------------------------------------------------------------

  let ships = $state.raw<readonly Ship[]>([]);
  let picked = $state(0);
  $effect(() => {
    if (!placing) return;
    untrack(() => {
      if (!ships.length) ships = drawFleet(view.fleet_ships, view.touching);
    });
  });
  const canPlace = $derived(placing && !sending);
  function put(next: Ship[] | null, i = picked) {
    if (!canPlace) return;
    picked = i;
    // Refused: the same ships again, so the one that was dragged goes back.
    ships = next ?? [...ships];
  }
  const shuffle = () => put(drawFleet(view.fleet_ships, view.touching));
  const turnPicked = () => put(turned(ships, picked, ships[picked].cell, view.touching));

  // --- aiming -------------------------------------------------------------------------------

  let aimed = $state.raw<readonly number[]>([]);
  let cursor = $state<number | null>(null);
  let hinted = $state(false);
  /** The sea this player asked to see, over the one the moment shows. */
  let asked = $state<Side | null>(null);
  const moment = $derived(`${view.turn}.${view.to_act}.${busy}`);
  $effect(() => {
    void moment;
    untrack(() => {
      [aimed, hinted, asked] = [[], false, null];
    });
  });
  const count = $derived(view.volley);
  const known = $derived.by(() => {
    const { hits, water, clear } = view.seats[other(near as Side)];
    return new Set([...hits, ...water, ...clear]);
  });

  function aim(cell: number) {
    if (!myTurn) return;
    asked = null;
    if (known.has(cell)) return mutter("naval.known");
    muttered = null;
    if (aimed.includes(cell)) {
      if (count === 1) fire();
      else aimed = aimed.filter((c) => c !== cell);
    } else aimed = [...aimed, cell].slice(-count);
    hinted = false;
  }
  function hint() {
    if (!myTurn || !view.hint.length) return;
    [aimed, hinted, asked] = [view.hint, true, null];
  }

  async function send(move: Promise<void>) {
    sending = true;
    try {
      await move;
    } finally {
      sending = false;
    }
  }
  const canFire = $derived(myTurn && aimed.length === count);
  const fire = () => canFire && void send(onFire(aimed));
  const ready = () => canPlace && void send(onPlace(ships));

  // --- the seas -----------------------------------------------------------------------------

  const facing = $derived.by((): Side => {
    if (asked !== null) return asked;
    if (placing || view.placing) return 0;
    if (turn === null) return 1;
    return turn === near ? 1 : 0;
  });
  const drawn = $derived.by((): SeaTable => {
    const [own, rival] = [seaOf(seen, near), seaOf(seen, other(near as Side))];
    const last = seen.events.findLast((e) => e.kind === "tirar");
    return {
      seas: [placing ? { ...own, ships } : own, rival],
      placing: canPlace ? { picked } : null,
      aimed: running ? aimed : [],
      cursor: myTurn ? cursor : null,
      last: last
        ? { side: last.seat === near ? 1 : 0, cells: last.shots.map((s) => s.cell) }
        : null,
      facing,
    };
  });
  $effect(() => {
    if (show && !firing) show.set(drawn);
  });

  const asks: SeaAsks = {
    aim,
    fits: (i, to) =>
      fits(
        to,
        ships.filter((_, k) => k !== i),
        view.touching,
      ),
    move: (i, to) => put(moved(ships, i, to, view.touching, 2.5), i),
    turn: (i, pivot) => put(turned(ships, i, pivot, view.touching), i),
  };
  async function open(canvas: HTMLCanvasElement, insets: () => Insets) {
    const { openSeas } = await import("./scene");
    const first = view.turn === 0;
    return openSeas(canvas, { insets, mutter, asks, pace, first });
  }
  /** The dock is under the seas, or beside them in a low window. */
  const edges = () => {
    const aside = dock && dock.offsetWidth < innerWidth / 3 && innerWidth > innerHeight;
    return { top: bar, bottom: aside ? undefined : dock, right: aside ? dock : undefined };
  };

  // What a tapped thing of the bar says, over the game's own line for a moment.
  let muttered = $state<MessageKey | null>(null);
  let quiet: ReturnType<typeof setTimeout> | undefined;
  function mutter(text: MessageKey) {
    clearTimeout(quiet);
    muttered = text;
    quiet = setTimeout(() => (muttered = null), 2200);
  }

  // --- words --------------------------------------------------------------------------------

  const nameOf = (seat: number) => view.seats[seat]?.name ?? "";
  const news = $derived(
    busy && !thinking && !firing
      ? (events.map((e) => eventText(e, view)).findLast((x) => x !== null) ?? null)
      : null,
  );
  /** A hit that shoots again (N4.2): what it did stays on the line until the next aim. */
  const again = $derived.by(() => {
    const e = view.tiros === "repite" ? view.events.at(-1) : undefined;
    if (e?.kind !== "tirar" || e.seat !== me) return null;
    return t("naval.again", { news: eventText(e, view) ?? "" });
  });
  const line = $derived.by(() => {
    if (muttered) return t(muttered);
    if (firing && told)
      return t("naval.inTheAir", { cells: cellNames(told.shots.map((s) => s.cell)) });
    if (news) return news;
    if (placing) return t("naval.place");
    if (view.placing && running)
      return t("naval.waitPlacing", { name: nameOf(view.seats.findIndex((s) => !s.ready)) });
    if (myTurn) {
      if (hinted) return t("naval.hint", { cells: cellNames(aimed) });
      if (!aimed.length) return again ?? t("naval.aim");
      if (aimed.length < count) return t("naval.aimMore", { n: count - aimed.length });
      return t("naval.aimed", { cells: cellNames(aimed) });
    }
    if (turn !== null && running && turn !== me) return t("naval.turnOf", { name: nameOf(turn) });
    return "";
  });
  const names = $derived<[string, string]>([
    me === null ? t("naval.seaOf", { name: nameOf(near) }) : t("naval.ownSea"),
    t("naval.seaOf", { name: nameOf(other(near as Side)) }),
  ]);

  const ARROWS: Record<string, readonly [number, number]> = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  };
  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || !running) return;
    const on = e.target instanceof HTMLElement ? e.target : null;
    if (on?.closest("dialog, [role=dialog], input, textarea, select")) return;
    const way = ARROWS[e.key];
    const pressed = e.key === " " || e.key === "Enter";
    if (pressed && on?.closest("button, a")) return;
    if (canPlace) {
      if (way) put(nudged(ships, picked, way, view.touching));
      else if (/^\d$/.test(e.key)) {
        const i = (Number(e.key) + 9) % 10;
        if (i < ships.length) picked = i;
      } else if (e.key === "r" || e.key === " ") turnPicked();
      else if (e.key === "Enter") ready();
      else return;
    } else if (myTurn) {
      if (way) {
        const from = cursor ?? 44;
        cursor = cellAt(rowOf(from) + way[0], colOf(from) + way[1]) ?? from;
      } else if (e.key === "Enter" && canFire) fire();
      else if (pressed && cursor !== null) aim(cursor);
      else if (e.key === "Escape") aimed = [];
      else return;
    } else return;
    e.preventDefault();
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="table-panel stage fixed inset-0 z-30 text-amber-50 select-none">
  <MascotFloor game="naval" gameId={view.id} over={view.finished} ceiling={dock} />
  <div class="board" class:flat>
    {#if flat}
      <FlatSeas onready={(made) => (show = made)} {asks} {pace} {names} />
    {:else}
      <StageCanvas
        label={t("naval.table")}
        {open}
        {edges}
        onready={(made) => (show = made)}
        onfail={() => ((show = null), (flat = true))}
      />
      <div class="vignette" aria-hidden="true"></div>
    {/if}
  </div>

  <header class="bar" bind:this={bar}>
    <TableMenu home="/naval" guide={NAVAL_GUIDE} {rules} />
    <ScreenButton class="rounded-full bg-black/40 p-1.5 text-amber-50 hover:bg-black/60" />
    <div class="scores" data-testid="scores">
      {#each [near, other(near as Side)] as i (i)}
        {@const s = seen.seats[i]}
        {@const left = view.fleet_ships.length - s.sunk.length}
        <div
          class="score"
          class:on={running && turn === i && !view.placing}
          role="group"
          aria-label={t("naval.afloat", { name: s.name, n: left })}
        >
          <Avatar character={s.character} label={s.name} class="w-8 shrink-0" />
          <div class="min-w-0">
            <p class="truncate text-sm leading-tight font-bold" class:text-amber-300={i === me}>
              {s.name}
            </p>
            <FleetRow kinds={view.fleet_ships} sunk={s.sunk.map((x) => x.kind)} />
          </div>
        </div>
      {/each}
    </div>
  </header>

  <footer class="dock" bind:this={dock}>
    <p class="line" role="status" data-testid="line">{line}</p>
    {#if me !== null && running}
      <div class="tools" data-testid="actions">
        {#if placing}
          <button type="button" class="tool" disabled={!canPlace} onclick={shuffle}>
            <Icon name="shuffle" class="h-5 w-5" />{t("naval.random")}
          </button>
          <button type="button" class="tool" disabled={!canPlace} title="R" onclick={turnPicked}>
            <Icon name="restart" class="h-5 w-5" />{t("naval.turn")}
          </button>
          <button type="button" class="tool main" disabled={!canPlace} title="↵" onclick={ready}>
            {t("naval.ready")}
          </button>
        {:else}
          {#if view.assisted}
            <button
              type="button"
              class="tool small"
              aria-label={t("table.hint")}
              title={t("table.hint")}
              disabled={!myTurn}
              onclick={hint}>💡</button
            >
          {/if}
          <button
            type="button"
            class="tool look"
            disabled={firing || view.placing}
            onclick={() => (asked = other(facing))}
          >
            <Icon name="eye" class="h-5 w-5" />{t(facing ? "naval.seeOwn" : "naval.seeRival")}
          </button>
          <button type="button" class="tool main" disabled={!canFire} title="↵" onclick={fire}>
            {t("naval.fire")}
            {#if aimed.length}<small>{cellNames(aimed)}</small>{/if}
          </button>
        {/if}
      </div>
    {/if}
  </footer>
</div>

{#if view.finished && !view.ended && !busy && !firing}
  <EndPanel {view} {names} {near} />
{/if}

<style>
  .stage {
    overflow: clip;
    background: #080403;
  }
  .board,
  .vignette {
    position: absolute;
    inset: 0;
  }
  .board.flat {
    display: grid;
    place-items: center;
    padding: 4.5rem 0.5rem 8rem;
    background:
      linear-gradient(rgb(18 9 3 / 0.5), rgb(18 9 3 / 0.5)),
      url("/ui/wood-grain.webp") center / 34rem,
      #2a1d14;
  }
  .vignette {
    pointer-events: none;
    background: radial-gradient(
      ellipse 80% 80% at 50% 48%,
      transparent 60%,
      rgb(5 2 1 / 0.65) 100%
    );
  }
  .bar {
    position: absolute;
    top: max(0.5rem, env(safe-area-inset-top));
    right: max(0.5rem, env(safe-area-inset-right));
    left: max(0.5rem, env(safe-area-inset-left));
    z-index: 10;
    display: flex;
    align-items: flex-start;
    gap: 0.4rem;
    pointer-events: none;
  }
  .bar > :global(*) {
    pointer-events: auto;
  }
  .scores {
    display: grid;
    min-width: 0;
    flex: 1;
    max-width: 46rem;
    grid-template-columns: 1fr 1fr;
    gap: 0.4rem;
    margin-inline: auto;
  }
  .score {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    min-width: 0;
    padding: 0.25rem 0.5rem;
    border-radius: 0.9rem;
    background: rgb(16 8 4 / 0.8);
  }
  .score.on {
    box-shadow: 0 0 0 2px #fcd34d;
  }
  .dock {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 10;
    display: grid;
    justify-items: center;
    gap: 0.4rem;
    width: min(100%, 32rem);
    margin-inline: auto;
    padding: 0 0.5rem max(0.6rem, env(safe-area-inset-bottom));
    pointer-events: none;
  }
  .tools {
    display: flex;
    gap: 0.4rem;
    width: 100%;
    pointer-events: auto;
  }
  .line {
    min-height: 1.4rem;
    padding: 0.3rem 1rem;
    border-radius: 999px;
    background: rgb(16 8 4 / 0.8);
    text-align: center;
    font-size: 0.95rem;
    font-weight: 600;
  }
  .line:empty {
    visibility: hidden;
  }
  .tool {
    display: flex;
    min-height: 3.1rem;
    min-width: 0;
    flex: 1 1 0;
    flex-wrap: wrap;
    align-items: center;
    align-content: center;
    justify-content: center;
    gap: 0 0.4rem;
    border: 1px solid rgb(253 230 138 / 0.22);
    border-radius: 0.9rem;
    background: rgb(42 24 11 / 0.92);
    font-size: 1rem;
    font-weight: 800;
    line-height: 1.15;
  }
  .tool small {
    font-size: 0.75rem;
    font-weight: 700;
  }
  .tool.small {
    flex: none;
    width: 3.1rem;
  }
  .tool:hover:not(:disabled) {
    background: rgb(84 50 24 / 0.95);
  }
  .tool.main:not(:disabled) {
    border-color: #b57a12;
    background: #fbbf24;
    color: #2b1602;
  }
  .tool:focus-visible {
    outline: 2px solid #fde68a;
    outline-offset: 2px;
  }
  .tool:disabled {
    filter: grayscale(1);
    opacity: 0.5;
  }
  /* A wide window has both seas in sight, and room between the players for the ping. */
  @media (orientation: landscape) {
    .scores {
      gap: 5rem;
    }
    .tool.look {
      display: none;
    }
  }
  @media (orientation: landscape) and (min-height: 700px) {
    .line {
      font-size: 1.15rem;
    }
    .dock {
      padding-bottom: 1.2rem;
    }
  }
  /* A phone lying down: the seas need all the height, so the buttons stand beside them. */
  @media (orientation: landscape) and (max-height: 500px) {
    .dock {
      top: 3.6rem;
      right: max(0.4rem, env(safe-area-inset-right));
      left: auto;
      align-content: end;
      width: 7.5rem;
      margin: 0;
    }
    .tools {
      flex-direction: column;
    }
    .tool {
      flex: none;
      width: 100%;
    }
    .line {
      border-radius: 0.9rem;
      padding: 0.4rem 0.5rem;
      font-size: 0.85rem;
    }
    .board.flat {
      padding: 3.6rem 8.4rem 0.4rem 0.4rem;
    }
  }
</style>
