/**
 * What every game with its engine in TypeScript shares at the table: the seats and their tokens,
 * who is around, the steps that the page plays out, and the table's own clock between hands.
 * A game extends `TableGame` and supplies its rules. The backend has the same for the games that are
 * still in Python (`app/games/platform.py`), and both answer the same JSON.
 *
 * Only the tables of this device are here. So nobody waits for a player who left, and there are no
 * rooms.
 */
import type { EndView, GameEvent, Marker, Schemas } from "$lib/api/client";
import { readCharacter, wearerOf, CHARACTERS, type Character } from "../../avatar/avatar.ts";
import type { TableSeatView, TableView } from "$lib/table/types";
import { choice, luck } from "./luck.ts";

const MAX_STEPS = 300;
const MAX_BOT_MOVES = 500;
const ONLINE_MS = 20_000;

/** What was asked can't be done, with the status that says why. */
export class GameError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
export const forbidden = (message: string) => new GameError(message, 403);
export const notFound = (message: string) => new GameError(message, 404);
export const conflict = (message: string) => new GameError(message, 409);
/** A request that no table can be made from, or that is missing something. */
export const invalid = (message: string) => new GameError(message, 422);

export interface Seat<Bot> {
  kind: "human" | "bot";
  name: string;
  character: Character;
  marker: Marker | null;
  /** How the engine's own bot plays. */
  bot: Bot | null;
  /** A bot that plays from the page (`lib/bots`), by its name, with this seat's token. */
  client_bot: string | null;
  token: string | null;
  last_seen_ms: number;
  /** The player across that this person's camera is on, as their last request said. */
  look: number | null;
}

type Event = Required<GameEvent>;
export interface Step<V> {
  index: number;
  /** Who moved; null for a deal or the start. */
  seat: number | null;
  events: Event[];
  /** The table right after it as each person saw it, and a spectator (null). */
  views: Map<number | null, V>;
}

/** The fields that every view has, and that the platform fills. */
export type SharedView = Omit<TableView, "seats"> & {
  ended: EndView | null;
  deal_at: number | null;
  lobby_until: number | null;
  to_act: number | null;
  seats: (TableSeatView & { forfeit_at: number | null })[];
};

const NO_EVENT: Omit<Event, "kind"> = {
  seat: null,
  card: null,
  cards: null,
  source: null,
  number: null,
  points: null,
  upheld: null,
  stakes: null,
  tallies: null,
  words: null,
  hand_kind: null,
  target: null,
  team: null,
};

export abstract class TableGame<V extends SharedView, Bot> {
  abstract readonly game: string;
  readonly host_token: string;
  version = 0;
  started = false;
  /** Epoch ms when the table deals the next hand. */
  dealAt: number | null = null;
  /** Set once it ended before its rules ended it: nothing moves after. */
  ended: EndView | null = null;
  events: Event[] = [];
  steps: Step<V>[] = [];
  /** The steps of the last deal and of the one before. */
  private deals: number[] = [];
  private nextStep = 0;
  protected stepEvents: Event[] = [];

  readonly id: string;
  readonly seats: Seat<Bot>[];
  readonly speed: NonNullable<Schemas["GameOptions"]["speed"]>;

  constructor(id: string, seats: Seat<Bot>[], speed: NonNullable<Schemas["GameOptions"]["speed"]>) {
    this.id = id;
    this.seats = seats;
    this.speed = speed;
    if (seats.every((s) => s.kind === "bot")) throw invalid("at least one seat must be human");
    for (const s of seats) if (s.client_bot !== null) s.token = luck.token(16);
    this.host_token = luck.token(16);
  }

  // --- what each game says ----------------------------------------------------------------

  /** The whole game is over, by its rules or `ended`. */
  abstract get finished(): boolean;
  /** Between hands: the next one is to be dealt. */
  protected abstract get canDeal(): boolean;
  protected abstract get dealWait(): number;
  protected abstract deal(): void;
  /** The table as `me` sees it now (null: a spectator). */
  protected abstract buildView(me: number | null, look: number | null, now: number): V;
  /** The same, as it is kept in a step. */
  protected stepView(me: number | null, now: number): V {
    return this.buildView(me, null, now);
  }
  /** Puts in `view` the steps that it carries. */
  protected abstract addSteps(view: V, me: number | null, since: number | null): void;
  /** The seat of a bot of the engine whose turn it is. */
  protected abstract botToAct(): number | null;
  /** It moves; false if it couldn't. */
  protected abstract botMove(seat: number): boolean;
  /** Who `seat` plays for: its team, or itself. */
  protected sideOf(seat: number): number {
    return seat;
  }
  /** Still in the game. */
  protected isPlaying(_seat: number): boolean {
    return true;
  }
  /** The state in words, for a bug report. */
  abstract describe(): string;

