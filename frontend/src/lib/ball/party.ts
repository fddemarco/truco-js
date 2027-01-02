/**
 * Party mode for the cup game (docs/rulebook-ball.md, B7): what can happen in the middle of
 * a shuffle. Like the swaps, every surprise is part of the round and fixed before anything moves
 * (B7.2), so the ball can always be followed.
 */
import type { Rng } from "@games/lab/rng";
import type { IconName } from "$lib/icons";
import type { Step, Swap } from "./game";

export const SURPRISES = ["balls", "colours", "beer", "kick", "extra_cup", "blackout"] as const;
export type SurpriseId = (typeof SURPRISES)[number];

export const SURPRISE_ICONS: Record<SurpriseId, IconName> = {
  balls: "balls",
  colours: "palette",
  beer: "beer",
  kick: "boot",
  extra_cup: "plus",
  blackout: "bulb",
};

/** Something that happens between two swaps. Places are the ones the cups have at that time. */
export type Moment =
  /** The cup at `place` goes, kicked or lifted out, and the row closes. It is always empty. */
  | { kind: "leave"; place: number; kicked: boolean }
  /** The row opens and an empty cup drops in at `place`. */
  | { kind: "join"; place: number }
  /** Every cup changes colour; `colours` are places in the palette, from left to right. */
  | { kind: "paint"; colours: number[] }
  | { kind: "beer" }
  | { kind: "dark"; on: boolean };

/** The surprise a moment belongs to. */
export const surpriseOf = (moment: Moment): SurpriseId =>
  (
    ({
      leave: "kick",
      join: "extra_cup",
      paint: "colours",
      beer: "beer",
      dark: "blackout",
    }) as const
  )[moment.kind];

/** The most cups on the table, with the extra one (B7.3). */
export const MOST_CUPS = 7;
/** The cups' colours; a `paint` moment names them by their place here. */
export const PALETTE = [
  "#e5392f",
  "#f7b512",
  "#2fae55",
  "#35a4e8",
  "#8d52dc",
  "#ff78ae",
  "#ffffff",
  "#20c4b2",
] as const;
/** The balls after the first, which is orange. */
export const EXTRA_BALLS = ["#2f8fe8", "#b9e33f"] as const;
/** The beer makes the cups slide faster (B7.3). */
export const SLIPPERY = 1.25;

export const ballsIn = (cups: number): number => (cups >= 6 ? 3 : 2);

/** The surprises of a round: none in the first, then one, two from the 6th and three from the 11th (B7.1). */
export const surprisesIn = (round: number): number =>
  round === 0 ? 0 : Math.min(3, 1 + Math.floor(round / 5));

/** Whether a surprise can come with the others already drawn. */
function fits(id: SurpriseId, drawn: readonly SurpriseId[], cups: number): boolean {
  if (drawn.includes(id)) return false;
  if (id === "extra_cup") return cups < MOST_CUPS;
  // Three cups, two balls and a kick would leave a ball in every cup.
  const crowded = (other: SurpriseId) => cups === 3 && drawn.includes(other);
  return !(id === "kick" && crowded("balls")) && !(id === "balls" && crowded("kick"));
}

/** A new deck: one of each surprise this table can have. */
export function shuffled(cups: number, rng: Rng): SurpriseId[] {
  const deck = SURPRISES.filter((id) => fits(id, [], cups));
  const order = deck.map((_, i) => i);
  rng.shuffle(order);
  return order.map((i) => deck[i]);
}

/** Draws from the top of the deck; what doesn't fit stays in it. A spent deck is dealt again (B7.1). */
export function draw(
  deck: readonly SurpriseId[],
  count: number,
  cups: number,
  rng: Rng,
): { drawn: SurpriseId[]; deck: SurpriseId[] } {
  const drawn: SurpriseId[] = [];
  let left = [...deck];
  while (drawn.length < count) {
    const next = left.findIndex((id) => fits(id, drawn, cups));
    if (next < 0) left = [...left, ...shuffled(cups, rng)];
    else drawn.push(...left.splice(next, 1));
  }
  return { drawn, deck: left };
}

// --- following ----------------------------------------------------------------------------

/** Where the cup at `place` is after a moment; null if it is the one that goes. */
export function movedBy(place: number, moment: Moment | undefined): number | null {
  if (moment?.kind === "leave")
    return place === moment.place ? null : place - (place > moment.place ? 1 : 0);
  if (moment?.kind === "join") return place + (place >= moment.place ? 1 : 0);
  return place;
}

