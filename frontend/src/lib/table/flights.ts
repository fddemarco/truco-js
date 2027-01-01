/**
 * The cards in the air at a card table (CardTable): a move says where each card goes from and to,
 * and Flights.svelte draws it there. Places are named in the page with `data-spot`: a shown card is
 * `card-<key>`, and the others are what the game calls them (`seat-1`, `felt`, `mazo`, `pile-0`).
 */

/** A place by its names, the best first: a card that isn't on the table yet is at its player's. */
export type Stop = readonly string[];

export interface Flight {
  /** Its key among the cards in the air. */
  id: string;
  /** What it shows; null face down. */
  card: { number: number; suit: string } | null;
  /** From the first to the last; in between it rests a moment. */
  path: readonly Stop[];
  /** When it leaves, as a part of the whole time: cards dealt go one after another. */
  after?: number;
}

/** What is in the air now: a new `id` starts them. */
export interface Flights {
  id: number;
  ms: number;
  cards: readonly Flight[];
}

export const spotOf = (key: string): string => `card-${key}`;

export interface Spot {
  x: number;
  y: number;
  /** The width of a card there; null where no card lies, as a player's face. */
  width: number | null;
}

/** Every named place of a table, from the middle. */
export function spotsIn(scene: Element): Map<string, Spot> {
  return new Map(
    [...scene.querySelectorAll<HTMLElement>("[data-spot]")].map((el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      const name = el.dataset.spot!;
      const lies = name.startsWith("card-") || "card" in el.dataset;
      return [name, { x: left + width / 2, y: top + height / 2, width: lies ? width : null }];
    }),
  );
}

export const find = (stop: Stop, spots: ReadonlyMap<string, Spot>): Spot | undefined =>
  stop.map((name) => spots.get(name)).find((spot) => spot !== undefined);

const SMALL = 0.55; // a card's size where none lies, next to the other end's
const WIDTH = 64;

/** The keyframes of a flight: all but its last stop are where things were before the move. */
export function keyframes(
  { path, after = 0 }: Flight,
  before: ReadonlyMap<string, Spot>,
  now: ReadonlyMap<string, Spot>,
): { width: number; frames: Keyframe[] } | null {
  const stops = path.map((stop, i) =>
    i === path.length - 1 ? find(stop, now) : find(stop, before),
  );
  if (stops.length < 2 || stops.some((s) => !s)) return null;
  const width = Math.max(...stops.map((s) => s!.width ?? 0)) || WIDTH;
  const at = (s: Spot) =>
    `translate(${s.x}px, ${s.y}px) translate(-50%, -50%) scale(${(s.width ?? width * SMALL) / width})`;
  const frames: Keyframe[] = [];
  const leg = 1 / (stops.length - 1);
  stops.forEach((spot, i) => {
    const transform = at(spot!);
    const offset = after + (1 - after) * i * leg;
    frames.push({ transform, offset, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" });
    // It lies there until half of the next leg is gone by.
    if (i > 0 && i < stops.length - 1)
      frames.push({
        transform,
        offset: offset + (1 - after) * leg * 0.35,
        easing: "cubic-bezier(0.5, 0, 0.4, 1)",
      });
  });
  if (after) frames.unshift({ transform: at(stops[0]!), offset: 0 });
  return { width, frames };
}
