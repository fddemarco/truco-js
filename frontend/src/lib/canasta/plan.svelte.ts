/**
 * What this seat is about to do, before it is sent: the cards picked in the hand, and the
 * juegos set aside until they add up to what the side needs to open (T6.5). Cards are kept by
 * their key, since two decks have every card twice.
 */
import { minimum as minimumAt, readLays, total, type Why } from "./rules";
import { cardKeys, sameCard, type CanastaView, type Card, type Lay } from "./types";

interface Aside {
  number: number;
  keys: string[];
}

/** A key without which copy of the card it is. */
const faceOf = (key: string) => key.slice(0, key.lastIndexOf("-"));

/** The hand's cards by face. */
function byFace<T extends { key: string }>(hand: readonly T[]): Map<string, T[]> {
  const faces = new Map<string, T[]>();
  for (const c of hand) faces.set(faceOf(c.key), [...(faces.get(faceOf(c.key)) ?? []), c]);
  return faces;
}

export class Plan {
  /** Keys of the cards picked, in the order they were. */
  picked = $state<string[]>([]);
  #aside = $state<Aside[]>([]);
  #view: () => CanastaView;

  constructor(view: () => CanastaView) {
    this.#view = view;
  }

  readonly hand = $derived.by(() => {
    const cards = this.#view().my_cards as Card[];
    const keys = cardKeys(cards);
    return cards.map((card, i) => ({ card, key: keys[i] }));
  });
  #byKey = $derived(new Map(this.hand.map((c) => [c.key, c.card])));
  #cards = (keys: readonly string[]) =>
    keys.flatMap((k) => {
      const card = this.#byKey.get(k);
      return card ? [card] : [];
    });

  readonly side = $derived.by(() => {
    const view = this.#view();
    const me = view.me;
    return me === null || me === undefined ? null : view.sides[view.seats[me].team];
  });
  readonly opened = $derived(this.side?.opened ?? false);

  /** The juegos set aside. */
  readonly aside = $derived<Lay[]>(
    this.opened ? [] : this.#aside.map((a) => ({ number: a.number, cards: this.#cards(a.keys) })),
  );
  #away = $derived(new Set(this.opened ? [] : this.#aside.flatMap((a) => a.keys)));
  /** The cards still in the hand, those set aside left out. */
  readonly loose = $derived(this.hand.filter((c) => !this.#away.has(c.key)));
  readonly selected = $derived(this.#cards(this.picked));

  #melds = $derived(
    new Map<number, readonly Card[]>([
      ...(this.side?.melds ?? []).map((m) => [m.number, m.cards as Card[]] as const),
      ...this.aside.map((lay) => [lay.number, lay.cards] as const),
    ]),
  );
  /** What the picked cards would lay down, or why they can't. */
  readonly reading = $derived(readLays(this.selected, this.#melds));

  /** The points set aside plus the ones picked, and what they must reach. */
  readonly points = $derived(
    total(this.aside.flatMap((x) => x.cards)) + (this.reading.lays ? total(this.selected) : 0),
  );
  readonly minimum = $derived(this.side?.minimum ?? minimumAt(0));
  readonly enough = $derived(this.opened || this.points >= this.minimum);

  /** Everything that goes down now: the juegos set aside with the picked cards added. */
  readonly lays = $derived.by<Lay[]>(() => {
    const extra = this.reading.lays ?? [];
    const joined = this.aside.map((lay) => ({
      number: lay.number,
      cards: [...lay.cards, ...(extra.find((x) => x.number === lay.number)?.cards ?? [])],
    }));
    return [...joined, ...extra.filter((x) => !this.aside.some((a) => a.number === x.number))];
  });
  /** How many cards laying all that down leaves in the hand. */
  readonly left = $derived(this.hand.length - this.lays.reduce((n, x) => n + x.cards.length, 0));

  readonly why = $derived<Why | null>(this.reading.why);

  isPicked = (key: string) => this.picked.includes(key);

  toggle(key: string): void {
    this.picked = this.isPicked(key) ? this.picked.filter((k) => k !== key) : [...this.picked, key];
  }

  /** Whether the juego of `number` takes the picked cards. */
  takes = (number: number) =>
    this.#melds.has(number) && this.selected.length > 0 && this.onto(number) !== null;

  /** The picked cards as laid down with the comodines on `number`. */
  onto = (number: number): Lay[] | null => {
    if (this.selected.some((c) => c.number !== number && c.number !== 2 && c.suit !== "joker"))
      return null;
    return readLays(this.selected, this.#melds, number).lays;
  };

  /** Puts the picked cards with the juegos set aside. */
  setAside(lays: Lay[] | null = this.reading.lays): void {
    if (!lays) return;
    const free = [...this.picked];
    const next = this.#aside.map((a) => ({ ...a, keys: [...a.keys] }));
    for (const lay of lays) {
      const keys = lay.cards.map((card) => {
        const i = free.findIndex((k) => sameCard(this.#byKey.get(k)!, card));
        return free.splice(i, 1)[0];
      });
      const there = next.find((a) => a.number === lay.number);
      if (there) there.keys.push(...keys);
      else next.push({ number: lay.number, keys });
    }
    this.#aside = next;
    this.picked = [];
  }

  takeBack = (number: number) => {
    this.#aside = this.#aside.filter((a) => a.number !== number);
  };

  #had = new Map<string, number>(); // how many of each card the hand held

  /**
   * After the hand changed: picks and juegos whose cards left it are gone. Two equal cards
   * share a face, so when one of them left, the other isn't taken for it.
   */
  prune(): void {
    const have = byFace(this.hand);
    const free = new Map([...have].map(([face, all]) => [face, all.map((c) => c.key)]));
    const next = (this.opened ? [] : this.#aside).flatMap((a) => {
      const keys = a.keys.flatMap((k) => free.get(faceOf(k))?.shift() ?? []);
      return keys.length === a.keys.length ? [{ number: a.number, keys }] : [];
    });
    if (JSON.stringify(next) !== JSON.stringify(this.#aside)) this.#aside = next;
    const away = new Set(next.flatMap((a) => a.keys));
    const kept = this.picked.filter((k) => {
      const now = have.get(faceOf(k)) ?? [];
      return (
        now.some((c) => c.key === k) &&
        !away.has(k) &&
        now.length >= (this.#had.get(faceOf(k)) ?? 0)
      );
    });
    if (kept.length < this.picked.length) this.picked = kept;
    this.#had = new Map([...have].map(([face, all]) => [face, all.length]));
  }

  clear(): void {
    this.picked = [];
    this.#aside = [];
  }

  /**
   * Taking the pozo with the juegos set aside (T7.5): the pozo's top card with two natural ones
   * of the hand, and the rest as they were. Null when that isn't enough, or there are none.
   */
  readonly takeAside = $derived.by<Lay[] | null>(() => {
    const top = this.#view().pozo_top as Card | null;
    if (!top || !this.aside.length) return null;
    const natural = (c: Card) => c.number === top.number && c.suit !== "joker" && c.number > 3;
    const joined = this.aside.find((x) => x.number === top.number);
    const twins = this.loose.filter((c) => natural(c.card)).map((c) => c.card);
    const first = joined?.cards ?? twins.slice(0, 2);
    if (first.filter(natural).length < 2) return null;
    const lays = [
      { number: top.number, cards: first },
      ...this.aside.filter((x) => x.number !== top.number),
    ];
    return total([top, ...lays.flatMap((x) => x.cards)]) >= this.minimum ? lays : null;
  });
}
