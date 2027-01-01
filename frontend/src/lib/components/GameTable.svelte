<script lang="ts">
  import { onMount } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import type { CardModel, GameAction, GameEvent, GameView } from "$lib/api/client";
  import {
    BANNERS,
    LEAVE,
    LOUD,
    paceOf,
    SAID,
    shownMs,
    staggerMs,
    SWEEP_MS,
    type Beat,
  } from "$lib/animation";
  import {
    avatarSrc,
    CHARACTER_NAMES,
    SENAS,
    SPOTS,
    type BodySpot,
    type Sena,
  } from "$lib/avatar/avatar";
  import type { Suit } from "$lib/cards";
  import {
    inSwipeZone,
    keptSlots,
    MOBILE_QUERY,
    SenaPress,
    SIDEWAYS_QUERY,
    swipeDirection,
    type TableLayout,
  } from "$lib/controls";
  import {
    ACTION_LABELS,
    across,
    bestSaid,
    canPlay,
    cardKeys,
    envidoSaid,
    fanWidth,
    prompt,
    status,
    type Prompt,
    tableColumns,
  } from "$lib/game";
  import { t } from "$lib/i18n.svelte";
  import { ICONS } from "$lib/icons";
  import { DEVELOPER } from "$lib/flags";
  import { downloadReport } from "$lib/table/debugReport";
  import { tableExit } from "$lib/table/exit";
  import { senaMove, senasInGame } from "$lib/inputs";
  import { actionForKey, commandForCode, keyLabel, senaForCode } from "$lib/keys";
  import { playedCardSize, SPREAD, spreadNudge, STACK_DX, STACK_DY } from "$lib/playedCards";
  import { bindings, profile, updateProfile } from "$lib/profile.svelte";
  import { appScreen, toggleFullscreen } from "$lib/screen.svelte";
  import { SenaDisplay } from "$lib/senas/timing";
  import { BOT_SENA_MS, WaitingSenas } from "$lib/senas/waiting";
  import { off } from "$lib/view";
  import ActionPanel from "./ActionPanel.svelte";
  import Hand from "./Hand.svelte";
  import Icon from "./Icon.svelte";
  import HandKindIcon from "./HandKindIcon.svelte";
  import MyHand from "./MyHand.svelte";
  import GameOver from "./GameOver.svelte";
  import HowToPlay from "./HowToPlay.svelte";
  import PanelDialog from "./PanelDialog.svelte";
  import SettingsDialog from "$lib/settings/SettingsDialog.svelte";
  import { settingsAt, type SettingsTab } from "$lib/settings/settings";
  import Mazo from "./Mazo.svelte";
  import PlayingCard from "./PlayingCard.svelte";
  import CardSmoke from "./party/CardSmoke.svelte";
  import PartyHud from "./party/PartyHud.svelte";
  import PartyReveal from "./party/PartyReveal.svelte";
  import { lastsText } from "$lib/party/inPlay";
  import { describeEvent, said } from "$lib/eventText";
  import Scoreboard from "./Scoreboard.svelte";
  import SeatBadge from "./SeatBadge.svelte";
  import GazeMarker from "./GazeMarker.svelte";
  import SenaBar from "./SenaBar.svelte";
  import SenaTray from "./SenaTray.svelte";
  import TableInputs from "./TableInputs.svelte";
  import MascotFloor from "$lib/mascots/MascotFloor.svelte";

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
    /** The face a seat makes that is no seña of the game (a rival's in the story). */
    face?: { seat: number; sena: Sena } | null;
    /** The viewer made a seña that is only a face (`onlyFaces`), and for how long. */
    onFace?: (sena: Sena, durationMs: number) => void;
    /** The camera turned to another player across. */
    onLook?: (seat: number) => void;
    /** The seats this same person plays (their whole team), the viewer's included. */
    mates?: number[];
    /** Play as another of them. */
    onMate?: (seat: number) => void;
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
    face = null,
    onFace,
    onLook,
    mates = [],
    onMate,
    layout,
  }: Props = $props();

  // --- layout and controls -------------------------------------------------------------------
  // A phone (narrow, or a touch screen too short for the wide table) gets the vertical table.
  // Both play the same way ($lib/controls): every move held until it fills (or one touch, as
  // the profile says), the moves in fixed slots (ActionPanel), cards also dragged onto the felt.
  const phone = new MediaQuery(MOBILE_QUERY, false);
  const sidewaysQuery = new MediaQuery(SIDEWAYS_QUERY, false);
  const mobile = $derived(layout ? layout === "mobile" : phone.current);
  const sideways = $derived(mobile && !layout && sidewaysQuery.current);
  // The phone's panels, one at a time: the menu, the señas.
  let sheet = $state<"menu" | "senas" | null>(null);

  let now = $state(Date.now());
  onMount(() => {
    const id = setInterval(() => (now = Date.now()), 150);
    return () => clearInterval(id);
  });

  // The end of the partido: once the last move has played out.
  const gameOver = $derived(!!view.result && !busy);

  // The move is the viewer's (once the table has caught up).
  const myMove = $derived(
    !busy && view.me !== null && view.to_act === view.me && view.actions.length > 0,
  );

  // --- seating and camera -----------------------------------------------------------------
  // Columns are physical positions along the table, from the viewer's left to right: the
  // player across in the top row, the one on the viewer's side in the bottom row. Only the
  // columns someone sits in are drawn: one against one a single column, two against two two,
  // so the table and the played cards grow into the room the missing players leave.
  // Whoever plays a whole team sits in one place for the whole game: turning to a mate changes
  // the hand, never the table (no other seating, no pan, no face growing or shrinking across).
  const players = $derived(view.seats.length);
  const fixed = $derived(mates.length > 1);
  const columns = $derived(tableColumns(fixed ? mates[0] : viewer, players));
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
    // A new viewer (a mate) looks at their partner across first, whose señas are for them, so
    // nobody has to turn to see them; with none across, straight ahead.
    if (viewer !== focusedFor) {
      focusedFor = viewer;
      const partner = facing.find((s) => s !== null && isPartner(s));
      look(partner ?? across(viewer, players));
    }
  });
  // The row the acting seat faces: the far one, but for a mate who sits across.
  const facing = $derived(near.includes(viewer) ? far : near);
  const focusIndex = $derived(Math.max(0, facing.indexOf(focus)));
  /** Whether a seat's face stands out: the acting seat's, and who they are turned to. */
  const lookOf = (seat: number): "focus" | "dim" =>
    (seat === viewer && view.me !== null) || (!fixed && seat === focus) ? "focus" : "dim";
  /** Pica-pica: whether a seat plays the duelo on the table (15.2) or waits it out, dimmed. */
  const duelOf = (seat: number): "in" | "out" | null =>
    view.duel ? (view.duel.includes(seat) ? "in" : "out") : null;
  /** What a click on a face does: turns to that player, if the acting seat faces them. */
  const lookAt = (seat: number) =>
    facing.includes(seat) && !mates.includes(seat) ? () => look(seat) : undefined;

  /** A partner of the viewer who plays for themselves. */
  const isPartner = (seat: number) =>
    view.me !== null && view.seats[seat].team === myTeam && !mates.includes(seat);

  function look(seat: number) {
    focus = seat;
    onLook?.(seat);
  }
  /** The next player across on that side, past empty columns (two against two). */
  function panTarget(step: number): number | null {
    for (let i = focusIndex + step; i >= 0 && i < facing.length; i += step)
      if (facing[i] != null) return facing[i];
    return null;
  }
  function pan(step: number) {
    const seat = panTarget(step);
    if (seat != null && seat !== focus) look(seat);
  }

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
  // The played cards: sized from the room the felt has, times the profile's card size
  // ($lib/playedCards). Measured from the stacks' area.
  let stacksWidth = $state(0);
  // The controls over the board (the rail, the dock): the board keeps its players clear of them.
  let hudTop = $state(0);
  let hudLeft = $state(0);
  let hudBottom = $state(0);
  let scoresEl = $state<HTMLElement>();
  let stacksHeight = $state(0);
  let mazoHeight = $state(0);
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
        min: (mobile ? 2 : 2.25) * rem,
        max: (mobile ? 4.05 : 10.1) * rem,
        fill: mobile ? 0.71 : 0.83,
        rem,
        // On a phone the mazo sits beside the dealer, off the cards' part of the felt.
        mazo: mobile ? 0 : mazoHeight + 0.75 * rem,
      },
      profile.cardScale,
    ),
  );
  /**
   * The mazo sits in front of the dealer. On a computer, on the felt in their column: beside
   * their stack, toward the middle of the table, or, when the stacks moved apart, in the corner
   * they leave free (top right for a dealer across, bottom left for one on the viewer's side).
   * On a phone, beside their face, toward the middle, so the cards get the whole felt.
   */
  const mazoInPile = $derived(played.shift > 0);
  function mazoSide(col: number): "left" | "right" {
    return col > (cols - 1) / 2 ? "left" : "right";
  }

  // Señas are only seen face to face: the player across in focus (14.4). Spectators see none (the server sends them no card information).
  // The viewer's own face shows the seña while its key is held, not the server's copy, which
  // only arrives on release and would replay it.
  // Each seña seen stays up at least the player's seña time (Ajustes > Juego).
  const display = new SenaDisplay();
  const senas = $derived(display.at(view.senas, now + offset, profile.timing.senaMs));
  function senaOf(seat: number) {
    if (view.me !== null && seat === view.me) return making ?? undefined;
    const made = waiting.showing.get(seat) ?? (face?.seat === seat ? face.sena : undefined);
    if (made) return { sena: made, spot: SPOTS[made][0] };
    if (view.me !== null && seat !== focus) return undefined;
    return senas.get(seat);
  }

  // The señas made as moves (a bot's, and anyone's in strict mode) wait until the viewer looks
  // at who made them ($lib/senas/waiting). Whoever plays a whole team sees every face across.
  const waitingSenas = new WaitingSenas();
  const waiting = $derived.by(() => {
    void now; // looked at again at each tick, by a clock of its own: 0.3 s is two ticks
    return waitingSenas.next(
      view,
      (seat) => fixed || seat === focus,
      Date.now(),
      Math.max(BOT_SENA_MS, profile.timing.senaMs),
    );
  });
  $effect(() => {
    if (waiting.until === null) return;
    const id = setTimeout(() => (now = Date.now()), waiting.until - Date.now());
    return () => clearTimeout(id);
  });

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
    if (!busy) return prompt(view, whoIs);
    // While moves replay, the table shows what is happening, not what to do yet.
    if (beat?.seat != null && !BANNERS.has(beat.kind)) {
      return { tone: "wait", key: "game.prompt.watching", vars: { name: whoIs(beat.seat) } };
    }
    return { tone: "wait", key: "game.prompt.idle" };
  });

  /** A player in the prompt: the characters of whoever plays the whole team share their name. */
  const whoIs = (seat: number) =>
    fixed && mates.includes(seat) ? CHARACTER_NAMES[view.seats[seat].character] : nameOf(seat);

  function nameOf(seat: number | null | undefined) {
    return seat == null ? "" : view.seats[seat].name;
  }

  /** An event in words. `withName: false` leaves out who did it, for the log's avatars. */
  function describe(e: GameEvent | Beat): string {
    return describeEvent(e, view, nameOf);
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
  const sayMs = (kind: string) => Math.round(shownMs(kind, profile.timing, true));

  // --- the envido, said out loud ---------------------------------------------------------------
  // Each number (or "son buenas") comes up over its player, `staggerMs` after the one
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
      Math.max(0, lastReveal + staggerMs() * pace - Date.now()),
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

  // --- input ---------------------------------------------------------------------------------
  // Cards and cantos are made at once (a click, a tap or their key); señas start once held
  // SENA_PRESS_MS and last until let go ($lib/controls).
  // Timed señas: interactive mode, with a partner to signal (not one against one).
  const timedSenas = $derived(view.mode === "interactive" && view.seats.length > 2);
  // Señas in this game at all (strict mode's are moves of the turn): the seña bar's place.
  const senasHere = $derived(senasInGame(view) && (timedSenas || view.mode === "strict"));
  // The seña being made, shown on the viewer's own face while held: a key, the bar, the
  // phone's tray or the camera (never the server's copy, which only arrives once it is sent).
  let making = $state<{ code: string; sena: Sena; spot: BodySpot } | null>(null);
  // One against one there is no partner, so a seña is no move: it still makes the face, at
  // any time, and it is never sent. No bot reads it.
  const onlyFaces = $derived(view.seats.length === 2);
  /** Whether the viewer can make any, whoever plays the whole team too: they can mislead the
   * rivals. */
  const senasTray = $derived(view.me !== null && (senasHere || onlyFaces));
  /** Whether the viewer can make this seña now: any time when timed, else a legal move. */
  function canSena(sena: Sena): boolean {
    if (onlyFaces) return view.me !== null;
    if (view.me === null || !senasHere) return false;
    if (timedSenas) return !!onSena;
    return !busy && view.actions.some((a) => a.kind === "sena" && a.sena === sena);
  }
  /** A seña made and let go: a move of the turn in strict mode, a timed seña otherwise. */
  function senaMade(sena: Sena, _spot: BodySpot, durationMs: number) {
    if (onlyFaces) return onFace?.(sena, durationMs);
    const move = senaMove(sena, durationMs, busy ? [] : view.actions, timedSenas && !!onSena);
    if (move?.kind === "act") onAct(move.action);
    else if (move) onSena?.(move.sena, move.spot, move.durationMs);
  }

  // A seña's key held.
  let senaKey = $state<{ code: string; sena: Sena; started: boolean } | null>(null);
  const keySena = new SenaPress((made) => {
    if (senaKey) senaKey = { ...senaKey, started: true };
    making = { code: senaKey?.code ?? "key", ...made };
  });
  function release() {
    keySena.cancel();
    senaKey = null;
    making = null;
  }
  const keys = $derived(bindings());
  // The keys on the cards, the cantos and the señas (a computer): Tab shows or hides them.
  const keyHints = $derived(profile.keyHints && appScreen.keys);
  // The señas bar goes with them, but stays where there is no Tab to bring it back (a tablet).
  const senaBar = $derived(senasTray && (profile.keyHints || !appScreen.keys));
  // The hand as dealt this mano: each card keeps its key after the others are played (S D F
  // on cards 1 2 3; playing the second leaves S and F where they were).
  let dealtBefore = { hand: -1, cards: {} as Record<number, CardModel[]> }; // by seat
  const dealt = $derived.by(() => {
    if (dealtBefore.hand !== view.hand_number) dealtBefore = { hand: view.hand_number, cards: {} };
    const me = view.me ?? -1;
    return (dealtBefore.cards[me] = keptSlots(dealtBefore.cards[me] ?? [], view.my_cards));
  });
  /** The key on each of the viewer's cards, in the hand's order. */
  const cardKeyLabels = $derived.by(() => {
    if (!keyHints) return [];
    const taken = new Set<number>();
    return view.my_cards.map((c) => {
      const i = dealt.findIndex(
        (d, j) => !taken.has(j) && d.number === c.number && d.suit === c.suit,
      );
      taken.add(i);
      return i >= 0 && i < 3 ? keyLabel(keys[(["card1", "card2", "card3"] as const)[i]]) : "";
    });
  });
  const senaKeyLabels = $derived(
    keyHints
      ? (Object.fromEntries(SENAS.map((s) => [s, keyLabel(keys[s])])) as Record<Sena, string>)
      : {},
  );
  /** What is open over the table: how to play, or the settings at one of their tabs. */
  let panel = $state<"howto" | SettingsTab | null>(null);

  const exit = tableExit();
  const leaveTo = $derived(exit?.back?.href ?? "/truco");
  /** The game menu, in both layouts (the phone's has a few more rows; icons show on desktop). */
  const menuItems = $derived(
    [
      {
        label: t("settings.howto"),
        icon: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
        run: () => (panel = "howto"),
      },
      {
        label: t("settings.controls"),
        phoneOnly: true,
        // Without the keys, which a phone has none of, the tab may have nothing left.
        hidden: !settingsAt({ game: "truco", table: true }).some((x) => x.id === "controls"),
        run: () => (panel = "controls"),
      },
      {
        label: t("nav.settings"),
        icon: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
        run: () => (panel = "sound"),
      },
      {
        label: t("game.debugReport"),
        icon: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',
        hidden: !DEVELOPER,
        run: () => void downloadReport(),
      },
      // Phones have no full screen of their own (lib/screen.svelte.ts); computers use theirs.
      {
        label: t(appScreen.fullscreen ? "screen.exitFullscreen" : "screen.fullscreen"),
        icon: ICONS[appScreen.fullscreen ? "shrink" : "expand"],
        hidden: !appScreen.canFullscreen,
        run: () => void toggleFullscreen(),
      },
      {
        label: t("game.forfeit"),
        icon: ICONS.flag,
        hidden: !exit?.can("forfeit"),
        run: () => exit?.ask("forfeit"),
      },
      {
        label: t("game.end"),
        icon: ICONS.stop,
        hidden: !exit?.can("end"),
        run: () => exit?.ask("end"),
      },
    ].filter((item) => (mobile || !item.phoneOnly) && !item.hidden),
  );

  // Playing a whole team: the arrows beside the hand go round its players, in the table's order.
  // The table never changes the hand by itself: a hand is dark unless it is the one due to play,
  // and the arrow that leads to that one stands out.
  const mateAt = (step: number): number | null =>
    view.me != null && fixed
      ? mates[(mates.indexOf(view.me) + step + mates.length) % mates.length]
      : null;
  const nextMate = $derived(mateAt(1));
  const previousMate = $derived(mateAt(-1));
  const handDue = $derived(fixed ? view.to_act != null && view.to_act === view.me : undefined);

  function playCard(card: CardModel) {
    onAct({ kind: "jugar", card, number: null, sena: null, power: null, target: null, suit: null });
  }
  function typing(target: EventTarget | null) {
    return (
      target instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)
    );
  }
  function keydown(e: KeyboardEvent) {
    if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey || panel) return;
    // The phone's panels close with Escape too (a keyboard or a remote), before anything else.
    if (e.code === "Escape" && mobile && sheet) {
      sheet = null;
      return;
    }
    if (e.code === "Tab") {
      // Tab shows or hides the keys on the cards, the cantos and the señas.
      e.preventDefault();
      if (!e.repeat) updateProfile({ keyHints: !profile.keyHints });
      return;
    }
    const command = commandForCode(e.code, keys);
    if (command === "look_left" || command === "look_right") {
      e.preventDefault();
      pan(command === "look_left" ? -1 : 1);
      return;
    }
    // Play and sing with the bound keys (see $lib/keys and the settings), at once. A card key
    // plays the card dealt in its place (`dealt`), whatever was played before it.
    if (e.repeat) {
      if (commandForCode(e.code, keys)) e.preventDefault();
      return;
    }
    const action = !busy ? actionForKey(e.code, tableMoves, dealt, keys) : null;
    if (action) {
      e.preventDefault();
      onAct(action);
      return;
    }
    const sena = senaForCode(e.code, keys);
    if (sena && canSena(sena.sena)) {
      e.preventDefault();
      senaKey = { code: e.code, sena: sena.sena, started: false };
      keySena.press(sena.sena, sena.spot);
    }
  }
  function keyup(e: KeyboardEvent) {
    if (senaKey?.code === e.code) {
      const made = keySena.release();
      senaKey = null;
      if (making && making.code === e.code) making = null;
      if (made) senaMade(made.sena, made.spot, made.durationMs);
    }
  }

  // --- touch -------------------------------------------------------------------------------
  // Swiping sideways on the phone's table turns to another player; every move has its slot in
  // the panel (ActionPanel). Modo Fiesta's powers have their own panel (PartyHud).
  const tableMoves = $derived(view.actions.filter((a) => a.kind !== "usar_poder"));
  const panelMoves = $derived(busy ? [] : tableMoves);
  const table = $derived(status(view));
  const florPending = $derived(view.pending.at(-1)?.family === "flor");
  let swipe: { id: number; x: number; y: number } | null = null;
  function tableUp(e: PointerEvent) {
    if (!swipe || swipe.id !== e.pointerId) return;
    const dir = swipeDirection(e.clientX - swipe.x, e.clientY - swipe.y);
    swipe = null;
    if (dir === "left") pan(1);
    else if (dir === "right") pan(-1);
  }
  // The viewer's own seña, from the tray or the bar: shown on their face once it starts.
  function senaMaking(s: { sena: Sena; spot: BodySpot } | null) {
    making = s ? { code: "pointer", ...s } : null;
  }
  // The seña the camera sees held (Ajustes > Controles), unless a key or a finger is making one.
  function cameraMaking(s: { sena: Sena; spot: BodySpot } | null) {
    if (s) making = { code: "camera", ...s };
    else if (making?.code === "camera") making = null;
  }

  // Quiero and No quiero said aloud: the colours of their buttons (ActionPanel), equal weight.
  const SAY_TONES: Record<string, string> = {
    quiero: "bg-violet-500 text-white",
    aceptar_perdon: "bg-violet-500 text-white",
    no_quiero: "bg-teal-500 text-white",
  };

  const TONES = {
    go: "border-emerald-400 bg-emerald-50/95 text-emerald-900",
    answer: "border-amber-400 bg-amber-50/95 text-amber-950",
    wait: "border-slate-300 bg-white/90 text-slate-700",
    done: "border-indigo-400 bg-indigo-50/95 text-indigo-950",
  };
