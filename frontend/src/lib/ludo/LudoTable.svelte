<script lang="ts">
  import { untrack } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import ScreenButton from "$lib/components/ScreenButton.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";
  import type { Insets } from "$lib/stage/stage";
  import StageCanvas from "$lib/stage/StageCanvas.svelte";
  import { hasWebGL } from "$lib/stage/webgl";
  import TableMenu from "$lib/table/TableMenu.svelte";
  import { COLOURS, placed, spotOf, turned, type Offer } from "./board";
  import EndPanel from "./EndPanel.svelte";
  import FlatBoard from "./FlatBoard.svelte";
  import { LUDO_GUIDE } from "./guide";
  import { META } from "./rules";
  import rulesEn from "./rules/en.md?raw";
  import rulesEs from "./rules/es.md?raw";
  import { hopOf, paceAt } from "./session.svelte";
  import type { LudoAsks, LudoShow } from "./show";
  import { colourName, newsOf } from "./text";
  import type { LudoEvent, LudoView } from "./types";

  // Ludo's table, inside the table kit's shell: the board and the die on the 3D bar table (or
  // flat, where there is no WebGL). A tap on a token that can move, or on where it would stop,
  // moves it. The board is turned for the player of this device and stays so, whoever plays.
  let {
    view,
    home: seatedAt,
    events,
    busy,
    thinking,
    beatSeat,
    onRoll,
    onMove,
    flat: wantsFlat = !hasWebGL(),
  }: {
    view: LudoView;
    /** The arm this device looks from. */
    home: number;
    /** The events of the move on screen (the beat), else none. */
    events: LudoEvent[];
    busy: boolean;
    thinking: boolean;
    beatSeat: number | null;
    onRoll: () => Promise<void>;
    onMove: (token: number) => Promise<void>;
    flat?: boolean;
  } = $props();
  const rules = $derived(i18n.locale === "en" ? rulesEn : rulesEs);
  // svelte-ignore state_referenced_locally
  const home = seatedAt;

  // svelte-ignore state_referenced_locally
  let flat = $state(wantsFlat);
  let show = $state.raw<LudoShow | null>(null);
  let bar = $state<HTMLElement>();
  let dock = $state<HTMLElement>();

  const me = $derived(view.me ?? null);
  const running = $derived(!view.finished && !view.ended);
  let sending = $state(false); // a move is on its way: nothing else until it is answered

  // --- what is on screen: a move isn't told until it has been seen ---------------------------

  // svelte-ignore state_referenced_locally
  let seen = $state.raw(view); // the table as far as it has been shown
  let moving = $state<"roll" | "walk" | null>(null);
  let told: LudoEvent[] | null = null;
  const beat = $derived(
    busy && !thinking && events.some((e) => e.kind === "tirar" || e.kind === "mover")
      ? events
      : null,
  );
  $effect(() => {
    const [now, stage, playing, waiting] = [view, show, beat, sending];
    untrack(() => {
      if (!stage) {
        seen = now;
        return;
      }
      if (!playing) {
        // Our own die is up in the air until the server answers.
        if (waiting) return;
        [seen, moving, told] = [now, null, null];
        stage.set(now.seats, now.die ?? null);
        return;
      }
      if (playing === told) return;
      told = playing;
      const hop = hopOf(playing);
      const { die, seed } = playing[0];
      moving = hop ? "walk" : "roll";
      const shown = hop ? stage.move(hop) : stage.roll({ die: die!, seed: seed ?? 0 });
      void shown.then(() => {
        if (told !== playing) return; // the next move is already on
        [seen, moving] = [view, null];
        if (hop?.end === META && view.finished) stage.cheer();
      });
    });
  });

  const turn = $derived(busy && beatSeat !== null ? beatSeat : (seen.to_act ?? null));
  const myTurn = $derived(
    running && !busy && !sending && !moving && me !== null && view.to_act === me,
  );
  const canRoll = $derived(myTurn && !view.die);
  const canMove = $derived(myTurn && !!view.die);

  // --- choosing a token ---------------------------------------------------------------------

  const offers = $derived.by((): Offer[] => {
    if (!canMove || me === null) return [];
    const { arm } = view.seats[me];
    const standing = placed(view.seats, home).filter((p) => p.seat === me);
    return (view.moves ?? []).map(({ token, end, eats }) => ({
      seat: me,
      token,
      from: standing[token].at,
      to: turned(spotOf(arm, end, token), -home),
      eats: (eats ?? 0) > 0,
    }));
  });
  let hinted = $state(false);
  $effect(() => {
    void view.version;
    untrack(() => (hinted = false));
  });
  $effect(() => show?.offer(offers, hinted ? (view.hint ?? null) : null));

  async function send(move: Promise<void>) {
    sending = true;
    try {
      await move;
    } finally {
      sending = false;
    }
  }
  function roll() {
    if (!canRoll) return;
    show?.shake();
    void send(onRoll());
  }
  function pick(token: number) {
    if (offers.some((o) => o.token === token)) void send(onMove(token));
  }
  const moveText = (token: number): string => {
    const move = (view.moves ?? []).find((m) => m.token === token)!;
    const start = me === null ? 0 : view.seats[me].tokens[token];
    const kind = !start ? "out" : move.end === META ? "home" : move.eats ? "eats" : "on";
    return t("ludo.move", {
      i: token + 1,
      what: t(`ludo.move.${kind}` as MessageKey, { n: move.end - start }),
    });
  };

  // --- the board ----------------------------------------------------------------------------

  const asks: LudoAsks = { home, pick, throwIt: roll, pace: () => paceAt(view) };
  async function open(canvas: HTMLCanvasElement, insets: () => Insets) {
    const { openBoard } = await import("./scene");
    return openBoard(canvas, { insets, mutter, ...asks });
  }
  // On a phone lying down the controls are beside the board.
  const edges = () => {
    const beside = window.matchMedia?.("(orientation: landscape) and (max-height: 500px)").matches;
    return { top: bar, right: beside ? dock : undefined, bottom: beside ? undefined : dock };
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
  const line = $derived.by(() => {
    if (muttered) return t(muttered);
    if (moving === "roll" || (sending && !view.die))
      return turn === me ? t("ludo.rolling") : t("ludo.rolls", { name: nameOf(turn ?? 0) });
    const news = busy && !thinking && !moving ? newsOf(events, view) : null;
    if (news) return news;
    if (hinted && canMove) return t("ludo.hintSays");
    if (canMove) return t("ludo.choose", { n: view.die ?? 0 });
    if (canRoll) return t(rolledLast ? "ludo.again" : "ludo.yourTurn");
    if (turn !== null && turn !== me && running) return t("ludo.turnOf", { name: nameOf(turn) });
    return "";
  });
  /** The last move was ours too: a 6, or a prize. */
  const rolledLast = $derived.by(() => {
    const last = view.events?.at(-1);
    return last?.seat === me && last.kind !== "reparto";
  });

  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || !running) return;
    const on = e.target instanceof HTMLElement ? e.target : null;
    if (on?.closest("dialog, input, textarea, select")) return;
    if (/^[1-4]$/.test(e.key)) pick(Number(e.key) - 1);
    else if (e.key === " " && !on?.closest("button, a")) {
      e.preventDefault();
      roll();
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<div class="table-panel stage fixed inset-0 z-30 text-amber-50 select-none">
  <MascotFloor game="ludo" gameId={view.id} over={view.finished} ceiling={dock} />
  <div class="board" class:flat>
    {#if flat}
      <FlatBoard onready={(made) => (show = made)} {...asks} />
    {:else}
      <StageCanvas
        label={t("ludo.table")}
        {open}
        {edges}
        onready={(made) => (show = made)}
        onfail={() => ((show = null), (flat = true))}
      />
      <div class="vignette" aria-hidden="true"></div>
    {/if}
  </div>

  <header class="bar" bind:this={bar}>
    <TableMenu home="/ludo" guide={LUDO_GUIDE} {rules} />
    <ScreenButton class="rounded-full bg-black/40 p-1.5 text-amber-50 hover:bg-black/60" />
    <ul class="players" data-testid="players">
      {#each seen.seats as s (s.seat)}
        <li
          class:on={running && turn === s.seat}
          style="--colour: {COLOURS[s.arm]}"
          aria-label={t("ludo.score", {
            name: s.name,
            colour: colourName(s.arm),
            n: s.home,
            all: view.fichas,
          })}
          aria-current={running && turn === s.seat ? "true" : undefined}
        >
          <Avatar character={s.character} label={s.name} class="avatar" />
          <span class="who">
            <span class="name">{s.name}</span>
            <span class="pips" aria-hidden="true">
              {#each { length: view.fichas }, i (i)}<i class:in={i < s.home}></i>{/each}
            </span>
          </span>
        </li>
      {/each}
    </ul>
  </header>

  <footer class="dock" bind:this={dock}>
    <p class="line" role="status" data-testid="line">{line}</p>
    {#if me !== null && running}
      {#if offers.length}
        <!-- The tokens for the keyboard and screen readers. -->
        <div class="picks" data-testid="picks">
          {#each offers as { token } (token)}
            <button type="button" class="btn" onclick={() => pick(token)}>{moveText(token)}</button>
          {/each}
        </div>
      {/if}
      <div class="tools" data-testid="actions">
        {#if view.assisted}
          <button
            type="button"
            class="tool hint"
            aria-label={t("table.hint")}
            title={t("table.hint")}
            disabled={!canMove || view.hint == null}
            onclick={() => (hinted = true)}>💡</button
          >
        {/if}
        <button
          type="button"
          class="tool main"
          disabled={!canRoll}
          title="{t('ludo.roll')} (␣)"
          onclick={roll}>{t("ludo.roll")}</button
        >
      </div>
    {/if}
  </footer>
</div>

{#if view.finished && !view.ended && !busy && !moving}
  <EndPanel {view} />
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
    padding: 4.5rem 0.5rem 8.5rem;
    background:
      linear-gradient(rgb(18 9 3 / 0.5), rgb(18 9 3 / 0.5)),
      url("/ui/wood-grain.webp") center / 34rem,
      #2a1d14;
  }
  .vignette {
    pointer-events: none;
    background: radial-gradient(ellipse 80% 80% at 50% 48%, transparent 60%, rgb(5 2 1 / 0.6) 100%);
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
  .players {
    display: flex;
    min-width: 0;
    flex: 1;
    justify-content: center;
    gap: 0.3rem;
  }
  .players li {
    display: flex;
    flex: 0 1 11rem;
    align-items: center;
    gap: 0.35rem;
    min-width: 0;
    padding: 0.2rem 0.45rem 0.2rem 0.25rem;
    border-radius: 0.8rem;
    border-bottom: 4px solid var(--colour);
    background: rgb(16 8 4 / 0.8);
  }
  .players li.on {
    box-shadow: 0 0 0 2px #fcd34d;
  }
  .players :global(.avatar) {
    width: 2rem;
    flex: none;
  }
  .who {
    display: grid;
    min-width: 0;
    gap: 0.2rem;
  }
  .name {
    overflow: hidden;
    font-size: 0.8rem;
    font-weight: 700;
    line-height: 1.1;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pips {
    display: flex;
    gap: 0.2rem;
  }
  .pips i {
    width: 0.6rem;
    height: 0.6rem;
    border: 1.5px solid var(--colour);
    border-radius: 999px;
    background: rgb(0 0 0 / 0.4);
  }
  .pips i.in {
    background: var(--colour);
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
    width: min(100%, 26rem);
    margin-inline: auto;
    padding: 0 0.5rem max(0.6rem, env(safe-area-inset-bottom));
    pointer-events: none;
  }
  .tools,
  .picks:focus-within {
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
  /* Out of sight until the keyboard gets there. */
  .picks {
    position: absolute;
    bottom: 100%;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.4rem;
    opacity: 0;
  }
  .picks:focus-within {
    opacity: 1;
  }
  .tools {
    display: flex;
    gap: 0.4rem;
    width: 100%;
  }
  .tool {
    min-height: 3.1rem;
    flex: 1 1 0;
    border: 1px solid rgb(253 230 138 / 0.22);
    border-radius: 0.9rem;
    background: rgb(42 24 11 / 0.92);
    font-size: 1rem;
    font-weight: 800;
  }
  .tool.hint {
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
  /* Four players across a phone. */
  @media (max-width: 30rem) {
    .players {
      gap: 0.2rem;
    }
    .players li {
      gap: 0.2rem;
      padding-inline: 0.2rem;
    }
    .players :global(.avatar) {
      width: 1.6rem;
    }
    .name {
      font-size: 0.7rem;
    }
    .pips {
      gap: 0.1rem;
    }
    .pips i {
      width: 0.5rem;
      height: 0.5rem;
    }
  }
  /* A phone lying down: the controls go beside the board, not under it. */
  @media (orientation: landscape) and (max-height: 500px) {
    .dock {
      right: 0.5rem;
      left: auto;
      width: 11rem;
      margin: 0;
    }
    .board.flat {
      padding: 3.6rem 11.5rem 0.5rem 0.5rem;
    }
  }
</style>