/** How many cups there are after a moment. */
export const sizeAfter = (cups: number, moment: Moment | undefined): number =>
  cups + (moment?.kind === "join" ? 1 : moment?.kind === "leave" ? -1 : 0);

/** A moment undone, for the rewind; null for what doesn't move a cup. */
export function undone(moment: Moment | undefined): Moment | null {
  if (moment?.kind === "leave") return { kind: "join", place: moment.place };
  if (moment?.kind === "join") return { kind: "leave", place: moment.place, kicked: false };
  return null;
}

// --- putting them in a shuffle ------------------------------------------------------------

/** Which surprises come before the swap number `i` of `count` (`i` = `count` is after the last). */
export function scheduled(
  drawn: readonly SurpriseId[],
  cups: number,
  count: number,
): (i: number) => SurpriseId[] {
  const at = (part: number) => Math.max(1, Math.round(count * part));
  // A kick that would leave two cups waits for the last swap: two cups are no shuffle.
  const row = cups + (drawn.includes("extra_cup") ? 1 : 0);
  const when: Record<SurpriseId, number[]> = {
    balls: [],
    blackout: [at(0.2), count],
    extra_cup: [at(0.3)],
    colours: [0, at(0.35), at(0.7)],
    beer: [at(0.45)],
    kick: [row > 3 ? at(0.6) : count],
  };
  const order: SurpriseId[] = ["extra_cup", "colours", "beer", "kick", "blackout"];
  return (i) => order.filter((id) => drawn.includes(id) && when[id].includes(i));
}

/** The row as the shuffle goes on: what a surprise needs to know to fall fairly. */
export class Row {
  size: number;
  /** The places of the balls' cups, the first ball first. */
  balls: number[];
  /** The cups' colours by place, once they are painted. */
  private coats: number[] | null = null;
  private dark = false;

  constructor(size: number, balls: readonly number[]) {
    this.size = size;
    this.balls = [...balls];
  }

  /** What `id` does to this row. */
  moment(id: SurpriseId, rng: Rng): Moment {
    const places = Array.from({ length: this.size }, (_, i) => i);
    if (id === "extra_cup") return { kind: "join", place: rng.int(this.size + 1) };
    if (id === "kick") {
      const empty = places.filter((p) => !this.balls.includes(p));
      return { kind: "leave", place: empty[rng.int(empty.length)], kicked: true };
    }
    if (id === "colours") {
      const now = this.coats;
      if (!now) {
        const palette = Array.from({ length: PALETTE.length }, (_, i) => i);
        rng.shuffle(palette);
        return { kind: "paint", colours: palette.slice(0, this.size) };
      }
      // Each takes another cup's colour, so following a colour leads to the wrong cup.
      const by = 1 + rng.int(this.size - 1);
      return { kind: "paint", colours: places.map((p) => now[(p + by) % this.size]) };
    }
    if (id === "blackout") return { kind: "dark", on: !this.dark };
    return { kind: "beer" };
  }

  apply({ moment, swaps }: Step): void {
    if (moment?.kind === "paint") this.coats = [...moment.colours];
    if (moment?.kind === "dark") this.dark = moment.on;
    if (moment?.kind === "leave") this.coats?.splice(moment.place, 1);
    if (moment?.kind === "join" && this.coats) {
      const { coats } = this;
      const fresh = Array.from({ length: PALETTE.length }, (_, i) => i).find(
        (c) => !coats.includes(c),
      )!;
      coats.splice(moment.place, 0, fresh);
    }
    this.size = sizeAfter(this.size, moment);
    this.balls = this.balls.map((p) => followed(p, { moment, swaps }));
    for (const { a, b } of swaps)
      if (this.coats) [this.coats[a], this.coats[b]] = [this.coats[b], this.coats[a]];
  }
}

const swapped = (place: number, { a, b }: Swap) => (place === a ? b : place === b ? a : place);

/** Where the cup at `place` is after a step. A cup with a ball never goes, so it always is. */
export function followed(place: number, { moment, swaps }: Pick<Step, "moment" | "swaps">): number {
  const after = movedBy(place, moment);
  if (after === null) throw new Error(`the cup at ${place} is gone`);
  return swaps.reduce(swapped, after);
}