</script>

<svelte:window onkeydown={keydown} onkeyup={keyup} onblur={release} />

<!-- The mazo on the felt, in the dealer's column (see mazoSide). -->
{#snippet pileMazo(top: number | null, bottom: number | null, col: number)}
  {#if top === view.dealer || bottom === view.dealer}
    <div
      class="pile-mazo relative z-10 {top === view.dealer ? 'far' : 'near'} {mazoInPile
        ? 'corner'
        : mazoSide(col)}"
      bind:clientHeight={mazoHeight}
      data-testid="mazo"
    >
      <Mazo class="w-full" state={nextDeal && !busy ? "shuffling" : "idle"} />
      <span class="mazo-label">{t("game.mazo")}</span>
    </div>
  {/if}
{/snippet}

<!-- A phone's mazo: beside the dealer's face, toward the middle of the table. -->
{#snippet seatMazo(seat: number, col: number)}
  {#if seat === view.dealer}
    <div class="seat-mazo {mazoSide(col)}" data-testid="mazo">
      <Mazo class="w-full" state={nextDeal && !busy ? "shuffling" : "idle"} />
    </div>
  {/if}
{/snippet}

{#snippet stack(seat: number, from: "far" | "near" | "me", col: number)}
  {@const cards = view.seats[seat].played}
  {@const keys = cardKeys(cards)}
  {@const fly = flying(seat)}
  {@const won = wonRonda(seat)}
  {@const centre =
    ((col + 0.5) * stacksWidth) / cols + (from === "far" ? -played.shift : played.shift)}
  {@const nudge = spreadNudge(centre, played.card, cards.length, stacksWidth)}
  <!-- Played cards pile up; hovering spreads them out to read every one. -->
  <div
    class="stack relative {from === 'far' ? 'far' : 'near'}"
    style="--n: {Math.max(0, cards.length - 1)}; --nudge: {nudge}px"
    data-testid="stack-{seat}"
    data-duel={duelOf(seat)}
  >
    {#each cards as c, i (keys[i])}
      {@const last = i === cards.length - 1}
      <div
        class="played absolute rounded-[4%/2.7%] {fly !== null && last
          ? `fly fly-${from}`
          : ''} {won && last ? 'winner' : ''}"
        style="--i: {i}; z-index: {i}"
      >
        <CardSmoke effect={c.effect}>
          {#if c.number === 0}
            <!-- a carta oculta: face down until its ronda closes -->
            <PlayingCard faceDown class="w-full shadow-md" />
          {:else}
            <PlayingCard number={c.number} suit={c.suit as Suit} class="w-full shadow-md" />
          {/if}
        </CardSmoke>
      </div>
    {/each}
  </div>
{/snippet}

<!-- Under the player across in focus: which of the viewer's side they are looking at. -->
{#snippet gaze(seat: number)}
  {@const at = seat === focus ? gazeOf(seat) : null}
  {#if at !== null}
    <GazeMarker seats={nearSeats} target={at} name={nameOf(seat)} targetName={nameOf(at)} />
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
          class="thinking block rounded-full bg-white/95 px-3 py-1 text-sm font-bold whitespace-nowrap text-slate-600 shadow"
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
            : (SAY_TONES[speaking.kind] ?? 'bg-white text-slate-900') + ' text-sm'}"
        >
          {said(speaking)}
        </span>
      {/key}
    {/if}
  </div>
{/snippet}

<!-- A seat's badge: the same everywhere but for how it looks and whether it turns the camera. -->
{#snippet seatBadge(seat: number, size: "sm" | "md" | "lg")}
  <SeatBadge
    seat={view.seats[seat]}
    label={nameOf(seat)}
    look={lookOf(seat)}
    {size}
    duel={duelOf(seat)}
    mine={view.seats[seat].team === myTeam}
    role={roleOf(seat)}
    ownPie={view.seats[seat].team === (myTeam ?? 0)}
    turn={view.to_act === seat && !busy}
    sena={senaOf(seat)}
    onclick={lookAt(seat)}
  />
{/snippet}

<!-- A face on the phone. Touch your own: the señas (when the game has them). A mate this person
     plays keeps it, switched off, so turning to them changes nothing here. -->
{#snippet phoneFace(seat: number)}
  {@const own = seat === viewer && view.me !== null}
  {#if own || mates.includes(seat)}
    <!-- A div, not a button: the badge is one already. The Señas button is the same, for keys. -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div
      class={own && senasTray ? "cursor-pointer" : ""}
      role="presentation"
      data-testid="sena-trigger"
      onclick={() => own && senasTray && (sheet = "senas")}
    >
      <div class="pointer-events-none">{@render seatBadge(seat, "sm")}</div>
    </div>
  {:else}
    {@render seatBadge(seat, "sm")}
  {/if}
{/snippet}

<!-- The played cards, one pile per column: the far player's stack, then the near one's, and
     the mazo in the dealer's. -->
{#snippet piles()}
  {#each far as top, col (col)}
    {@const bottom = near[col]}
    <div class="pile">
      {#if top !== null}{@render stack(top, "far", col)}{/if}
      {#if bottom !== null}{@render stack(bottom, bottom === viewer ? "me" : "near", col)}{/if}
      {#if !mobile}{@render pileMazo(top, bottom, col)}{/if}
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

<!-- What is going on, in words: hidden on your move (the hand is bright instead of dimmed),
     its room kept so the table doesn't move. -->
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

<!-- The phone: a vertical table played by touch, filling the screen, in layers (see .layer).
     The board fills the whole screen: rivals across on top, the felt with the played cards, the
     viewer's side below. The controls float over it: the bar and what is sung on top, the dock
     at the bottom (the hand, the prompt, the answers). The board keeps its players and cards
     clear of them by their measured size (--hud-top, --hud-bottom); the felt itself runs under
     them. Panels slide over everything; every one is always there. -->
{#snippet phoneTable()}
  <div
    class="scene phone fixed inset-0 z-50 overflow-clip select-none"
    data-testid="scene"
    data-layout="mobile"
    data-cols={cols}
    style="--pace: {pace}; --hud-top: {hudTop}px; --hud-bottom: {hudBottom}px"
  >
    <!-- the board -->
    <div class="layer layer-board" data-testid="board">
      <!-- the table: swipe sideways to turn to another player -->
      <div
        bind:this={camera}
        class="felt-room relative flex size-full touch-none flex-col pt-[var(--hud-top)] pb-[var(--hud-bottom)]"
        role="presentation"
        data-testid="phone-table"
        data-focus={focus}
        onpointerdown={(e) => {
          // Only from the middle of the screen: its edges belong to the phone's own gestures.
          if (inSwipeZone(e.clientX, e.clientY, window.innerWidth, window.innerHeight))
            swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onpointerup={tableUp}
        onpointercancel={() => (swipe = null)}
      >
        <!-- the felt: the whole screen, under the controls too -->
        <div class="felt absolute inset-x-[3%] inset-y-1 rounded-[2rem]"></div>
        <!-- the players across -->
        <div class="relative z-10 grid shrink-0" style={gridCols}>
          {#each far as top, col (col)}
            {#if top === null}<div></div>{:else}
              {@const ts = view.seats[top]}
              <div class="flex min-w-0 justify-center pt-1">
                <div class="relative flex flex-col items-center" data-testid="seat-{top}">
                  {@render bubble(top, "over")}
                  {@render phoneFace(top)}
                  {@render gaze(top)}
                  <!-- No hand here: the cards played say how many are left. A card shown floats
                       under the face, off the played cards' room. -->
                  {@render seatMazo(top, col)}
                  <div class="absolute top-full left-1/2 flex -translate-x-1/2 gap-1">
                    {#each ts.shown as c, i (cardKeys(ts.shown)[i])}
                      <PlayingCard
                        number={c.number}
                        suit={c.suit as Suit}
                        class="w-[var(--back)]"
                      />
                    {/each}
                  </div>
                </div>
              </div>
            {/if}
          {/each}
        </div>

        <!-- the played cards, on the felt -->
        <div
          class="stacks relative grid min-h-0 flex-1 py-1.5"
          style="{gridCols}; --card: {played.card}px; --shift: {played.shift}px; --air: {played.margin}px; --dx: {STACK_DX}; --dy: {STACK_DY}; --spread: {SPREAD}"
          bind:clientWidth={stacksWidth}
          bind:clientHeight={stacksHeight}
        >
          {@render piles()}
        </div>

        <!-- the viewer's side -->
        <div class="relative z-10 grid shrink-0 items-end pt-2.5 pb-3" style={gridCols}>
          {#each near as bottom, col (col)}
            {#if bottom === null}<div></div>{:else}
              <div class="flex min-w-0 justify-center">
                <div class="relative flex flex-col items-center" data-testid="seat-{bottom}">
                  {@render bubble(bottom, "above")}
                  {@render phoneFace(bottom)}
                  {@render seatMazo(bottom, col)}
                </div>
              </div>
            {/if}
          {/each}
        </div>

        {@render travels()}
        {@render notices()}
      </div>
    </div>

    <!-- the controls, over the board: only their own parts catch the pointer -->
    <div class="layer layer-hud flex flex-col">
      <div class="relative z-[45] flex flex-col" bind:clientHeight={hudTop}>
        <!-- top bar: menu, score, moves. Above the panels' backdrop, so its buttons close what they
             opened; the menu hangs from it, under the notch wherever the bar ends. -->
        <div
          class="hit relative z-[45] flex items-center gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))]"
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
              href={leaveTo}
              class="px-4 py-3 text-left text-base font-semibold text-rose-200 active:bg-white/15"
              role="menuitem">{t("game.leave")}</a
            >
          </div>
        </div>

        <!-- the kind of mano, its rondas and what is sung so far -->
        <div class="relative flex flex-col items-center gap-1 pt-1">
          <div class="flex min-h-5 items-center gap-1.5 text-[0.65rem] font-bold">
            <span
              class="flex items-center rounded-full px-2 py-0.5 {view.hand_kind === 'pica_pica'
                ? 'bg-amber-300/90 text-amber-950'
                : 'bg-white/15 text-white/85'}"
              data-testid="phone-hand-kind"
              {...off(!view.hand_kind)}><HandKindIcon kind={view.hand_kind ?? "redonda"} /></span
            >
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
            <span
              class="rounded-full bg-sky-200/90 px-2 py-0.5 text-sky-950"
              {...off(!table.envido)}>{table.envido?.label ?? ""}</span
            >
            <span
              class="rounded-full bg-amber-300/90 px-2 py-0.5 text-amber-950"
              {...off(!table.truco)}>{table.truco?.label ?? ""}</span
            >
          </div>
        </div>

        <!-- Modo Fiesta: a game option, so its strip is there for the whole game or never -->
        {#if view.party}
          <div class="hit relative flex justify-center px-2 pt-1">
            <PartyHud {view} {busy} {onAct} {nameOf} compact />
          </div>
        {/if}
      </div>

      <!-- the viewer's dock: the hand, what is going on, then the moves in their fixed slots -->
      <div
        class="dock hit mt-auto flex flex-col items-center gap-0.5 px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        bind:clientHeight={hudBottom}
      >
        <!-- a spectator has no hand and no moves: they take no room at all -->
        <!-- (the hand's box ends a bit under its cards: the prompt moves up into that) -->
        <div
          class="hand-room mb-[calc(var(--hand)*-0.15)]"
          data-testid="my-hand"
          class:hidden={view.me === null}
          style="--fan: {nextMate === null ? 0 : fanWidth(Math.max(3, view.my_cards.length), true)}"
        >
          <MyHand
            cards={view.my_cards}
            width="var(--hand)"
            playable={(c) => !busy && canPlay(view, c.number, c.suit)}
            due={handDue}
            onPlay={playCard}
            label={t("game.myHand")}
          />
          {@render mateArrow(previousMate, "previous")}
          {@render mateArrow(nextMate, "next")}
        </div>
        <div class="pointer-events-none relative z-30 flex min-h-5 max-w-full items-center">
          {@render promptLine("py-0.5 text-[0.7rem] leading-snug font-semibold")}
        </div>
        <div class="w-full" class:hidden={view.me === null}>
          <ActionPanel
            actions={panelMoves}
            {onAct}
            tanto={view.my_tanto}
            trucoLevel={view.truco_level}
            {florPending}
            expands={view.mode === "interactive"}
            compact
            senas={senasTray
              ? {
                  face: avatarSrc(
                    view.seats[view.me ?? viewer].character,
                    "sena_02",
                    SPOTS.sena_02[0],
                  ),
                  open: sheet === "senas",
                  onOpen: () => (sheet = "senas"),
                }
              : null}
          />
        </div>
      </div>

      <!-- voice and camera (opt-in): icons only, on the middle right -->
      <div class="hit absolute top-1/2 right-2 z-30 -translate-y-1/2" {...off(view.me === null)}>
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
        class="hit absolute inset-0 z-40 {sheet === 'senas' ? '' : 'bg-black/40'}"
        aria-label={t("help.close")}
        onclick={() => (sheet = null)}
        {...off(!sheet)}
      ></button>
      <!-- the señas: over the hand and the moves, so the viewer's own face stays in view -->
      <div
        class="sheet sheet-up hit absolute inset-x-0 bottom-0 z-50 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        role="dialog"
        aria-label={t("touch.senas")}
        data-testid="sena-sheet"
        data-open={sheet === "senas"}
        {...off(sheet !== "senas")}
      >
        <SenaTray
          character={view.seats[view.me ?? viewer].character}
          can={canSena}
          note={t(
            onlyFaces
              ? "touch.senasAlone"
              : timedSenas
                ? "touch.senasTimed"
                : myMove
                  ? "touch.senasStrict"
                  : "touch.senasWait",
          )}
          onMaking={senaMaking}
          onMade={senaMade}
          onClose={() => (sheet = null)}
        />
      </div>
    </div>

    {#if view.party}<PartyReveal
        revealed={view.party.revealed.map((r) => ({ id: r.id, side: r.team }))}
        sideName={(t) => view.team_names[t]}
        note={lastsText(view.party)}
      />{/if}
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

<!-- The computer: first person at the table, filling the window, in layers (see .layer). The
     board fills the whole window: the players across, the felt with the played cards, the
     viewer's side. The controls float over it: a rail on the left (the bar, the score, Modo
     Fiesta, what is going on) and the dock at the bottom (voice and señas, the hand, the
     moves). The board keeps its players and cards clear of the controls by their measured
     size (--hud-left, --hud-bottom); the felt itself runs under them. Every part keeps its
     place; sizes come from the window (see .scene.desk). -->
{#snippet deskTable()}
  <div
    class="scene desk fixed inset-0 z-50 overflow-clip"
    data-testid="scene"
    data-layout="desktop"
    data-cols={cols}
    style="--pace: {pace}; --hud-left: {hudLeft}px; --hud-bottom: {view.me === null
      ? 0
      : hudBottom}px"
  >
    <!-- the board -->
    <section
      class="stage layer layer-board [perspective:1100px] [perspective-origin:50%_0%]"
      data-testid="board"
    >
      <!-- The play area: the players and their cards, filling the room the controls leave (in
           sane proportions), everything in it sized from it. The camera pans it to the player
           across in focus, and stays still for whoever plays a whole team. -->
      <div class="play">
        <div
          bind:this={camera}
          class="camera relative grid grid-rows-[auto_minmax(0,1fr)_auto]"
          style="--pan: {fixed ? 0 : (cols - 1) / 2 - focusIndex}"
          data-testid="play-area"
          data-focus={focus}
        >
          <!-- the table: the felt under the players and their cards, as wide as they need
               (narrower with fewer players); the floor around it fills a wide window -->
          <div
            data-solid
            class="felt absolute -inset-y-3 inset-x-[calc(var(--side)-2rem)] rounded-[3rem]"
          ></div>
          <!-- the players across, at the far edge -->
          <div class="relative grid px-[var(--side)] pt-1" style={gridCols}>
            {#each far as top, col (col)}
              {#if top === null}<div></div>{:else}
                {@const ts = view.seats[top]}
                <div class="flex min-w-0 justify-center">
                  <div class="relative flex flex-col items-center gap-0.5" data-testid="seat-{top}">
                    {@render bubble(top, "over")}
                    {@render seatBadge(top, !fixed && top === focus ? "lg" : "md")}
                    {@render gaze(top)}
                    <div class="back flex items-start gap-1" data-duel={duelOf(top)}>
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

          <!-- the played cards, each stack in front of its player -->
          <div class="relative min-h-0 px-[var(--side)] py-1">
            <div
              class="stacks relative grid size-full py-1.5"
              style="{gridCols}; --card: {played.card}px; --shift: {played.shift}px; --air: {played.margin}px; --dx: {STACK_DX}; --dy: {STACK_DY}; --spread: {SPREAD}"
              bind:clientWidth={stacksWidth}
              bind:clientHeight={stacksHeight}
            >
              {@render piles()}
            </div>
          </div>

          <!-- the viewer's side, at the near edge (a mirror of the far one), clear of the dock -->
          <div class="relative grid px-[var(--side)] pt-2 pb-1" style={gridCols}>
            {#each near as bottom, col (col)}
              {#if bottom === null}<div></div>{:else}
                {@const bs = view.seats[bottom]}
                <div class="flex min-w-0 justify-center">
                  <div
                    class="relative flex flex-col items-center justify-start gap-0.5"
                    data-testid="seat-{bottom}"
                  >
                    {@render bubble(bottom, "above")}
                    <!-- (whoever plays a whole team keeps every hand here: the row never moves) -->
                    {#if fixed || bottom !== viewer}
                      <div class="back" data-duel={duelOf(bottom)}>
                        <Hand
                          cards={bs.cards_left}
                          width="var(--back-near)"
                          label={t("game.handOf", { name: bs.name })}
                        />
                      </div>
                    {/if}
                    {@render seatBadge(bottom, "md")}
                  </div>
                </div>
              {/if}
            {/each}
          </div>

          {@render travels()}
        </div>
      </div>

      <!-- Nocturna by night, Pochoclo by day: on the floor under the scoreboard -->
      <MascotFloor game="truco" gameId={view.id} over={!!view.result} beside={scoresEl} />

      <!-- between manos: the countdown to the deal -->
      {@render notices()}
    </section>

    <!-- the controls, over the board: only their own parts catch the pointer -->
    <div class="layer layer-hud hud-desk">
      <!-- between its parts it lets the pointer through, to whoever is on the floor -->
      <aside class="rail flex min-h-0 flex-col gap-3 p-3" bind:clientWidth={hudLeft}>
        <!-- the menu, top left as on the phone (opens on hover) -->
        <div class="flex items-start justify-start">
          <div class="hit group relative">
            <span
              class="block rounded-full bg-white/85 p-2 text-slate-700 shadow group-hover:bg-white"
              role="img"
              aria-label={t("game.menu")}
            >
              {@render glyph('<path d="M4 6h16M4 12h16M4 18h16"/>')}
            </span>
            <!-- one see-through panel, its items rows of the same table -->
            <div class="invisible absolute top-full left-0 z-50 pt-2 group-hover:visible">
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
                  href={leaveTo}
                  class="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm font-semibold text-rose-200 hover:bg-white/15"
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

        <!-- the match, and Modo Fiesta's deck and powers under it; they scroll if the window is
           too short for both (from the top: a plain centre would cut it off), never sideways (a
           +N gain or a hover card may poke out) -->
        <div
          bind:this={scoresEl}
          class="scores flex min-h-0 flex-1 flex-col justify-center-safe gap-3 overflow-x-hidden overflow-y-auto"
        >
          <Scoreboard {view} {myTeam} {nameOf} />
          {#if view.party}
            <PartyHud {view} {busy} {onAct} {nameOf} />
          {/if}
        </div>

        <!-- whose move it is ("your turn" needs no words: the hand is bright instead of dimmed) -->
        {@render promptLine("py-2 text-sm font-semibold backdrop-blur")}
      </aside>

      <!-- the viewer's hand, between their voice and señas on the left and the moves on the right -->
      <div
        class="dock grid items-end gap-3 px-4 pt-1 pb-3 {nextMate === null
          ? 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'
          : 'grid-cols-[minmax(0,1fr)_auto_minmax(max-content,1fr)] max-[53rem]:grid-cols-[0_auto_minmax(0,1fr)]'}"
        bind:clientHeight={hudBottom}
        {...off(view.me === null)}
      >
        <div class="hit flex min-w-0 flex-wrap items-end gap-2 justify-self-start">
          <TableInputs {view} {busy} timed={timedSenas} {onAct} {onSena} onMaking={cameraMaking} />
          <!-- the señas as an ability bar (when the game has señas), part of the key hints: Tab
             shows or hides it with the keys (its keys work either way). Whoever plays the whole
             team sees every hand: no bar. -->
          {#if nextMate === null}
            <div {...off(!senaBar)} data-testid="sena-bar-slot">
              <SenaBar
                character={view.seats[view.me ?? viewer].character}
                can={canSena}
                pressing={senaKey}
                keyLabels={senaKeyLabels}
                onMaking={senaMaking}
                onMade={senaMade}
              />
            </div>
          {/if}
        </div>
        <div
          class="hand-room hit"
          data-testid="my-hand"
          style="--fan: {nextMate === null ? 0 : fanWidth(Math.max(3, view.my_cards.length), true)}"
        >
          <MyHand
            cards={view.my_cards}
            width="var(--hand)"
            playable={(c) => !busy && canPlay(view, c.number, c.suit)}
            due={handDue}
            onPlay={playCard}
            keyLabels={cardKeyLabels}
            label={t("game.myHand")}
          />
          {@render mateArrow(previousMate, "previous")}
          {@render mateArrow(nextMate, "next")}
        </div>
        <div class="hit flex min-w-0 justify-end justify-self-end max-[53rem]:w-full">
          <ActionPanel
            actions={panelMoves}
            {onAct}
            tanto={view.my_tanto}
            showKeys={keyHints}
            trucoLevel={view.truco_level}
            {florPending}
            expands={view.mode === "interactive"}
          />
        </div>
      </div>
    </div>

    {#if view.party}<PartyReveal
        revealed={view.party.revealed.map((r) => ({ id: r.id, side: r.team }))}
        sideName={(t) => view.team_names[t]}
        note={lastsText(view.party)}
      />{/if}
    {#if gameOver}
      <GameOver {view} {myTeam} nameOf={(seat) => nameOf(seat)} />
    {/if}
  </div>
{/snippet}

<!-- Playing a whole team: to another player's cards. Dim, unless the move is with them. In a
     duelo there is nowhere to go: the hand is always that of whoever plays it. -->
{#snippet mateArrow(mate: number | null, side: "previous" | "next")}
  {#if mate !== null}
    {@const label = t("game.playAs", { name: CHARACTER_NAMES[view.seats[mate].character] })}
    <button
      type="button"
      class="mate-arrow {side} {view.to_act === mate
        ? 'text-amber-300'
        : 'text-white/40 hover:text-white/90'}"
      aria-label={label}
      title={label}
      data-testid="{side}-mate"
      onclick={() => onMate?.(mate)}
      {...off(!!view.duel)}
    >
      <Icon name={side === "next" ? "chevronRight" : "chevronLeft"} class="size-5" />
    </button>
  {/if}
{/snippet}

{#if mobile}
  {@render phoneTable()}
{:else}
  {@render deskTable()}
{/if}

{#if panel === "howto"}
  <PanelDialog title={t("settings.howto")} onClose={() => (panel = null)}>
    <div class="min-h-0 overflow-y-auto p-4"><HowToPlay rules={view.rules} /></div>
  </PanelDialog>
{:else if panel}
  <SettingsDialog game="truco" tab={panel} onClose={() => (panel = null)} />
{/if}

<style>
  /*
   * Sizes come from the window, never from fixed offsets: each layout sets them once here, as
   * clamp() over the viewport (the scene always fills it), and the parts use them. The table's
   * own size class (data-cols: players along one side) narrows the felt for fewer players.
   */
  /* The scene clips (never `hidden`): the camera's turn can push the felt past the window's
     edge, and a hidden overflow can still be scrolled, by focus or scrollIntoView (the end of
     the partido's panel did), which slid the whole table sideways. */
  /*
   * The table's layers, bottom to top, each positioned over the whole scene with its own
   * z-index: the board (the felt, the players, the played cards and the cards in flight), the
   * controls over it (the rail, the dock, the phone's bars), the panels that open from them
   * (menus, the moves), then whatever takes over the table (Modo Fiesta's reveal, the end of
   * the partido, the phone's turn-upright notice). The board never makes room for the
   * controls: it fills the scene, and keeps its players and cards clear of them by their size.
   */
  .scene {
    --z-board: 0;
    --z-hud: 10;
  }
  .layer {
    position: absolute;
    inset: 0;
  }
  .layer-board {
    z-index: var(--z-board);
    isolation: isolate;
  }
  /* The controls' layer lets the pointer through to the board, but for the controls. */
  .layer-hud {
    z-index: var(--z-hud);
    pointer-events: none;
  }
  .layer-hud .hit {
    pointer-events: auto;
  }
  .hud-desk {
    display: grid;
    grid-template-columns: clamp(13rem, 19dvw, 16rem) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
  }
  .scene.desk {
    --hand: clamp(3.45rem, min(9.5dvw, 13.6dvh), 8.7rem);
    /* The free part of the play area at each side, with fewer players: a share of its width. */
    --side-share: 0;
    --side: calc(var(--side-share) * 100%);
    /* The play area (.play, .camera), worked out here too for what sits on the floor. */
    --play-w: calc(100dvw - var(--hud-left, 0px) - 4rem);
    --play-h: calc(100dvh - var(--hud-bottom, 0px) - 2rem);
    --table-w: min(var(--play-w) - 3rem, var(--play-h) * 1.8);
    /* The floor from the window's edge to the felt's (its rim reaches 2rem past the players). */
    --floor-left: calc(
      var(--hud-left, 0px) + 1.5rem + (var(--play-w) - var(--table-w)) / 2 + var(--side-share) *
        var(--table-w) - 2rem
    );
    /* The scoreboard takes the floor it has, up to about a third of the window's height: less
       the rail's padding, the camera's pan (1.5rem) and a little air. */
    --score-w: max(var(--hud-left, 0px) - 1.5rem, min(var(--floor-left) - 3.25rem, 34dvh, 32rem));
    /* 14.5rem is the plaque at its smallest size on a computer (the rail's 16rem). */
    --score-unit: max(1rem, var(--score-w) / 14.5);
  }
  .scene.desk[data-cols="2"] {
    --side-share: 0.08;
  }
  .scene.desk[data-cols="1"] {
    --side-share: 0.22;
  }
  /* The room the controls leave (right of the rail, above the dock), with the play area in
     its middle. The felt runs under everything; only the players and cards keep clear. */
  .scene.desk .play {
    position: absolute;
    inset: 1.5rem 2.5rem calc(var(--hud-bottom, 0px) + 0.5rem) calc(var(--hud-left, 0px) + 1.5rem);
    container-type: size;
    display: grid;
    place-items: center;
  }
  .scene.desk .camera {
    /* All the room there is, in sane proportions: never wider than 1.8 times its height
       (the players would spread out) nor taller than its width over 1.2. The 3rem are for the
       camera's pan (1.5rem a side), so a turned table keeps its rim inside the window. */
    width: min(100cqw - 3rem, 180cqh);
    height: min(100cqh, 100cqw / 1.2);
    /* Everything on the table grows with it, so a big window gets a big table rather than
       empty felt: the players, their cards, the mazo (and the played cards, playedCardSize). */
    container-type: size;
    --seat-lg: clamp(2.8rem, 13.9cqh, 8rem);
    --seat-md: clamp(2.2rem, 9.9cqh, 5.6rem);
    --back-far: clamp(1.125rem, 4.4cqh, 2.7rem);
    --back-near: clamp(0.9rem, 3.5cqh, 2.25rem);
    --mazo: clamp(2rem, 8cqh, 4.5rem);
    --travel: clamp(1.75rem, 6cqh, 3.5rem);
  }
  .hud-desk .rail {
    grid-column: 1;
    grid-row: 1 / -1;
  }
  /* The scoreboard (and Modo Fiesta under it) may be wider than the rail: over the floor beside
     the table, and in a tall window clear of the dock too, level with the felt's middle. */
  .hud-desk .scores {
    width: var(--score-w);
  }
  .hud-desk .scores > :global(*) {
    pointer-events: auto;
  }
  @media (min-height: 50rem) {
    .hud-desk .scores {
      margin-bottom: max(0px, var(--hud-bottom, 0px) - 6rem);
    }
  }
  .hud-desk .dock {
    grid-column: 2;
    grid-row: 2;
  }
  /* The notices sit in the middle of the felt the players leave free, over the dock's top. */
  .scene.desk .notices {
    top: calc(50% - var(--hud-bottom, 0px) / 2);
  }
  .scene.phone {
    --seat-sm: clamp(2rem, 6.4dvh, 3.2rem);
    --back: clamp(0.875rem, 2.4dvh, 1.125rem);
    --hand: clamp(2.95rem, min(23.8dvw, 9.9dvh), 5.2rem);
    --mazo: clamp(1.5rem, 4dvh, 1.75rem);
    --travel: 1.75rem;
  }

  /* The hand's place. With the arrows to the mates, as wide as a full hand (--fan, in cards)
     and an arrow at each side: they stay where they are as the cards are played. */
  .hand-room {
    --arrow: 2.25rem;
    position: relative;
    display: flex;
    justify-content: center;
    min-width: calc(var(--fan) * var(--hand) + min(var(--fan), 1) * 2 * var(--arrow));
  }
  .scene.phone .hand-room {
    --arrow: 2.75rem;
  }
  .mate-arrow {
    position: absolute;
    top: 50%;
    translate: 0 -50%;
    display: grid;
    place-items: center;
    width: var(--arrow);
    height: 2.75rem;
    transition: color 0.2s ease-out;
  }
  .mate-arrow.previous {
    left: 0;
  }
  .mate-arrow.next {
    right: 0;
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
     so far that the felt leaves the window, and only a notch: a slight turn of the table. Flat on purpose: everything on the table lies in
     the camera's one plane, and with preserve-3d the browser's hit test lost the played cards
     on the side the camera turns away from (the rightmost stacks could not be hovered when
     looking right). */
  .camera {
    transform: translateX(calc(var(--pan, 0) * min(8%, 1.5rem)))
      rotateY(calc(var(--pan, 0) * 1.5deg));
    transition: transform 0.4s ease-out;
  }

  /* The room and the table, in gradients. Only name art that is in static/ui/: a missing image
     is requested again each time a table opens (docs/art-prompts.md §3 has prompts for more). */
  .scene {
    background:
      radial-gradient(ellipse at 50% 35%, rgb(255 214 150 / 0.18), transparent 60%),
      linear-gradient(180deg, var(--panel-dark), #120c08);
  }
  /* A computer's window is wider than the table: around it a wooden floor (the walnut grain
     of the panels, darker) that fades into the dark at the window's edges, so the table
     stands in a room instead of floating on empty space. */
  .scene.desk {
    background: var(--table-void), var(--table-floor);
  }
  .felt {
    background: var(--table-felt-lit);
    border: 14px solid var(--table-rim);
    box-shadow:
      var(--table-felt-shade),
      0 0 0 3px var(--table-rim-edge),
      0 18px 40px rgb(0 0 0 / 0.5);
  }
  /* The phone's players and cards stay on the felt: inside its 3% inset, its 14px rim and 5px
     of padding. (A computer's felt already reaches 18px past them.) */
  .scene.phone .felt-room {
    padding-inline: calc(3% + 14px + 5px);
  }
  .scene.phone .dock {
    background: linear-gradient(0deg, rgb(10 6 3 / 0.85), rgb(10 6 3 / 0.45) 60%, transparent);
  }

  /* A stack spreads out on hover, straight and side by side around its centre, so every card
     played can be read. The stack itself never moves: moving it out from under the pointer
     made the hover flicker on and off. */
  /* Played cards are --card wide (playedCardSize: from the room the felt has, times the
     profile's card size), each --dx, --dy card widths off the one under it. Too big to fit one above the
     other, the far stack moves --shift to the left and the near one to the right. */
  .stack {
    width: calc(var(--card) * (1 + var(--dx) * var(--n)));
    height: calc(var(--card) * (1.5 + 2 * var(--dy)));
  }
  /* A column of the felt: the far stack at its top, the near one at its bottom, each held
     to its edge even when they are big enough to share the height side by side. */
  .pile {
    position: relative;
    display: grid;
    justify-items: center;
    min-height: 0;
    /* The room the cards leave: as much over and under them as between them. */
    padding-block: var(--air, 0px);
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
    translate: calc(0.67 * var(--card) + 0.5rem + 50%) 0;
  }
  .pile-mazo.left {
    translate: calc(-0.67 * var(--card) - 0.5rem - 50%) 0;
  }
  .pile-mazo.corner.far {
    margin-top: 0.5rem;
    translate: calc(50% + 0.5rem) 0;
  }
  .pile-mazo.corner.near {
    margin-bottom: 0.5rem;
    translate: calc(-50% - 0.5rem) 0;
  }
  /* On a phone, the mazo sits beside the dealer's face, level with its middle and clear of the
     mano / pie icon. */
  .seat-mazo {
    position: absolute;
    top: calc(var(--seat-sm) / 2 + 0.25rem);
    translate: 0 -50%;
    width: var(--mazo);
  }
  .seat-mazo.left {
    right: calc(50% + var(--seat-sm) / 2 + 0.75rem);
  }
  .seat-mazo.right {
    left: calc(50% + var(--seat-sm) / 2 + 0.75rem);
  }
  .mazo-label {
    position: absolute;
    bottom: -1rem;
    left: 50%;
    translate: -50% 0;
    font-size: 0.6rem;
    color: rgb(255 255 255 / 0.8);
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
  /* Pica-pica: the cards of whoever isn't in the duelo fade with their face (SeatBadge). A
     stack pointed at, to be read, comes back. */
  .stack,
  .back {
    transition:
      opacity 0.3s,
      filter 0.3s;
  }
  .stack[data-duel="out"]:not(:hover),
  .back[data-duel="out"] {
    opacity: 0.4;
    filter: grayscale(1);
  }
  .played {
    width: var(--card);
    left: calc(var(--i) * var(--card) * var(--dx));
    top: calc(var(--i) * var(--card) * var(--dy));
    transition:
      left 0.2s ease-out,
      top 0.2s ease-out,
      transform 0.2s ease-out;
  }
  .stack:hover .played {
    /* centre the n + 1 cards, a card and a bit apart, on the stack's middle,
       moved in when a card would leave the felt (spreadNudge) */
    left: calc(
      var(--card) * (var(--n) * var(--dx) / 2 + (var(--i) - var(--n) / 2) * var(--spread)) +
        var(--nudge, 0px)
    );
    top: 0;
    transform: none;
  }

  /* A number said in the envido: it pops up, and the best so far turns gold. */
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

  /* The phone's panels (always there, slid in when open). */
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