  // --- requests -----------------------------------------------------------------------------

  join(seat: number, name: string, character: unknown): string {
    const target = this.seats[seat];
    if (target?.kind !== "human" || target.token !== null)
      throw conflict(`seat ${seat} is not open`);
    target.token = luck.token(16);
    target.last_seen_ms = luck.now();
    target.name = name.trim() || target.name;
    const wanted = readCharacter(character);
    if (wanted && !this.seats.some((s) => s !== target && s.character === wanted))
      target.character = wanted;
    this.log("joined", { seat });
    if (!this.started && this.seats.every((s) => s.kind === "bot" || s.token !== null)) {
      this.started = true;
      this.log("started");
      this.commit(null); // the table before the first deal
    }
    this.touch();
    return target.token;
  }

  /** Deals, if the wait is over. */
  tick(now: number): void {
    if (this.ended || this.dealAt === null || now < this.dealAt) return;
    this.dealAt = null;
    if (!this.canDeal) return;
    this.deal();
    this.touch();
  }

  view(token: string | null, look: number | null, since: number | null): V {
    return this.show(token ? this.seen(token, look) : null, look, since);
  }

  /** The host frees a seat whose player lost their token: anybody can take it again. */
  resetSeat(host: string, seat: number): V {
    this.checkHost(host);
    const target = this.seats[seat];
    if (target?.kind !== "human" || target.token === null)
      throw conflict(`seat ${seat} is not taken`);
    target.token = null;
    target.last_seen_ms = 0;
    this.log("seat_reset", { seat });
    this.touch();
    return this.show(null, null, null);
  }

  forfeit(token: string): V {
    const seat = this.seen(token);
    this.checkUnfinished();
    if (this.seats[seat].kind !== "human") throw forbidden("only a player can forfeit");
    if (!this.isPlaying(seat)) throw new GameError("you are out of the game already");
    this.endNow("forfeit", seat);
    return this.show(seat, null, null);
  }

  /** The host ends it for everyone, and nobody wins. */
  end(host: string): V {
    this.checkHost(host);
    this.checkUnfinished();
    this.endNow("host", null);
    return this.show(null, null, null);
  }

  /** What tells whether a request changed anything. */
  get mark(): string {
    return `${this.version} ${this.nextStep}`;
  }

  /** Drops the steps that no view needs: the ones before the deal before the last. */
  dropOldSteps(): void {
    const [before, last] = this.deals;
    if (last !== undefined) this.steps = this.steps.filter((s) => s.index >= before - 1);
  }

  // --- for the games ------------------------------------------------------------------------

  protected log(event: string, fields: Record<string, unknown> = {}, level?: "warn" | "error") {
    luck.log(level ?? "info", `game.${event}`, { game_id: this.id, ...fields });
  }

  protected seatOf(token: string): number {
    const seat = this.seats.findIndex((s) => s.token === token);
    if (seat < 0) throw forbidden("unknown seat token");
    return seat;
  }

  /** The seat of a request, which is around by making it. */
  protected seen(token: string, _look: number | null = null): number {
    const seat = this.seatOf(token);
    this.seats[seat].last_seen_ms = luck.now();
    return seat;
  }

  protected isOnline(seat: Seat<Bot>, now: number): boolean {
    return seat.kind === "bot" || (seat.token !== null && now - seat.last_seen_ms < ONLINE_MS);
  }

  /** A game that its rules finished may still take some moves, and decides those itself. */
  protected checkRunning(): void {
    if (!this.started) throw new GameError("waiting for players");
    if (this.ended) throw new GameError("the game is over");
  }

  private checkUnfinished(): void {
    this.checkRunning();
    if (this.finished) throw new GameError("the game is over");
  }

  private checkHost(token: string): void {
    if (token !== this.host_token) throw forbidden("unknown host token");
  }

