<script lang="ts">
  import { onMount } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import type { CardModel, GameAction, GameEvent, GameView } from "$lib/api/client";
  import {
    ACT_MS,
    BANNERS,
    ENVIDO_STAGGER_MS,
    LEAVE,
    LOUD,
    paceOf,
    SAID,
    SWEEP_MS,
    type Beat,
  } from "$lib/animation";
  import { play } from "$lib/audio.svelte";
  import type { BodySpot, Sena } from "$lib/avatar/avatar";
  import type { Suit } from "$lib/cards";
  import {
    MOBILE_QUERY,
    nextRaise,
    raisesOf,
    SIDEWAYS_QUERY,
    swipeDirection,
    TapTracker,
    inSwipeZone,
    tableGesture,
    type TableLayout,
  } from "$lib/controls";
  import {
    ACTION_LABELS,
    across,
    bestSaid,
    canPlay,
    cardKeys,
    envidoSaid,
    leadingCards,
    optionalActions,
    prompt,
    status,
    type Prompt,
    tableColumns,
  } from "$lib/game";
  import { t } from "$lib/i18n.svelte";
  import { downloadReport } from "$lib/table/debugReport";
  import { actionForKey, commandForCode, senaForCode } from "$lib/keys";
  import { playedCardSize } from "$lib/playedCards";
  import { bindings, profile } from "$lib/profile.svelte";
  import { SenaDisplay } from "$lib/senas/timing";
  import { off } from "$lib/view";
  import ActionBar from "./ActionBar.svelte";
  import Hand from "./Hand.svelte";
  import GameOver from "./GameOver.svelte";
  import GameSettings, { type GameSettingsTab } from "./GameSettings.svelte";
  import KeyMap from "./KeyMap.svelte";
  import Mazo from "./Mazo.svelte";
  import MoveLog from "./MoveLog.svelte";
  import PlayingCard from "./PlayingCard.svelte";
  import CardSmoke from "./party/CardSmoke.svelte";
  import PartyHud from "./party/PartyHud.svelte";
  import PartyReveal from "./party/PartyReveal.svelte";
  import { describeEvent, said } from "$lib/eventText";
  import Scoreboard from "./Scoreboard.svelte";
  import SeatBadge from "./SeatBadge.svelte";
  import GazeMarker from "./GazeMarker.svelte";
  import SenaWheel from "./SenaWheel.svelte";
  import SwipeHand from "./SwipeHand.svelte";
  import TableInputs from "./TableInputs.svelte";

  interface Props {
    view: GameView;
    /** The seat whose eyes the camera uses: the viewer's, or seat 0 for spectators. */
    viewer: number;
    /** server clock − local clock, to time señas. */
    offset?: number;
    /** The move being animated, if any. */
    beat?: Beat | null;
    /** The beat's player is still thinking: its move isn't on the table yet. */
    thinking?: boolean;
    /** On a new deal, the seats that had cards on the table: they go back to the mazo first. */
    swept?: number[];
    /** Moves are still being animated: the table is behind, so nothing can be played. */
    busy?: boolean;
    onAct: (action: GameAction) => void;
    /** The next deal, between manos: who cuts, whether it's this device, when it happens. */
    nextDeal?: { endsAt: number } | null;
    onSena?: (sena: Sena, spot: BodySpot, durationMs: number) => void;
    /** The camera turned to another player across. */
    onLook?: (seat: number) => void;
    /** Force a layout; by default a phone gets the vertical touch table. */
    layout?: TableLayout;
  }

  let {
    view,
    viewer,
    offset = 0,
    beat = null,
    thinking = false,
    swept = [],
    busy = false,
    onAct,
    nextDeal = null,
    onSena,
    onLook,
    layout,
  }: Props = $props();

  // --- layout and controls -------------------------------------------------------------------
  // A phone (narrow, or a touch screen too short for the wide table) gets the vertical table,
  // played by touch. A desktop plays keyboard first (keys, hover menus) or mouse first (every
  // move a visible button, señas from the wheel), as the profile says.
  const phone = new MediaQuery(MOBILE_QUERY, false);
  const sidewaysQuery = new MediaQuery(SIDEWAYS_QUERY, false);
  const mobile = $derived(layout ? layout === "mobile" : phone.current);
  const sideways = $derived(mobile && !layout && sidewaysQuery.current);
  const mouseFirst = $derived(!mobile && profile.controls === "mouse");
  // The phone's panels, one at a time: the cantos (swipe down), the moves, the menu.
  let sheet = $state<"cantos" | "moves" | "menu" | null>(null);

  let now = $state(Date.now());
  onMount(() => {
    const id = setInterval(() => (now = Date.now()), 150);
    return () => clearInterval(id);
  });

  // --- full screen ---------------------------------------------------------------------------
  // The table always fills the window, in one layout. Full screen only hides the browser's
  // bars (the new-game button asks for it). F11 and the corner button toggle it, Escape steps
  // out. F11 goes through the Fullscreen API like the button, so the page always knows the
  // state and Escape, F11 and the button agree. Every change says, for a moment, how to undo it.
  let immersive = $state(typeof document !== "undefined" && !!document.fullscreenElement);
  let screenWide = $state(false); // the browser itself is in full screen
  let fsHint = $state<"enter" | "exit" | "back" | null>(null);
  let fsHintTimer: ReturnType<typeof setTimeout> | undefined;
  function hintFullscreen(kind: "enter" | "exit" | "back") {
    // A phone has no F11 or Escape to undo it with.
    if (mobile) return;
    fsHint = kind;
    clearTimeout(fsHintTimer);
    fsHintTimer = setTimeout(() => (fsHint = null), 3500);
  }
  function setImmersive(on: boolean) {
    immersive = on;
    if (on && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
    if (!on && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    hintFullscreen(on ? "exit" : "back");
  }
  function fullscreenChange() {
    // The browser's own Escape leaves full screen without a keydown reaching the page.
    if (screenWide && !document.fullscreenElement) {
      immersive = false;
      hintFullscreen("back");
    }
    screenWide = !!document.fullscreenElement;
  }
  onMount(() => {
    // Arriving by a link (no click to allow it), the browser keeps its bars: say how to go
    // full screen.
    const id = setTimeout(
      () => !document.fullscreenElement && !mobile && hintFullscreen("enter"),
      800,
    );
    return () => {
      clearTimeout(id);
      clearTimeout(fsHintTimer);
    };
  });

  // The end of the partido: once the last move has played out.
  const gameOver = $derived(!!view.result && !busy);

  // The moves: shown while the pointer is over their button or the panel, never by a click.
  let logOpen = $state(false);

  // A chime when the move passes to the viewer (once the table has caught up).
  const myMove = $derived(
    !busy && view.me !== null && view.to_act === view.me && view.actions.length > 0,
  );
  let hadMove = false;

  $effect(() => {
    if (myMove && !hadMove) play("turn");
    hadMove = myMove;
  });

  // --- seating and camera -----------------------------------------------------------------
  // Columns are physical positions along the table, from the viewer's left to right: the
  // player across in the top row, the one on the viewer's side in the bottom row. Only the
  // columns someone sits in are drawn: one against one a single column, two against two two,
  // so the table and the played cards grow into the room the missing players leave.
  const players = $derived(view.seats.length);
  const columns = $derived(tableColumns(viewer, players));
  const used = $derived(
    [0, 1, 2].filter((c) => columns.far[c] !== null || columns.near[c] !== null),
  );
  const far = $derived(used.map((c) => columns.far[c]));
  const near = $derived(used.map((c) => columns.near[c]));
  const cols = $derived(far.length);
  const gridCols = $derived(`grid-template-columns: repeat(${cols}, minmax(0, 1fr))`);
  const myTeam = $derived(view.me !== null ? view.seats[view.me].team : null);

  let focus = $state(0);
  let focusedFor = -1;
  $effect(() => {
    // A new viewer (hot-seat) looks straight across first.
    if (viewer !== focusedFor) {
      focusedFor = viewer;
      look(across(viewer, players));
    }
  });
  const focusIndex = $derived(Math.max(0, far.indexOf(focus)));

  function look(seat: number) {
    focus = seat;
    onLook?.(seat);
  }
  /** The next player across on that side, past empty columns (two against two). */
  function panTarget(step: number): number | null {
    for (let i = focusIndex + step; i >= 0 && i < far.length; i += step)
      if (far[i] != null) return far[i];
    return null;
  }
  function pan(step: number) {
    const seat = panTarget(step);
    if (seat != null && seat !== focus) look(seat);
  }
  /** Someone to turn to on that side. */
  const canPan = (step: number) => panTarget(step) != null;

  // Where things are, for cards flying between them: measured from the layout itself (the
  // seats and the mazo sit in the grid), in % of the scene that holds the flying cards.
  let camera = $state<HTMLElement>();
  function spot(selector: string): { x: number; y: number } {
    const el = camera?.querySelector(selector);
    const box = camera?.getBoundingClientRect();
    if (!el || !box?.width || !box.height) return { x: 50, y: 50 };
    const r = el.getBoundingClientRect();
    return {
      x: ((r.left + r.width / 2 - box.left) * 100) / box.width,
      y: ((r.top + r.height / 2 - box.top) * 100) / box.height,
    };
  }
  const seatSpot = (seat: number) => spot(`[data-testid="seat-${seat}"]`);
  const mazoSpot = () => spot('[data-testid="mazo"]');
  // The played cards: the table's own size times the profile's card size, as far as the felt
  // has room ($lib/playedCards). Measured from the stacks' area.
  let stacksWidth = $state(0);
  let stacksHeight = $state(0);
  const rem =
    typeof document === "undefined"
      ? 16
      : parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const played = $derived(
    playedCardSize(
      {
        width: stacksWidth,
        height: stacksHeight,
        cols,
        fit: cols < 3,
        min: (mobile ? 2 : 2.25) * rem,
        rem,
        mazo: (mobile ? 3.5 : 5.25) * rem,
      },
      profile.cardScale,
    ),
  );
  /**
   * The mazo sits on the felt in front of the dealer, in their column: beside their stack,
   * toward the middle of the table, or, when the stacks moved apart, in the corner they leave
   * free (top right for a dealer across, bottom left for one on the viewer's side).
   */
  const mazoInPile = $derived(played.shift > 0);
  function mazoSide(col: number): "left" | "right" {
    return col > (cols - 1) / 2 ? "left" : "right";
  }

  // Señas are only seen face to face: the player across in focus (14.4). Spectators see all.
  // The viewer's own face shows the seña while its key is held, not the server's copy, which
  // only arrives on release and would replay it.
  // Each seña seen stays up at least the player's seña time (Ajustes > Velocidad).
  const display = new SenaDisplay();
  const senas = $derived(display.at(view.senas, now + offset, profile.timing.senaMs));
  function senaOf(seat: number) {
    if (view.me !== null && seat === view.me) return making ?? undefined;
    if (view.me !== null && seat !== focus) return undefined;
    return senas.get(seat);
  }

  // Interactive: where the player across in focus is looking, among the viewer's side, so
  // partners can tell who sees their señas (14.4).
  const nearSeats = $derived(
    near.filter((s): s is number => s !== null).map((s) => ({ seat: s, team: view.seats[s].team })),
  );
  function gazeOf(seat: number): number | null {
    const at = view.looks?.[seat];
    return at != null && near.includes(at) ? at : null;
  }

  /** Mano, or a pie: each team has its own, its last player in the order. */
  function roleOf(seat: number): "mano" | "pie" | null {
    if (view.mano === seat) return "mano";
    if (view.pies.includes(seat)) return "pie";
    return null;
  }

  // --- what is going on ----------------------------------------------------------------------
  const hint = $derived.by((): Prompt => {
    if (!busy) return prompt(view);
    // While moves replay, the table shows what is happening, not what to do yet.
    if (beat?.seat != null && !BANNERS.has(beat.kind)) {
      return { tone: "wait", key: "game.prompt.watching", vars: { name: nameOf(beat.seat) } };
    }
    return { tone: "wait", key: "game.prompt.idle" };
  });

  // The card winning the ronda being played (the ronda closes once everyone has played).
  const current = $derived(view.rounds.length > view.results.length ? view.rounds.at(-1) : null);
  const leading = $derived(
    current ? leadingCards(current, (s) => view.seats[s].team) : { seats: [], tie: false },
  );
  function leads(seat: number): "lead" | "tie" | null {
    if (!current?.some((p) => p.seat === seat) || !leading.seats.includes(seat)) return null;
    return leading.tie ? "tie" : "lead";
  }

  function nameOf(seat: number | null | undefined) {
    if (seat == null) return "";
    return seat === view.me ? t("game.you") : view.seats[seat].name;
  }

  /** An event in words. `withName: false` leaves out who did it, for the log's avatars. */
  function describe(e: GameEvent | Beat, withName = true): string {
    return describeEvent(e, view, nameOf, withName);
  }

  // The current beat, split into what each part of the table draws. While its player thinks,
  // only the thinking dots show; the move is drawn once it's made.
  const move = $derived(thinking ? null : beat);
  // Numbers said in the envido stay up in their own bubbles (below), not as passing words.
  const speaking = $derived(
    move &&
      move.seat !== null &&
      !["jugar", "declarar", "son_buenas", "carta_trucha", "carta_oculta"].includes(move.kind) &&
      !BANNERS.has(move.kind)
      ? move
      : null,
  );
  // Only a new deal and the end of the match get a banner. Rondas, envidos and the end of a
  // mano show on the cards, the scoreboard and the log instead.
  const banner = $derived(
    move && (move.kind === "reparto" || move.kind === "resultado") ? move : null,
  );
  const leaving = $derived(move && move.seat !== null && LEAVE.has(move.kind) ? move : null);
  const dealing = $derived(move?.kind === "reparto" ? move : null);

  // The player's timing: beats come timed from the queue; the CSS animations follow --pace,
  // and a canto's words stay up its own time (--say), a move's words the animations' pace.
  const pace = $derived(paceOf(profile.timing));
  const sayMs = (kind: string) =>
    SAID.has(kind) ? profile.timing.cantoMs : Math.round(ACT_MS * pace);

  // --- the envido, said out loud ---------------------------------------------------------------
  // Each number (or "son buenas") comes up over its player, ENVIDO_STAGGER_MS after the one
  // before, and stays until the envido is over. The best so far turns gold.
  const envido = $derived(envidoSaid(view, move?.kind ?? null));
  let revealed = $state<number[]>([]);
  let lastReveal = 0;
  $effect(() => {
    const said = envido;
    if (!said.length) {
      if (revealed.length) revealed = [];
      lastReveal = 0;
      return;
    }
    const next = said.find((s) => !revealed.includes(s.seat));
    if (!next) return;
    const id = setTimeout(
      () => {
        lastReveal = Date.now();
        revealed = [...revealed, next.seat];
      },
      Math.max(0, lastReveal + ENVIDO_STAGGER_MS * pace - Date.now()),
    );
    return () => clearTimeout(id);
  });
  const envidoShown = $derived(envido.filter((s) => revealed.includes(s.seat)));
  const envidoBest = $derived(bestSaid(envidoShown, view));

  function flying(seat: number) {
    return move?.kind === "jugar" && move.seat === seat ? move.id : null;
  }
  function wonRonda(seat: number) {
    return move?.kind === "ronda" && move.seat === seat;
  }
  function acting(seat: number) {
    return beat !== null && beat.seat === seat && !BANNERS.has(beat.kind);
  }

  // --- input ---------------------------------------------------------------------------------
  // Timed señas: interactive mode, with a partner to signal (not one against one).
  const timedSenas = $derived(view.mode === "interactive" && view.seats.length > 2);
  // Interactive señas: hold a key, release to send with the held time as duration.
  const held = new Map<string, number>();
  // The seña whose key is down, shown on the viewer's own face until it is released.
  let making = $state<{ code: string; sena: Sena; spot: BodySpot } | null>(null);
  function release() {
    held.clear();
    making = null;
    keymapOpen = false;
  }
  const keys = $derived(bindings());
  let settingsTab = $state<GameSettingsTab | null>(null);

  /** The game menu, in both layouts (the phone's has a few more rows; icons show on desktop). */
  const menuItems = $derived(
    [
      {
        label: t("settings.howto"),
        icon: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
        run: () => (settingsTab = "howto"),
      },
      { label: t("settings.controls"), phoneOnly: true, run: () => (settingsTab = "keys") },
      {
        label: t("nav.settings"),
        icon: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
        run: () => (settingsTab = "sound"),
      },
      {
        // The phone's table always fills the page: this row is the browser's own full screen.
        label: t(screenWide ? "game.exitFullscreen" : "game.fullscreen"),
        phoneOnly: true,
        run: () => setImmersive(!screenWide),
      },
      {
        label: t("game.debugReport"),
        icon: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',
        run: () => void downloadReport(),
      },
    ].filter((item) => mobile || !item.phoneOnly),
  );

  /** Leaving the table: the game goes on without this device; the link brings it back. */
  function leaveTable() {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }

  function playCard(card: CardModel) {
    onAct({ kind: "jugar", card, number: null, sena: null, power: null, target: null, suit: null });
  }
  // Tab, held: the keys in use, over the table.
  let keymapOpen = $state(false);
  function typing(target: EventTarget | null) {
    return (
      target instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)
    );
  }
  function keydown(e: KeyboardEvent) {
    if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey || settingsTab) return;
    // The phone's panels close with Escape too (a keyboard or a remote), before anything else.
    if (e.code === "Escape" && mobile && sheet) {
      sheet = null;
      return;
    }
    if (e.code === "F11") {
      e.preventDefault();
      setImmersive(!immersive);
      return;
    }
    if (e.code === "Tab") {
      e.preventDefault();
      keymapOpen = true;
      return;
    }
    if (e.code === "Escape" && immersive) {
      setImmersive(false);
      return;
    }
    const command = commandForCode(e.code, keys);
    if (command === "look_left" || command === "look_right") {
      e.preventDefault();
      pan(command === "look_left" ? -1 : 1);
      return;
    }
    // Play and sing with the bound keys (see $lib/keys and the settings).
    const action =
      !busy && !e.repeat ? actionForKey(e.code, tableMoves, view.my_cards, keys) : null;
    if (action) {
      e.preventDefault();
      onAct(action);
      return;
    }
    if (!onSena || !timedSenas || e.repeat) return;
    const sena = senaForCode(e.code, keys);
    if (sena) {
      e.preventDefault();
      held.set(e.code, Date.now());
      making = { code: e.code, ...sena };
    }
  }
  function keyup(e: KeyboardEvent) {
    if (e.code === "Tab") keymapOpen = false;
    const start = held.get(e.code);
    held.delete(e.code);
    if (making?.code === e.code) making = null;
    const sena = senaForCode(e.code, keys);
    if (start === undefined || !sena || !onSena) return;
    onSena(sena.sena, sena.spot, Math.min(5000, Math.max(150, Date.now() - start)));
  }

  // --- touch -------------------------------------------------------------------------------
  // The optional moves (cantos and the rest) wait in a panel: a swipe down on the table opens
  // it, a swipe up (or a tap outside) closes it. Swiping sideways turns to another player.
  // Modo Fiesta's powers have their own panel (PartyHud), not the cantos' bar.
  const tableMoves = $derived(view.actions.filter((a) => a.kind !== "usar_poder"));
  const optional = $derived(busy ? [] : optionalActions(tableMoves));
  const table = $derived(status(view));
  let swipe: { id: number; x: number; y: number } | null = null;
  function swipeStart(e: PointerEvent) {
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  function swipeEnd(e: PointerEvent, onSwipe: (dir: ReturnType<typeof swipeDirection>) => void) {
    if (!swipe || swipe.id !== e.pointerId) return;
    const dir = swipeDirection(e.clientX - swipe.x, e.clientY - swipe.y);
    swipe = null;
    if (dir) onSwipe(dir);
  }
  // Answering by touch (a tap is a left click): swipe up quiero, swipe down no quiero, double
  // tap shows a raise and cycles through them; with one shown, swipe up sings it and swipe down
  // puts it away. See $lib/controls tableGesture.
  const raises = $derived(busy ? [] : raisesOf(tableMoves));
  let raiseAt = $state<number | null>(null);
  const raise = $derived(raiseAt !== null ? (raises[raiseAt] ?? null) : null);
  // A new question (or none) forgets the raise shown.
  $effect(() => {
    if (!raises.length) raiseAt = null;
  });
  const answering = $derived(!busy && tableMoves.some((a) => a.kind === "quiero"));
  const taps = new TapTracker();
  function tableSwipe(dir: ReturnType<typeof swipeDirection>) {
    const g = tableGesture(dir, busy ? [] : tableMoves, raise);
    if (!g) return;
    if (g.kind === "pan") pan(g.by);
    else if (g.kind === "cantos") sheet = "cantos";
    else if (g.kind === "hideRaise") raiseAt = null;
    else {
      raiseAt = null;
      onAct(g.action);
    }
  }
  function tableUp(e: PointerEvent) {
    const start = swipe;
    swipeEnd(e, tableSwipe);
    // A tap (no swipe) away from the buttons on the table: two of them show the next raise.
    if (!start || start.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    const onControl = (e.target as Element | null)?.closest?.("button, a, [role='button']");
    if (moved > 12 || onControl || !raises.length) return;
    if (taps.tap("table", e.timeStamp || Date.now())) raiseAt = nextRaise(raiseAt, raises.length);
  }
  /** A move from a panel closes it. */
  function actFromSheet(a: GameAction) {
    sheet = null;
    onAct(a);
  }
  // The viewer's own seña, from the wheel (touch or mouse first).
  function wheelSend(sena: Sena, spot: BodySpot, ms: number) {
    onSena?.(sena, spot, ms);
  }
  // Mouse first: señas from the wheel on a button in the dock.
  const deskWheel = $derived(mouseFirst && timedSenas && !!onSena);
  function wheelMaking(s: { sena: Sena; spot: BodySpot } | null) {
    making = s ? { code: "wheel", ...s } : null;
  }
  // The seña the camera sees held (Ajustes > Voz y cámara), unless a key or the wheel is in use.
  function cameraMaking(s: { sena: Sena; spot: BodySpot } | null) {
    if (s) making = { code: "camera", ...s };
    else if (making?.code === "camera") making = null;
  }

  const TONES = {
    go: "border-emerald-400 bg-emerald-50/95 text-emerald-900",
    answer: "border-amber-400 bg-amber-50/95 text-amber-950",
    wait: "border-slate-300 bg-white/90 text-slate-700",
    done: "border-indigo-400 bg-indigo-50/95 text-indigo-950",
  };
</script>

<svelte:window onkeydown={keydown} onkeyup={keyup} onblur={release} />
<svelte:document onfullscreenchange={fullscreenChange} />

<!-- The mazo on the felt, in the dealer's column (see mazoSide). -->
{#snippet pileMazo(top: number | null, bottom: number | null, col: number)}
  {#if top === view.dealer || bottom === view.dealer}
    <div
      class="pile-mazo relative z-10 {top === view.dealer ? 'far' : 'near'} {mazoInPile
        ? 'corner'
        : mazoSide(col)}"
      data-testid="mazo"
    >
      <Mazo class="w-full" state={nextDeal && !busy ? "shuffling" : "idle"} />
      <span class="mazo-label">{t("game.mazo")}</span>
    </div>
  {/if}
{/snippet}

{#snippet stack(seat: number, from: "far" | "near" | "me")}
  {@const cards = view.seats[seat].played}
  {@const keys = cardKeys(cards)}
  {@const fly = flying(seat)}
  {@const won = wonRonda(seat)}
  {@const lead = leads(seat)}
  <!-- Played cards pile up; hovering spreads them out to read every one. -->
  <div
    class="stack relative {from === 'far' ? 'far' : 'near'}"
    style="--n: {Math.max(0, cards.length - 1)}"
    data-testid="stack-{seat}"
  >
    {#each cards as c, i (keys[i])}
      {@const last = i === cards.length - 1}
      <div
        class="played absolute rounded-[4%/2.7%] {fly !== null && last
          ? `fly fly-${from}`
          : ''} {won && last ? 'winner' : ''} {lead && last ? lead : ''}"
        style="--i: {i}; z-index: {i}"
        data-lead={lead && last ? lead : undefined}
      >
        <CardSmoke effect={c.effect}>
          {#if c.number === 0}
            <!-- a carta oculta: face down until its ronda closes -->
            <PlayingCard faceDown class="w-full shadow-md" />
          {:else}
            <PlayingCard number={c.number} suit={c.suit as Suit} class="w-full shadow-md" />
          {/if}
        </CardSmoke>
        {#if lead === "lead" && last}
          <span
            class="star absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-amber-400 text-[0.7rem] text-amber-950 shadow"
            aria-hidden="true">★</span
          >
        {/if}
      </div>
    {/each}
  </div>
{/snippet}

<!-- Under the player across in focus: which of the viewer's side they are looking at. -->
{#snippet gaze(seat: number)}
  {@const at = seat === focus ? gazeOf(seat) : null}
  {#if at !== null}
    <GazeMarker
      seats={nearSeats}
      target={at}
      me={view.me}
      name={nameOf(seat)}
      targetName={nameOf(at)}
    />
  {/if}
{/snippet}

<!-- What a player says, over their face (far) or above them (near). The bubbles float over
     the seat and take no room: three slots, always there, each filled while it has words. -->
{#snippet bubble(seat: number, place: "over" | "above")}
  {@const tanto = envidoShown.find((s) => s.seat === seat)}
  {@const best = !!tanto && envidoBest === seat}
  {@const thinks = thinking && !!beat && beat.seat === seat}
  {@const says = !!speaking && speaking.seat === seat}
  <div
    class="bubble {place}"
    role="status"
    data-testid="envido-said-{seat}"
    data-best={best || undefined}
    {...off(!tanto)}
  >
    {#if tanto}
      <span
        class="tanto relative block rounded-full px-3 py-1 font-extrabold whitespace-nowrap shadow-lg {best
          ? 'best text-lg text-amber-950'
          : tanto.number === null
            ? 'bg-white/90 text-sm text-slate-600'
            : 'bg-white text-lg text-slate-900'}"
      >
        {tanto.number ?? ACTION_LABELS.son_buenas}
        {#if best}
          <span
            class="star absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-amber-400 text-[0.7rem] text-amber-950 shadow"
            aria-hidden="true">★</span
          >
        {/if}
      </span>
    {/if}
  </div>
  <div class="bubble {place}" {...off(!thinks)}>
    {#if thinks && beat}
      {#key beat.id}
        <span
          class="thinking block rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-slate-600 shadow"
          style="--think: {beat.think}ms"
          aria-label={t("game.thinking")}
        >
          <span class="dot">•</span><span class="dot">•</span><span class="dot">•</span>
        </span>
      {/key}
    {/if}
  </div>
  <div class="bubble {place}" role="status" {...off(!says)}>
    {#if says && speaking}
      {#key speaking.id}
        <span
          style="--say: {sayMs(speaking.kind)}ms"
          class="say block rounded-full px-3 py-1 font-extrabold whitespace-nowrap shadow-lg {LOUD.has(
            speaking.kind,
          )
            ? 'loud bg-amber-400 text-xl text-amber-950'
            : 'bg-white text-sm text-slate-900'}"
        >
          {said(speaking)}
        </span>
      {/key}
    {/if}
  </div>
{/snippet}

<!-- A seat's badge: the same everywhere but for how it looks and whether it turns the camera. -->
{#snippet seatBadge(
  seat: number,
  look: "focus" | "dim",
  size: "sm" | "md" | "lg",
  onclick?: () => void,
)}
  <SeatBadge
    seat={view.seats[seat]}
    label={nameOf(seat)}
    {look}
    {size}
    mine={view.seats[seat].team === myTeam}
    role={roleOf(seat)}
    ownPie={view.seats[seat].team === (myTeam ?? 0)}
    turn={view.to_act === seat && !busy}
    acting={acting(seat)}
    sena={senaOf(seat)}
    {onclick}
  />
{/snippet}

<!-- The played cards, one pile per column: the far player's stack, then the near one's, and
     the mazo in the dealer's. -->
{#snippet piles()}
  {#each far as top, col (col)}
    {@const bottom = near[col]}
    <div class="pile">
      {#if top !== null}{@render stack(top, "far")}{/if}
      {#if bottom !== null}{@render stack(bottom, bottom === viewer ? "me" : "near")}{/if}
      {@render pileMazo(top, bottom, col)}
    </div>
  {/each}
{/snippet}

<!-- Cards in flight: a player going to the mazo (their cards slide onto it), and a new deal
     (the last mano's cards go back to the mazo, then out to every player). Where from and to
     is measured from the layout when the move plays. -->
{#snippet travels()}
  <div class="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
    {#if leaving && leaving.seat !== null}
      {@const from = seatSpot(leaving.seat)}
      {@const to = mazoSpot()}
      {#key leaving.id}
        {#each [0, 1, 2] as i (i)}
          <div
            class="travel absolute"
            style="--x0: {from.x}%; --y0: {from.y}%; --x1: {to.x}%; --y1: {to.y}%; --i: {i}"
            data-testid="to-mazo"
          >
            <PlayingCard faceDown class="w-[var(--travel)]" />
          </div>
        {/each}
      {/key}
    {/if}
    {#if dealing}
      {@const deck = mazoSpot()}
      {#key dealing.id}
        {#each swept as seat, i (seat)}
          {@const from = seatSpot(seat)}
          <div
            class="travel absolute"
            style="--x0: {from.x}%; --y0: {from.y}%; --x1: {deck.x}%; --y1: {deck.y}%; --i: {i}"
            data-testid="sweep"
          >
            <PlayingCard faceDown class="w-[var(--travel)]" />
          </div>
        {/each}
        {#each [...far, ...near].filter((s) => s !== null) as seat, i (seat)}
          {@const to = seatSpot(seat)}
          <div
            class="travel deal absolute"
            style="--x0: {deck.x}%; --y0: {deck.y}%; --x1: {to.x}%; --y1: {to.y}%; --i: {i}; --after: {swept.length
              ? SWEEP_MS * pace
              : 0}ms"
          >
            <PlayingCard faceDown class="w-[var(--travel)]" />
          </div>
        {/each}
      {/key}
    {/if}
  </div>
{/snippet}

<!-- Over the felt: the last move's banner, and the countdown to the next deal. Both always
     there, in the middle of the felt, shown while they have something to say. -->
{#snippet notices()}
  <div
    class="notices pointer-events-none absolute inset-x-0 top-1/2 z-30 grid -translate-y-1/2 justify-items-center"
  >
    <div class="col-start-1 row-start-1" role="status" {...off(!banner)}>
      {#if banner}
        {#key banner.id}
          <div
            class="banner rounded-xl bg-slate-900/85 px-[1.25em] py-2 font-bold whitespace-nowrap text-white shadow-xl"
          >
            {describe(banner)}
          </div>
        {/key}
      {/if}
    </div>
    <div
      class="col-start-1 row-start-1 flex max-w-[92%] items-center gap-3 rounded-full bg-slate-950/80 px-4 py-2 text-sm text-white shadow-xl"
      data-testid="next-deal"
      {...off(!nextDeal || busy)}
    >
      {t("game.nextIn", {
        s: nextDeal ? Math.max(0, Math.ceil((nextDeal.endsAt - now) / 1000)) : 0,
      })}
    </div>
  </div>
{/snippet}

<!-- What is going on, in words: hidden on your move (the playable cards light up instead), its
     room kept so the table doesn't move. -->
{#snippet promptLine(cls: string)}
  <div
    class="rounded-xl border-l-4 px-3 shadow-lg {TONES[hint.tone]} {cls}"
    role="status"
    data-testid="prompt"
    data-tone={hint.tone}
    {...off(hint.tone === "go")}
  >
    <span class="flex items-center gap-2">
      <span class="relative flex size-3 shrink-0" {...off(hint.tone !== "answer")}>
        <span
          class="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-75"
        ></span>
        <span class="relative inline-flex size-3 rounded-full bg-amber-500"></span>
      </span>
      <span>{t(hint.key, hint.vars ?? {})}</span>
      {#if view.result}<span class="ml-auto font-mono">{view.score.join("–")}</span>{/if}
    </span>
  </div>
{/snippet}

{#snippet glyph(path: string)}
  <svg
    viewBox="0 0 24 24"
    class="size-5"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    {@html path}
  </svg>
{/snippet}

<!-- The phone: a vertical table played by touch, in one column that fills the screen: the bar,
     what is sung, the table (rivals across on top, the viewer's side below) and the dock (the
     answers, the hand, the prompt). Panels slide over it; every one is always there. -->
{#snippet phoneTable()}
  <div
    class="scene phone fixed inset-0 z-50 flex flex-col overflow-hidden select-none"
    data-testid="scene"
    data-layout="mobile"
    data-cols={cols}
    style="--pace: {pace}"
  >
    <!-- top bar: menu, score, moves. Above the panels' backdrop, so its buttons close what they
         opened; the menu hangs from it, under the notch wherever the bar ends. -->
    <div
      class="relative z-[45] flex items-center gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))]"
      data-testid="phone-bar"
    >
      <button
        class="shrink-0 rounded-full bg-white/85 p-2 text-slate-700 shadow"
        aria-label={t("game.menu")}
        aria-expanded={sheet === "menu"}
        aria-haspopup="menu"
        onclick={() => (sheet = sheet === "menu" ? null : "menu")}
      >
        {@render glyph(
          sheet === "menu"
            ? '<path d="M6 6l12 12M18 6L6 18"/>'
            : '<path d="M4 6h16M4 12h16M4 18h16"/>',
        )}
      </button>
      <div
        class="flex min-w-0 flex-1 items-stretch justify-center gap-1 rounded-full bg-slate-950/70 px-2 py-1 text-white shadow"
        data-testid="phone-score"
      >
        {#each [0, 1] as team (team)}
          <span
            class="flex min-w-0 items-center gap-1.5 px-1 text-xs font-semibold {team === myTeam
              ? 'text-white'
              : 'text-white/75'}"
          >
            <span class="size-2 shrink-0 rounded-full {team ? 'bg-rose-400' : 'bg-indigo-400'}"
            ></span>
            <span class="truncate">{view.team_names[team]}</span>
            <span class="font-mono text-base font-extrabold" data-testid="phone-score-{team}"
              >{view.score[team]}</span
            >
          </span>
          {#if team === 0}<span class="self-center text-white/40">·</span>{/if}
        {/each}
      </div>
      <button
        class="shrink-0 rounded-full bg-white/85 p-2 text-slate-700 shadow"
        aria-label={t("game.moves")}
        aria-expanded={sheet === "moves"}
        onclick={() => (sheet = sheet === "moves" ? null : "moves")}
      >
        {@render glyph(
          sheet === "moves"
            ? '<path d="M6 6l12 12M18 6L6 18"/>'
            : '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
        )}
      </button>
      <div
        class="sheet sheet-down absolute inset-x-2 top-full z-50 mt-2 flex max-h-[calc(100dvh-6rem)] flex-col divide-y divide-white/15 overflow-y-auto rounded-2xl bg-slate-900/90 text-white shadow-xl ring-1 ring-white/20 backdrop-blur-md"
        role="menu"
        data-testid="phone-menu"
        data-open={sheet === "menu"}
        {...off(sheet !== "menu")}
      >
        {#each menuItems as item (item.label)}
          <button
            class="px-4 py-3 text-left text-base font-semibold active:bg-white/15"
            role="menuitem"
            onclick={() => {
              sheet = null;
              item.run();
            }}>{item.label}</button
          >
        {/each}
        <a
          href="/truco"
          class="px-4 py-3 text-left text-base font-semibold text-rose-200 active:bg-white/15"
          role="menuitem"
          onclick={leaveTable}>{t("game.leave")}</a
        >
      </div>
    </div>

    <!-- what is sung so far, and the pull tab for the cantos -->
    <div class="relative z-30 flex flex-col items-center gap-1 pt-1">
      <div class="flex min-h-5 items-center gap-1.5 text-[0.65rem] font-bold">
        {#each table.rondas as r, i (i)}
          <span
            class="size-2.5 rounded-full ring-1 ring-white/50 {r === null
              ? 'bg-white/10'
              : r === 'parda'
                ? 'bg-slate-300'
                : r === 0
                  ? 'bg-indigo-400'
                  : 'bg-rose-400'}"
            title={t("game.rondaN", { n: i + 1 })}
          ></span>
        {/each}
        <span class="rounded-full bg-sky-200/90 px-2 py-0.5 text-sky-950" {...off(!table.envido)}
          >{table.envido?.label ?? ""}</span
        >
        <span class="rounded-full bg-amber-300/90 px-2 py-0.5 text-amber-950" {...off(!table.truco)}
          >{table.truco?.label ?? ""}</span
        >
      </div>
      <button
        class="pull flex items-center gap-1 rounded-b-xl px-4 pt-0.5 pb-1 text-xs font-extrabold shadow {optional.length
          ? 'ready bg-amber-400 text-amber-950'
          : 'bg-white/25 text-white/80'}"
        aria-expanded={sheet === "cantos"}
        data-testid="cantos-tab"
        onclick={() => (sheet = sheet === "cantos" ? null : "cantos")}
      >
        <span aria-hidden="true">▾</span>
        {t("game.cantos")}
        <span class="rounded-full bg-amber-950/80 px-1.5 text-amber-100" {...off(!optional.length)}
          >{optional.length}</span
        >
      </button>
    </div>

    <!-- Modo Fiesta: a game option, so its strip is there for the whole game or never -->
    {#if view.party}
      <div class="relative z-30 flex justify-center px-2 pt-1">
        <PartyHud {view} {busy} {onAct} {nameOf} compact />
      </div>
      <PartyReveal {view} />
    {/if}

    <!-- the table: swipe down for the cantos, sideways to turn to another player -->
    <div
      bind:this={camera}
      class="relative flex min-h-0 flex-1 touch-none flex-col"
      role="presentation"
      data-testid="phone-table"
      data-focus={focus}
      onpointerdown={(e) => {
        // Only from the middle of the screen: its edges belong to the phone's own gestures.
        if (inSwipeZone(e.clientX, e.clientY, window.innerWidth, window.innerHeight)) swipeStart(e);
      }}
      onpointerup={tableUp}
      onpointercancel={() => (swipe = null)}
    >
      <!-- the players across -->
      <div class="relative z-10 grid shrink-0" style={gridCols}>
        {#each far as top, col (col)}
          {#if top === null}<div></div>{:else}
            {@const ts = view.seats[top]}
            <div class="flex min-w-0 justify-center pt-2">
              <div class="relative flex flex-col items-center" data-testid="seat-{top}">
                {@render bubble(top, "over")}
                {@render seatBadge(top, top === focus ? "focus" : "dim", "sm", () => look(top))}
                {@render gaze(top)}
                <div class="-mt-1 flex items-start gap-1">
                  <Hand
                    cards={ts.cards_left}
                    width="var(--back)"
                    label={t("game.handOf", { name: ts.name })}
                  />
                  {#each ts.shown as c, i (cardKeys(ts.shown)[i])}
                    <PlayingCard number={c.number} suit={c.suit as Suit} class="w-[var(--back)]" />
                  {/each}
                </div>
              </div>
            </div>
          {/if}
        {/each}
      </div>

      <!-- the played cards, on the felt -->
      <div
        class="stacks relative grid min-h-0 flex-1 py-3"
        style="{gridCols}; --card: {played.card}px; --shift: {played.shift}px"
        bind:clientWidth={stacksWidth}
        bind:clientHeight={stacksHeight}
      >
        <div class="felt absolute inset-x-[3%] inset-y-0 rounded-[2rem]"></div>
        {@render piles()}
        <!-- Answering: quiero and no quiero are swipes on the table; a double tap shows a raise. -->
        <div
          class="pointer-events-none absolute inset-x-[6%] bottom-1 z-30 flex flex-wrap justify-center gap-x-3 gap-y-1 rounded-full bg-slate-950/70 px-3 py-1 text-[0.7rem] font-semibold text-white"
          data-testid="answer-gestures"
          {...off(!answering || view.me === null)}
        >
          <span>↑ {t("touch.swipeQuiero")}</span>
          <span>↓ {t("touch.swipeNoQuiero")}</span>
          <span {...off(!raises.length)}>{t("touch.doubleTapRaise")}</span>
        </div>
      </div>

      <!-- the viewer's side -->
      <div class="relative z-10 grid shrink-0 items-end pt-5 pb-1" style={gridCols}>
        {#each near as bottom, col (col)}
          {#if bottom === null}<div></div>{:else}
            {@const me = bottom === viewer && view.me !== null}
            {@const wheel = me && timedSenas && !!onSena}
            <div class="flex min-w-0 justify-center">
              <div class="relative flex flex-col items-center" data-testid="seat-{bottom}">
                {@render bubble(bottom, "above")}
                {#if me}
                  <!-- Press and hold your own face: the seña wheel (when the game has señas). -->
                  <SenaWheel onMaking={wheelMaking} onSend={wheelSend} disabled={!wheel}>
                    <div class="pointer-events-none">
                      {@render seatBadge(bottom, "focus", "sm")}
                    </div>
                  </SenaWheel>
                  <span
                    class="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 rounded-full bg-slate-950/70 px-2 py-0.5 text-[0.6rem] font-semibold whitespace-nowrap text-white/80"
                    {...off(!wheel || envidoShown.some((x) => x.seat === bottom))}
                    >{t("touch.holdForSenas")}</span
                  >
                {:else}
                  {@render seatBadge(bottom, "dim", "sm")}
                {/if}
              </div>
            </div>
          {/if}
        {/each}
      </div>

      {@render travels()}
      {@render notices()}

      <div
        class="pointer-events-none absolute top-[40%] left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1 rounded-2xl bg-amber-400 px-5 py-2 text-amber-950 shadow-xl"
        role="status"
        data-testid="raise"
        {...off(!raise)}
      >
        <span class="text-xl font-extrabold"
          >¡{raise ? (ACTION_LABELS[raise.kind] ?? raise.kind) : ""}!</span
        >
        <span class="text-[0.7rem] font-semibold"
          >↑ {t("touch.raiseSing")} · ↓ {t("touch.raiseCancel")}{raises.length > 1
            ? ` · ${t("touch.raiseNext")} (${(raiseAt ?? 0) + 1}/${raises.length})`
            : ""}</span
        >
      </div>
    </div>

    <!-- the viewer's dock: the answers, then the hand, then what is going on -->
    <div
      class="dock relative z-20 flex flex-col items-center gap-1.5 px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div class="flex min-h-9 w-full items-center justify-center" {...off(view.me === null)}>
        <ActionBar
          actions={busy ? [] : tableMoves}
          {onAct}
          tanto={view.my_tanto}
          layout="answers"
        />
      </div>
      <div data-testid="my-hand" {...off(view.me === null)}>
        <SwipeHand
          cards={view.my_cards}
          width="var(--hand)"
          playable={(c) => !busy && canPlay(view, c.number, c.suit)}
          onPlay={playCard}
          label={t("game.myHand")}
          showHint={myMove && view.actions.some((a) => a.kind === "jugar")}
        />
      </div>
      <div class="flex min-h-6 max-w-full items-center">
        {@render promptLine("py-1 text-[0.7rem] leading-snug font-semibold")}
      </div>
    </div>

    <!-- voice and camera (opt-in): icons only, on the middle right -->
    <div class="absolute top-1/2 right-2 z-30 -translate-y-1/2" {...off(view.me === null)}>
      <TableInputs
        {view}
        {busy}
        timed={timedSenas}
        {onAct}
        {onSena}
        onMaking={cameraMaking}
        compact
      />
    </div>

    <!-- the panels, one at a time, over the table -->
    <button
      class="absolute inset-0 z-40 bg-black/40"
      aria-label={t("help.close")}
      onclick={() => (sheet = null)}
      {...off(!sheet)}
    ></button>
    <div
      class="sheet sheet-down theme-table table-panel absolute inset-x-0 top-0 z-50 max-h-[75%] touch-none overflow-y-auto overscroll-contain rounded-b-3xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2"
      role="dialog"
      tabindex="-1"
      aria-label={t("game.cantos")}
      data-testid="cantos-sheet"
      data-open={sheet === "cantos"}
      onpointerdown={swipeStart}
      onpointerup={(e) => swipeEnd(e, (d) => d === "up" && (sheet = null))}
      {...off(sheet !== "cantos")}
    >
      <ActionBar actions={busy ? [] : tableMoves} onAct={actFromSheet} layout="sheet" />
      <button
        class="mx-auto mt-3 block h-1.5 w-12 rounded-full bg-amber-100/40"
        aria-label={t("help.close")}
        onclick={() => (sheet = null)}
      ></button>
    </div>
    <div
      class="sheet sheet-up absolute inset-x-0 bottom-0 z-50 flex h-[70%] flex-col p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-label={t("game.moves")}
      data-open={sheet === "moves"}
      {...off(sheet !== "moves")}
    >
      <MoveLog {view} text={(e) => describe(e, false)} />
    </div>

    {#if gameOver}
      <GameOver {view} {myTeam} nameOf={(seat) => nameOf(seat)} />
    {/if}
    <div
      class="absolute inset-0 z-[65] flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-6 text-center text-white"
      role="alert"
      {...off(!sideways)}
    >
      <span class="rotate text-5xl" aria-hidden="true">📱</span>
      <p class="font-semibold">{t("touch.rotate")}</p>
    </div>
  </div>
{/snippet}

<!-- The computer: first person at the table, filling the window. A rail on the left (the bar,
     the score, Modo Fiesta, what is going on), the table on the right (the players across, the
     felt, the viewer's side) and the dock under it (voice and señas, the hand, the cantos).
     Every part keeps its place; sizes come from the window (see .scene.desk). -->
{#snippet deskTable()}
  <div
    class="scene desk fixed inset-0 z-50 grid overflow-hidden"
    data-testid="scene"
    data-layout="desktop"
    data-immersive={immersive}
    data-cols={cols}
    style="--pace: {pace}"
  >
    <aside class="rail relative z-40 flex min-h-0 flex-col gap-3 p-3">
      <!-- the bar: full screen, the moves and the menu (both open on hover) -->
      <div class="flex items-start gap-2">
        <button
          class="shrink-0 rounded-full bg-white/85 p-2 text-slate-700 shadow hover:bg-white"
          aria-label={t(immersive ? "game.exitFullscreen" : "game.fullscreen")}
          aria-keyshortcuts="F11"
          title="{t(immersive ? 'game.exitFullscreen' : 'game.fullscreen')} (F11)"
          onclick={() => setImmersive(!immersive)}
        >
          {@render glyph(
            immersive
              ? '<path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>'
              : '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
          )}
        </button>
        <div
          class="relative ml-auto"
          data-testid="moves"
          role="group"
          aria-label={t("game.moves")}
          onmouseenter={() => (logOpen = true)}
          onmouseleave={() => (logOpen = false)}
        >
          <span
            class="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-slate-700 shadow {logOpen
              ? 'bg-white'
              : 'bg-white/85'}"
          >
            {@render glyph('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>')}{t(
              "game.moves",
            )}
          </span>
          <!-- the panel hangs from the button, over the rail and the table -->
          <div
            class="absolute top-full left-0 z-50 h-[min(60dvh,36rem)] w-[min(18rem,40dvw)] pt-2"
            {...off(!logOpen)}
          >
            <MoveLog {view} text={(e) => describe(e, false)} />
          </div>
        </div>
        <div class="group relative">
          <span
            class="block rounded-full bg-white/85 p-2 text-slate-700 shadow group-hover:bg-white"
            role="img"
            aria-label={t("game.menu")}
          >
            {@render glyph('<path d="M4 6h16M4 12h16M4 18h16"/>')}
          </span>
          <!-- one see-through panel, its items rows of the same table -->
          <div class="invisible absolute top-full right-0 z-50 pt-2 group-hover:visible">
            <div
              class="flex min-w-52 flex-col divide-y divide-white/15 overflow-hidden rounded-xl bg-slate-900/55 text-white shadow-lg ring-1 ring-white/20 backdrop-blur-md"
            >
              {#each menuItems as item (item.label)}
                <button
                  class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm font-semibold transition-colors hover:bg-white/15"
                  onclick={item.run}
                >
                  {item.label}
                  {#if item.icon}{@render glyph(item.icon)}{/if}
                </button>
              {/each}
              <!-- the game goes on without this device; the link brings it back -->
              <a
                href="/truco"
                class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm font-semibold text-rose-200 hover:bg-white/15"
                onclick={leaveTable}
              >
                {t("game.leave")}
                {@render glyph(
                  '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
                )}
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab shows the keys (keyboard first) -->
      <span
        class="pointer-events-none w-fit rounded-full bg-slate-950/45 px-2.5 py-1.5 text-[0.65rem] font-semibold text-white/75 backdrop-blur"
        {...off(mouseFirst)}><kbd class="font-mono">Tab</kbd> · {t("keymap.title")}</span
      >

      <!-- the match, and Modo Fiesta's deck and powers under it; they scroll if the window is
           too short for both -->
      <div class="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto">
        <Scoreboard {view} {myTeam} {nameOf} />
        {#if view.party}
          <PartyHud {view} {busy} {onAct} {nameOf} />
        {/if}
      </div>

      <!-- whose move it is ("your turn" needs no words: the playable cards light up green) -->
      {@render promptLine("py-2 text-sm font-semibold backdrop-blur")}
    </aside>

    <!-- the table -->
    <section
      class="stage relative min-h-0 min-w-0 [perspective:1100px] [perspective-origin:50%_0%]"
    >
      <!-- The camera pans to the player across in focus. -->
      <div
        bind:this={camera}
        class="camera grid size-full grid-rows-[auto_minmax(0,1fr)_auto]"
        style="--pan: {(cols - 1) / 2 - focusIndex}"
        data-focus={focus}
      >
        <!-- the players across, at the far edge (room on the sides for the turn buttons) -->
        <div class="grid px-[var(--edge)] pt-2" style={gridCols}>
          {#each far as top, col (col)}
            {#if top === null}<div></div>{:else}
              {@const ts = view.seats[top]}
              <div class="flex min-w-0 justify-center">
                <div class="relative flex flex-col items-center gap-1" data-testid="seat-{top}">
                  {@render bubble(top, "over")}
                  {@render seatBadge(
                    top,
                    top === focus ? "focus" : "dim",
                    top === focus ? "lg" : "md",
                    () => look(top),
                  )}
                  {@render gaze(top)}
                  <div class="flex items-start gap-1">
                    <Hand
                      cards={ts.cards_left}
                      width="var(--back-far)"
                      label={t("game.handOf", { name: ts.name })}
                    />
                    {#each ts.shown as c, i (cardKeys(ts.shown)[i])}
                      <PlayingCard
                        number={c.number}
                        suit={c.suit as Suit}
                        class="w-[var(--back-far)]"
                      />
                    {/each}
                  </div>
                </div>
              </div>
            {/if}
          {/each}
        </div>

        <!-- the felt, and on it the played cards, each stack in front of its player -->
        <div class="relative min-h-0 px-[var(--edge)] py-2">
          <div
            class="felt absolute inset-y-0 inset-x-[calc(var(--edge)-1.5rem)] rounded-[3rem]"
          ></div>
          <div
            class="stacks relative grid size-full py-3"
            style="{gridCols}; --card: {played.card}px; --shift: {played.shift}px"
            bind:clientWidth={stacksWidth}
            bind:clientHeight={stacksHeight}
          >
            {@render piles()}
          </div>
        </div>

        <!-- the viewer's side, at the near edge: a mirror of the far one -->
        <div class="grid px-[var(--edge)] pt-7" style={gridCols}>
          {#each near as bottom, col (col)}
            {#if bottom === null}<div></div>{:else}
              {@const bs = view.seats[bottom]}
              <div class="flex min-w-0 justify-center">
                <div
                  class="relative flex flex-col items-center justify-start gap-1"
                  data-testid="seat-{bottom}"
                >
                  {@render bubble(bottom, "above")}
                  {#if bottom !== viewer}
                    <Hand
                      cards={bs.cards_left}
                      width="var(--back-near)"
                      label={t("game.handOf", { name: bs.name })}
                    />
                  {/if}
                  {@render seatBadge(
                    bottom,
                    bottom === viewer && view.me !== null ? "focus" : "dim",
                    "md",
                  )}
                </div>
              </div>
            {/if}
          {/each}
        </div>

        {@render travels()}
      </div>

      <button
        class="absolute top-6 left-1 z-20 rounded-full bg-white/80 px-3 py-1 text-xl shadow disabled:opacity-30"
        aria-label={t("game.lookLeft")}
        disabled={!canPan(-1)}
        onclick={() => pan(-1)}>‹</button
      >
      <button
        class="absolute top-6 right-1 z-20 rounded-full bg-white/80 px-3 py-1 text-xl shadow disabled:opacity-30"
        aria-label={t("game.lookRight")}
        disabled={!canPan(1)}
        onclick={() => pan(1)}>›</button
      >

      <!-- between manos: the countdown to the deal -->
      {@render notices()}

      <!-- how to undo the last full-screen change, for a moment -->
      <div
        class="theme-table table-glass pointer-events-none absolute bottom-3 left-1/2 z-40 -translate-x-1/2 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap"
        role="status"
        data-testid="fullscreen-hint"
        {...off(!fsHint)}
      >
        {#if fsHint}
          {@html t(`game.fsHint.${fsHint}`, {
            f11: '<kbd class="rounded border border-amber-200/40 bg-black/30 px-1.5 font-mono text-amber-200">F11</kbd>',
            esc: '<kbd class="rounded border border-amber-200/40 bg-black/30 px-1.5 font-mono text-amber-200">Esc</kbd>',
          })}
        {/if}
      </div>
    </section>

    <!-- the viewer's hand, between their voice and señas on the left and the cantos on the right -->
    <div
      class="dock relative z-20 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-3 px-4 pt-1 pb-3"
      {...off(view.me === null)}
    >
      <div class="flex min-w-0 flex-wrap items-end gap-2">
        <TableInputs {view} {busy} timed={timedSenas} {onAct} {onSena} onMaking={cameraMaking} />
        <!-- Mouse first: señas from the wheel, held on this button. -->
        <div {...off(!deskWheel)}>
          <SenaWheel
            onMaking={wheelMaking}
            onSend={wheelSend}
            disabled={!deskWheel}
            class="inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-2 text-sm font-bold text-slate-800 shadow hover:bg-white"
          >
            {@render glyph(
              '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>',
            )}
            {t("touch.senas")}
          </SenaWheel>
        </div>
      </div>
      <div class="flex justify-center" data-testid="my-hand">
        <Hand
          cards={view.my_cards}
          width="var(--hand)"
          open
          playable={(c) => !busy && canPlay(view, c.number, c.suit)}
          onPlay={playCard}
          label={t("game.myHand")}
        />
      </div>
      <div class="flex min-w-0 justify-end">
        <ActionBar
          actions={busy ? [] : tableMoves}
          {onAct}
          tanto={view.my_tanto}
          layout={mouseFirst ? "open" : "hover"}
        />
      </div>
    </div>

    {#if view.party}<PartyReveal {view} />{/if}
    {#if gameOver}
      <GameOver {view} {myTeam} nameOf={(seat) => nameOf(seat)} />
    {/if}
  </div>
{/snippet}

{#if mobile}
  {@render phoneTable()}
{:else}
  {@render deskTable()}
{/if}

{#if settingsTab}
  <GameSettings tab={settingsTab} onClose={() => (settingsTab = null)} />
{/if}
<div {...off(!keymapOpen || !!settingsTab)}><KeyMap senas={timedSenas} /></div>

<style>
  /*
   * Sizes come from the window, never from fixed offsets: each layout sets them once here, as
   * clamp() over the viewport (the scene always fills it), and the parts use them. The table's
   * own size class (data-cols: players along one side) narrows the felt for fewer players.
   */
  .scene.desk {
    grid-template-columns: clamp(13rem, 19dvw, 16rem) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    --seat-lg: clamp(3.5rem, 12dvh, 7rem);
    --seat-md: clamp(2.75rem, 8.5dvh, 5rem);
    --back-far: clamp(1.25rem, 4dvh, 2.125rem);
    --back-near: clamp(1rem, 3dvh, 1.625rem);
    --hand: clamp(3.5rem, 12.5dvh, 5.5rem);
    --mazo: clamp(2rem, 6dvh, 2.75rem);
    --travel: clamp(1.75rem, 5dvh, 2.25rem);
    --side: 0%;
    --edge: max(3rem, var(--side));
  }
  .scene.desk[data-cols="2"] {
    --side: 8%;
  }
  .scene.desk[data-cols="1"] {
    --side: 22%;
  }
  .scene.desk .rail {
    grid-row: 1 / -1;
  }
  .scene.desk .stage {
    grid-column: 2;
    grid-row: 1;
  }
  .scene.desk .dock {
    grid-column: 2;
    grid-row: 2;
  }
  .scene.phone {
    --seat-sm: clamp(2.5rem, 8dvh, 4rem);
    --back: clamp(0.875rem, 2.4dvh, 1.125rem);
    --hand: clamp(3rem, min(24dvw, 10dvh), 5.25rem);
    --mazo: clamp(1.75rem, 5dvh, 2.25rem);
    --travel: 1.75rem;
  }

  /* Words over a seat (envido numbers, thinking dots, what is said): they float and take no
     room. Far players sit at the top edge, so theirs go over their face. */
  .bubble {
    position: absolute;
    left: 50%;
    translate: -50% 0;
    z-index: 30;
    pointer-events: none;
  }
  .bubble.over {
    top: 33%;
  }
  .bubble.above {
    top: -2.25rem;
  }

  /* The camera turns to the player across in focus (--pan: columns from the middle), never
     so far that the felt leaves the window. Flat on purpose: everything on the table lies in
     the camera's one plane, and with preserve-3d the browser's hit test lost the played cards
     on the side the camera turns away from (the rightmost stacks could not be hovered when
     looking right). */
  .camera {
    transform: translateX(calc(var(--pan, 0) * min(8%, var(--edge) - 1.5rem)))
      rotateY(calc(var(--pan, 0) * 6deg));
    transition: transform 0.4s ease-out;
  }

  /* The room and the table. Art from static/ui/ when it exists; gradients underneath. */
  .scene {
    background:
      radial-gradient(ellipse at 50% 35%, rgb(255 214 150 / 0.18), transparent 60%),
      url("/ui/bg-room.webp") center / cover,
      linear-gradient(180deg, #2a1d14, #120c08);
  }
  .felt {
    background:
      radial-gradient(ellipse at 50% 45%, rgb(255 255 255 / 0.12), transparent 65%),
      url("/ui/felt.webp") center / 320px,
      radial-gradient(ellipse at 50% 40%, #2f8a4a, #155d2c 75%);
    border: 14px solid #5b3418;
    border-image: url("/ui/wood.webp") 40 round;
    box-shadow:
      inset 0 0 40px rgb(0 0 0 / 0.55),
      0 0 0 3px #2a160a,
      0 18px 40px rgb(0 0 0 / 0.5);
  }
  .dock {
    background: linear-gradient(0deg, rgb(10 6 3 / 0.85), rgb(10 6 3 / 0.45) 60%, transparent);
  }

  /* A stack spreads out on hover, straight and side by side around its centre, so every card
     played can be read. The stack itself never moves: moving it out from under the pointer
     made the hover flicker on and off. */
  /* Played cards are --card wide (playedCardSize: 3.5rem at a full table, as big as the felt
     allows with fewer players, times the profile's card size). Too big to fit one above the
     other, the far stack moves --shift to the left and the near one to the right. */
  .stack {
    width: calc(var(--card) * (1 + 0.215 * var(--n)));
    height: calc(var(--card) * 1.715);
  }
  /* A column of the felt: the far stack at its top, the near one at its bottom, each held
     to its edge even when they are big enough to share the height side by side. */
  .pile {
    position: relative;
    display: grid;
    justify-items: center;
    min-height: 0;
  }
  .pile > :global(*) {
    grid-area: 1 / 1;
  }
  /* The mazo in the dealer's column, level with their stack: beside it toward the middle of
     the table (clear of a stack of three), or in the corner the stacks leave free once they
     moved apart (right of the far stack's place, left of the near one's). */
  .pile-mazo {
    width: var(--mazo);
  }
  .pile-mazo.far {
    align-self: start;
  }
  .pile-mazo.near {
    align-self: end;
  }
  .pile-mazo.right {
    translate: calc(0.715 * var(--card) + 0.5rem + 50%) 0;
  }
  .pile-mazo.left {
    translate: calc(-0.715 * var(--card) - 0.5rem - 50%) 0;
  }
  .pile-mazo.corner.far {
    margin-top: 0.5rem;
    translate: calc(50% + 0.5rem) 0;
  }
  .pile-mazo.corner.near {
    margin-bottom: 0.5rem;
    translate: calc(-50% - 0.5rem) 0;
  }
  .mazo-label {
    position: absolute;
    bottom: -1rem;
    left: 50%;
    translate: -50% 0;
    font-size: 0.6rem;
    color: rgb(255 255 255 / 0.8);
  }
  .phone .mazo-label {
    display: none;
  }
  .stack.far {
    align-self: start;
    translate: calc(-1 * var(--shift, 0px)) 0;
  }
  .stack.near {
    align-self: end;
    translate: var(--shift, 0px) 0;
  }
  .stack:hover {
    z-index: 30;
  }
  .played {
    width: var(--card);
    left: calc(var(--i) * var(--card) * 0.215);
    top: calc(var(--i) * var(--card) * 0.107);
    transition:
      left 0.2s ease-out,
      top 0.2s ease-out,
      transform 0.2s ease-out;
  }
  .stack:hover .played {
    /* centre the n + 1 cards, a card and a bit apart, on the stack's middle */
    left: calc(var(--card) * (var(--n) * 0.107 + (var(--i) - var(--n) / 2) * 1.07));
    top: 0;
    transform: none;
  }

  /* The card winning the ronda so far: gold. A tie between teams: both silver. */
  .lead {
    box-shadow:
      0 0 0 3px #fbbf24,
      0 0 22px 6px rgb(251 191 36 / 0.65);
    transform: translateY(-5px) scale(1.06);
    transition:
      transform 0.25s ease-out,
      box-shadow 0.25s ease-out;
  }
  .tie {
    box-shadow:
      0 0 0 3px #e2e8f0,
      0 0 16px 4px rgb(226 232 240 / 0.6);
  }
  /* A number said in the envido: it pops up, and the best so far turns gold like the card
     winning a ronda (.lead). */
  .tanto {
    animation: tanto-in calc(0.3s * var(--pace, 1)) ease-out both;
    transition:
      transform 0.25s ease-out,
      box-shadow 0.25s ease-out,
      background 0.25s ease-out;
  }
  .tanto.best {
    background: linear-gradient(135deg, #fde68a, #fbbf24 55%, #f59e0b);
    box-shadow:
      0 0 0 3px #fbbf24,
      0 0 22px 6px rgb(251 191 36 / 0.65);
    transform: translateY(-5px) scale(1.06);
  }
  @keyframes tanto-in {
    from {
      opacity: 0;
      scale: 0.6;
    }
  }
  .star {
    animation: star-in calc(0.35s * var(--pace, 1)) ease-out both;
  }
  @keyframes star-in {
    from {
      scale: 0;
      rotate: -90deg;
    }
  }

  /*
   * Animations tied to a beat last their time at normal speed times --pace (the game speed),
   * like the beats themselves.
   *
   * A beat: a bot thinks for --think ms (dots), then acts; the move is drawn once it's made.
   * Horizontal centring comes from Tailwind's `translate`, so keyframes only move
   * vertically.
   */
  .thinking {
    animation: think var(--think) linear both;
  }
  .thinking .dot {
    display: inline-block;
    animation: hop 0.9s ease-in-out infinite;
  }
  .thinking .dot:nth-child(2) {
    animation-delay: 0.15s;
  }
  .thinking .dot:nth-child(3) {
    animation-delay: 0.3s;
  }
  @keyframes think {
    0%,
    92% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
  @keyframes hop {
    0%,
    100% {
      transform: translateY(0);
    }
    40% {
      transform: translateY(-4px);
    }
  }

  .fly {
    animation: land calc(0.6s * var(--pace, 1)) ease-out both;
  }
  .fly-far {
    --from: translate(0, -120px) rotate(-16deg) scale(1.4);
  }
  .fly-near {
    --from: translate(0, 130px) rotate(14deg) scale(1.3);
  }
  .fly-me {
    --from: translate(0, 240px) rotate(8deg) scale(1.8);
  }
  @keyframes land {
    from {
      transform: var(--from);
      opacity: 0;
    }
    30% {
      opacity: 1;
    }
    to {
      transform: none;
      opacity: 1;
    }
  }
  .winner {
    animation: glow calc(1.6s * var(--pace, 1)) ease-in-out both;
  }
  @keyframes glow {
    0%,
    100% {
      box-shadow: 0 0 0 0 rgba(250, 204, 21, 0);
    }
    20%,
    80% {
      box-shadow:
        0 0 0 3px #facc15,
        0 0 20px 6px rgba(250, 204, 21, 0.8);
      transform: translateY(-6px) scale(1.12);
    }
  }

  .say {
    animation: say var(--say, 0.65s) ease-out both;
  }
  .say.loud {
    animation-name: speak-up;
  }
  @keyframes say {
    0% {
      opacity: 0;
      transform: translateY(8px) scale(0.6);
    }
    25%,
    85% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    100% {
      opacity: 0;
      transform: translateY(-6px);
    }
  }
  @keyframes speak-up {
    0% {
      opacity: 0;
      transform: translateY(10px) scale(0.4) rotate(-8deg);
    }
    25% {
      opacity: 1;
      transform: scale(1.3) rotate(4deg);
    }
    45% {
      transform: scale(1.1) rotate(-3deg);
    }
    85% {
      opacity: 1;
      transform: scale(1.15);
    }
    100% {
      opacity: 0;
      transform: translateY(-10px) scale(1.2);
    }
  }

  .banner {
    animation: banner calc(1.6s * var(--pace, 1)) ease-out both;
  }
  @keyframes banner {
    0% {
      opacity: 0;
      transform: translateY(16px) scale(0.85);
    }
    15%,
    85% {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    100% {
      opacity: 0;
      transform: translateY(-8px);
    }
  }

  /* Cards travelling across the table: to the mazo, or dealt from it. */
  .travel {
    left: var(--x0);
    top: var(--y0);
    translate: -50% -50%;
    animation: travel calc(0.55s * var(--pace, 1)) ease-in-out
      calc(var(--i) * 70ms * var(--pace, 1)) both;
  }
  .travel.deal {
    animation-duration: calc(0.45s * var(--pace, 1));
    animation-delay: calc(var(--after, 0ms) + var(--i) * 110ms * var(--pace, 1));
  }
  @keyframes travel {
    from {
      left: var(--x0);
      top: var(--y0);
      opacity: 0;
      rotate: -20deg;
    }
    20% {
      opacity: 1;
    }
    85% {
      opacity: 1;
    }
    to {
      left: var(--x1);
      top: var(--y1);
      opacity: 0;
      rotate: 0deg;
    }
  }

  /* The phone's panels (always there, slid in when open) and the cantos tab. */
  .sheet-down[data-open="true"] {
    animation: sheet-down 0.22s ease-out both;
  }
  .sheet-up[data-open="true"] {
    animation: sheet-up 0.22s ease-out both;
  }
  @keyframes sheet-down {
    from {
      transform: translateY(-100%);
    }
  }
  @keyframes sheet-up {
    from {
      transform: translateY(100%);
    }
  }
  .pull.ready {
    animation: nudge 1.8s ease-in-out infinite;
  }
  @keyframes nudge {
    0%,
    70%,
    100% {
      transform: translateY(0);
    }
    80% {
      transform: translateY(4px);
    }
    90% {
      transform: translateY(0);
    }
  }
  .rotate {
    animation: turn 1.6s ease-in-out infinite;
  }
  @keyframes turn {
    0%,
    30% {
      rotate: 90deg;
    }
    60%,
    100% {
      rotate: 0deg;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sheet-down,
    .sheet-up,
    .pull.ready,
    .rotate {
      animation: none;
    }
    .camera,
    .played,
    .tanto {
      transition: none;
    }
    .tanto {
      animation: none;
    }
    .fly,
    .say,
    .say.loud,
    .banner,
    .winner {
      animation-name: fade;
    }
    .travel {
      display: none;
    }
    @keyframes fade {
      0%,
      100% {
        opacity: 0;
      }
      20%,
      80% {
        opacity: 1;
      }
    }
  }
</style>
