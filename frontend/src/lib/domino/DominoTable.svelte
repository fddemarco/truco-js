<script lang="ts">
  import Avatar from "$lib/components/Avatar.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { off } from "$lib/view";
  import DominoTile from "./DominoTile.svelte";
  import HandPanel from "./HandPanel.svelte";
  import Line from "./Line.svelte";
  import { DOMINO_GUIDE } from "./guide";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { eventText, numbersText, teamName, tileText } from "./text";
  import {
    sameTile,
    tileKey,
    type DominoEvent,
    type DominoMove,
    type DominoView,
    type Side,
    type Tile,
  } from "./types";

  // Dominó's table, inside the table kit's shell: the other players across the top, the line on
  // the felt, this seat's tiles at the bottom with the pozo beside the prompt. A tile that goes
  // at one end only is played with one tap; one that goes at both asks which, on the felt.
  let {
    view,
    events,
    busy,
    thinking,
    beatSeat,
    onPlay,
    onDraw,
  }: {
    view: DominoView;
    /** The events of the move on screen (the beat), else none. */
    events: DominoEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onPlay: (tile: Tile, side: Side) => Promise<void> | void;
    onDraw: () => Promise<void> | void;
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
  const teamOfMe = $derived(me !== null ? view.seats[me].team : null);
  const teams = $derived(Array.from({ length: view.teams }, (_, i) => i));

  let sending = $state(false); // a move is on its way: a second tap must not send another
  const myTurn = $derived(me !== null && view.to_act === me && !busy && !sending);
  const mustDraw = $derived(myTurn && view.moves.some((m) => m.kind === "robar"));

  const ends = $derived(
    view.line.length ? [view.line[0].a, view.line[view.line.length - 1].b] : [],
  );
  /** Where a tile can go. The same number at both ends is one place, not a choice. */
  const placesOf = (tile: Tile): Side[] => {
    const sides = view.moves.flatMap((m) =>
      m.tile && m.side && sameTile(m.tile, tile) ? [m.side] : [],
    );
    return ends[0] === ends[1] ? sides.slice(-1) : sides;
  };

  let selected = $state<Tile | null>(null);
  $effect(() => {
    if (!myTurn) selected = null;
  });

  async function send(move: () => Promise<void> | void) {
    selected = null;
    sending = true;
    try {
      await move();
    } finally {
      sending = false;
    }
  }

  function pick(tile: Tile) {
    const places = placesOf(tile);
    if (!myTurn || !places.length) return;
    if (places.length === 1) void send(() => onPlay(tile, places[0]));
    else selected = selected && sameTile(selected, tile) ? null : tile;
  }

  function place(side: Side) {
    const tile = selected;
    if (tile) void send(() => onPlay(tile, side));
  }

  // Assisted mode: the server's hint for this turn, on its tile, its end or the pozo.
  const hint = $derived(myTurn ? (view.hint ?? null) : null);
  const hintText = (m: DominoMove) => {
    if (!m.tile) return t("domino.hint.draw");
    const tile = tileText(m.tile);
    if (placesOf(m.tile).length < 2) return t("domino.hint.play", { tile });
    return t(m.side === "izquierda" ? "domino.hint.left" : "domino.hint.right", { tile });
  };

  const prompt = $derived.by(() => {
    if (view.to_act === null || view.to_act === undefined) return "";
    if (busy || sending) return "";
    if (me === null || view.to_act !== me)
      return t("domino.turnOf", { name: view.seats[view.to_act].name });
    if (mustDraw) return t("domino.mustDraw", { numbers: numbersText(ends) });
    if (selected) return t("domino.pickEnd", { tile: tileText(selected) });
    if (view.line.length) return t("domino.yourTurn");
    return view.salida ? t("domino.opens", { tile: tileText(view.salida) }) : t("domino.opensAny");
  });

  const line = $derived.by(() => {
    const shown = thinking ? [] : events.length ? events : view.events.slice(-3);
    const texts = shown.map((e) => eventText(e, view)).filter((x): x is string => x !== null);
    return texts.at(-1) ?? "";
  });

  const fresh = $derived(thinking ? null : (events.find((e) => e.kind === "jugar")?.tile ?? null));
  /** What a player says out loud. */
  const said = (seat: number) => {
    if (thinking) return null;
    if (events.some((e) => e.kind === "domino" && e.seat === seat)) return t("domino.domino");
    if (events.some((e) => e.kind === "pasar" && e.seat === seat)) return t("domino.pass");
    return null;
  };

  const handOver = $derived(view.to_act === null || view.to_act === undefined);
  const showHand = $derived(!view.ended && handOver && !busy && view.last_hand !== null);

  // Drawing can fill the hand: smaller tiles keep it in two rows on a phone.
  const tileWidth = $derived(
    view.my_tiles.length <= 7
      ? "w-10 sm:w-12"
      : view.my_tiles.length <= 14
        ? "w-8 sm:w-11"
        : "w-7 sm:w-9",
  );
</script>

{#snippet bubble(seat: number)}
  {@const words = said(seat)}
  {#if words}
    <span
      class="absolute -top-1 left-1/2 z-10 -translate-x-1/2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-black whitespace-nowrap text-amber-950 shadow"
      data-testid="said-{seat}">{words}</span
    >
  {/if}
{/snippet}

<div
  class="table-panel fixed inset-0 z-30 flex flex-col gap-2 overflow-hidden p-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-amber-50 md:pt-[max(1.5rem,env(safe-area-inset-top))] select-none"
>
  <MascotFloor game="domino" gameId={view.id} over={view.finished} />
  <!-- the score: each team (or player) against the target -->
  <header class="flex items-start gap-2 text-sm">
    <TableMenu home="/domino" guide={DOMINO_GUIDE} {rules} />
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
        </div>
      {/each}
      <span class="text-xs text-amber-100/60"
        >{t("domino.handNumber", { n: view.hand_number })}</span
      >
    </div>
    <ScreenButton class="rounded-full bg-black/30 p-1.5 text-amber-50 hover:bg-black/45" />
  </header>

  <!-- the other players -->
  <section class="flex justify-around gap-1">
    {#each others as s (s.seat)}
      <div
        class="relative flex min-w-0 flex-col items-center rounded-xl px-2 py-1 transition {view.to_act ===
        s.seat
          ? 'bg-amber-300/20 ring-2 ring-amber-300'
          : ''}"
        data-testid="seat-{s.seat}"
      >
        {@render bubble(s.seat)}
        <Avatar character={s.character} label={s.name} class="w-12 sm:w-16" />
        <span class="max-w-24 truncate text-xs font-semibold"
          >{s.name}{#if thinking && beatSeat === s.seat}<span class="animate-pulse">&nbsp;…</span
            >{/if}</span
        >
        {#if pairs && s.team === teamOfMe}
          <span class="text-[0.65rem] text-amber-200">{t("domino.partner")}</span>
        {/if}
        <div
          class="mt-0.5 flex h-6 items-center gap-1"
          title={t("domino.tilesLeft", { n: s.tiles })}
        >
          <!-- a long hand is a few backs and the number -->
          <div class="flex gap-px" aria-hidden="true">
            {#each { length: Math.min(s.tiles, 7) } as _, i (i)}
              <DominoTile back class="w-2 sm:w-2.5" />
            {/each}
          </div>
          <span class="text-xs font-bold tabular-nums">{s.tiles}</span>
        </div>
        {#if view.assisted}
          <span
            class="h-4 text-[0.65rem] whitespace-nowrap text-emerald-200"
            data-testid="lacks-{s.seat}"
            >{s.lacks.length ? t("domino.lacks", { numbers: s.lacks.join(", ") }) : ""}</span
          >
        {/if}
      </div>
    {/each}
  </section>

  <!-- the line -->
  <section data-solid class="felt-inset relative min-h-0 flex-1 rounded-[2rem] p-3 sm:p-5">
    <Line
      line={view.line}
      first={view.first}
      ghost={selected}
      sides={selected ? placesOf(selected) : []}
      hinted={selected && hint?.tile && sameTile(hint.tile, selected) ? hint.side : null}
      {fresh}
      onPlace={place}
    />
  </section>

  <!-- what is going on, and the pozo: always in the same place -->
  <section class="flex items-center gap-2">
    <div class="min-h-12 min-w-0 flex-1 text-center text-sm">
      <p class="font-semibold" aria-live="polite">{line}</p>
      <p class={myTurn ? "font-bold text-amber-300" : "text-amber-100/70"} data-testid="prompt">
        {prompt}
      </p>
      {#if hint}
        <p class="text-xs font-semibold text-emerald-200" data-testid="hint">
          💡 {hintText(hint)}
        </p>
      {/if}
    </div>
    {#if !pairs}
      <button
        type="button"
        class="flex min-h-12 shrink-0 items-center gap-2 rounded-xl px-3 py-1 font-bold transition {mustDraw
          ? 'bg-amber-400 text-amber-950 ring-4 ring-amber-200/60 hover:bg-amber-300'
          : 'bg-black/30 text-amber-50/70'}"
        disabled={!mustDraw}
        aria-label={t("domino.draw")}
        title={t("domino.pozoLeft", { n: view.pozo, drawable: view.drawable })}
        data-testid="pozo"
        onclick={() => void send(onDraw)}
      >
        <DominoTile back class="w-4" />
        <span class="text-left text-xs leading-tight"
          >{t("domino.pozo")}<br /><span class="text-base tabular-nums">{view.pozo}</span></span
        >
      </button>
    {/if}
  </section>

  <!-- this seat's tiles -->
  {#if me !== null}
    <section
      class="relative flex flex-col items-center gap-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      {@render bubble(me)}
      <div
        class="flex min-h-[5.25rem] flex-wrap content-center justify-center gap-1.5 sm:min-h-[6.5rem]"
        data-testid="my-hand"
      >
        {#each view.my_tiles as tile (tileKey(tile))}
          {@const playable = myTurn && placesOf(tile).length > 0}
          {@const chosen = selected !== null && sameTile(selected, tile)}
          {@const hinted = hint?.tile ? sameTile(hint.tile, tile) : false}
          <button
            type="button"
            class="relative rounded-lg transition {chosen
              ? '-translate-y-2 ring-4 ring-amber-300'
              : playable
                ? 'ring-2 ring-amber-300/80 hover:-translate-y-1'
                : myTurn
                  ? 'opacity-50'
                  : 'opacity-90'}"
            disabled={!playable}
            aria-pressed={chosen}
            onclick={() => pick(tile)}
          >
            <DominoTile a={tile.a} b={tile.b} class={tileWidth} />
            <span
              class="absolute -top-2 -left-1.5 rounded-full bg-emerald-300 px-1 text-xs"
              title={t("table.hint")}
              data-testid={hinted ? "hint-tile" : undefined}
              {...off(!hinted)}>💡</span
            >
          </button>
        {/each}
      </div>
      <span class="text-xs font-semibold text-amber-100/70">{view.seats[me].name}</span>
    </section>
  {/if}

  {#if showHand}
    <HandPanel {view} />
  {/if}
</div>