  /** The side of `seat` loses. The other one wins, when there is only one. */
  private endNow(reason: EndView["reason"], seat: number | null): void {
    const rivals =
      seat === null
        ? []
        : this.seats
            .map((_, i) => i)
            .filter((i) => this.isPlaying(i) && this.sideOf(i) !== this.sideOf(seat));
    const winners = new Set(rivals.map((i) => this.sideOf(i))).size === 1 ? rivals : [];
    this.ended = { reason, seat, winners };
    this.log("ended", { reason, seat, winners });
    this.touch();
  }

  /**
   * The steps after `since`. Without it (somebody arrives) and while a hand is played, the hand's
   * since their last move or the deal, and the table before them, so what they missed plays out.
   */
  protected stepsSince(
    me: number | null,
    since: number | null,
    inHand: boolean,
  ): { steps: Step<V>[]; base: V | null } {
    const { steps } = this;
    if (since !== null) return { steps: steps.filter((s) => s.index > since), base: null };
    const nothing = { steps: [], base: null };
    const deal = steps.findLastIndex((s) => s.events.some((e) => e.kind === "deal"));
    if (!inHand || deal < 0) return nothing;
    const mine = me === null ? -1 : steps.findLastIndex((s) => s.seat === me);
    const start = mine > deal ? mine + 1 : deal;
    if (start === 0 || start >= steps.length) return nothing;
    return { steps: steps.slice(start), base: steps[start - 1].views.get(me) ?? null };
  }

  protected show(me: number | null, look: number | null, since: number | null): V {
    const view = this.buildView(me, look, luck.now());
    if (this.ended) {
      view.ended = this.ended;
      view.to_act = null;
    }
    view.step = this.nextStep - 1;
    // The steps keep what people saw: a bot of the page gets the table as it is now.
    if (me === null || this.seats[me].kind === "human") this.addSteps(view, me, since);
    return view;
  }

  /** Something changed. Between hands, the next deal is set for after the wait. */
  protected touch(): void {
    this.version += 1;
    if (this.ended || !this.canDeal) this.dealAt = null;
    else this.dealAt ??= luck.now() + this.dealWait;
  }

  /** Closes a step: what happened since the last one, and the table as everyone sees it now. */
  protected commit(seat: number | null): void {
    const now = luck.now();
    const people = this.seats.flatMap((s, i) => (s.kind === "human" ? [i] : []));
    const views = new Map([null, ...people].map((me) => [me, this.stepView(me, now)]));
    const index = this.nextStep++;
    this.steps.push({ index, seat, events: this.stepEvents, views });
    if (this.stepEvents.some((e) => e.kind === "deal"))
      this.deals = [...this.deals, index].slice(-2);
    this.stepEvents = [];
    this.steps.splice(0, this.steps.length - MAX_STEPS);
  }

  /** Something that happened, for the table's log (its last `keep`) and for the next step. */
  protected happened(event: Partial<Event> & Pick<Event, "kind">, keep: number): Event {
    const whole = { ...NO_EVENT, ...event };
    this.events.push(whole);
    this.stepEvents.push(whole);
    this.events.splice(0, this.events.length - keep);
    return whole;
  }

  /** The engine's bots play, one after another, until somebody else is to move. */
  protected runBots(): void {
    for (let i = 0; i < MAX_BOT_MOVES; i++) {
      const seat = this.botToAct();
      if (seat === null || !this.botMove(seat)) return;
    }
    this.log("bot_loop_cap", { moves: MAX_BOT_MOVES }, "error");
  }
}

/**
 * Nobody looks like anybody else. The ones asked for are kept in seat order, and the rest draw one
 * that everybody has and that nobody wears, in whatever clothes.
 */
export function assignCharacters(wanted: unknown[]): Character[] {
  const taken = new Set<Character>();
  const kept = wanted.map((value) => {
    if (value === null || value === undefined) return null;
    const character = readCharacter(value);
    if (!character) throw invalid(`nobody is called ${String(value)}`);
    if (taken.has(character)) return null;
    taken.add(character);
    return character;
  });
  return kept.map((character) => {
    if (character) return character;
    const wearers = new Set([...taken].map((c) => wearerOf(c)));
    const drawn = choice(
      luck.rng,
      CHARACTERS.filter((c) => !wearers.has(c)),
    );
    taken.add(drawn);
    return drawn;
  });
}
