// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  apply,
  cardOf,
  deal,
  face,
  finishing,
  isWon,
  tapTarget,
  targetsOf,
  topValue,
  type Card,
  type Move,
  type Options,
  type Source,
  type State,
} from "./game";
import { isStuck } from "./solver";

const DECK: Options = { deck: 40, draw: 1 };
const SUIT = { e: 0, b: 1, o: 2, c: 3 } as const;
/** A card of the deck of 40 from its code, e.g. `10c`. */
export const c = (code: string): Card => {
  const suit = SUIT[code.slice(-1) as keyof typeof SUIT];
  const number = Number(code.slice(0, -1));
  return cardOf(number > 7 ? number - 3 : number - 1, suit);
};
const cs = (codes: string) => codes.split(" ").filter(Boolean).map(c);

/** A position: each column's cards with `|` before the face-up ones; the rest empty. */
function position(columns: string[], rest: Partial<State> = {}): State {
  return {
    options: DECK,
    stock: [],
    waste: [],
    piles: [0, 0, 0, 0],
    columns: Array.from({ length: 7 }, (_, i) => {
      const [down, up] = (columns[i] ?? "|").split("|");
      return { cards: [...cs(down), ...cs(up)], down: cs(down).length };
    }),
    ...rest,
  };
}
const fromColumn = (column: number, index: number): Source => ({ from: "column", column, index });
const toColumn = (source: Source, column: number): Move => ({
  kind: "move",
  source,
  target: { to: "column", column },
});
const toPile = (source: Source): Move => ({ kind: "move", source, target: { to: "pile" } });
const waste: Source = { from: "waste" };

describe("the deal (S1, S2)", () => {
  it.each([
    [40, 12],
    [48, 20],
  ] as const)("lays seven columns and leaves a mazo, with %i cards", (deck, left) => {
    const s = deal({ deck, draw: 1 }, 7);
    expect(s.columns.map((x) => x.cards.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(s.columns.map((x) => x.cards.length - x.down)).toEqual(Array(7).fill(1));
    expect(s.stock).toHaveLength(left);
    const all = [...s.stock, ...s.columns.flatMap((x) => x.cards)];
    expect(new Set(all).size).toBe(deck);
  });

  it("is the same for the same seed only", () => {
    expect(deal(DECK, 1)).toEqual(deal(DECK, 1));
    expect(deal(DECK, 1)).not.toEqual(deal(DECK, 2));
  });

  it("goes from the siete to the sota with 40 cards (S1.2), and through 8 and 9 with 48 (S1.3)", () => {
    expect([6, 7, 8, 9].map((v) => face(cardOf(v, 0), 40).number)).toEqual([7, 10, 11, 12]);
    expect([6, 7, 8, 9].map((v) => face(cardOf(v, 0), 48).number)).toEqual([7, 8, 9, 10]);
    expect([topValue(40), topValue(48)]).toEqual([9, 11]);
  });
});

describe("the columns (S3)", () => {
  it("takes one less of any other suit (S3.1)", () => {
    const s = position(["|7o", "|6c", "|6o", "|5e", "|6b"]);
    expect(apply(s, toColumn(fromColumn(1, 0), 0))?.columns[0].cards).toEqual(cs("7o 6c"));
    expect(apply(s, toColumn(fromColumn(4, 0), 0))).not.toBeNull();
    expect(apply(s, toColumn(fromColumn(2, 0), 0))).toBeNull(); // same suit
    expect(apply(s, toColumn(fromColumn(3, 0), 0))).toBeNull(); // skips one
  });

  it("puts a siete on a sota with 40 cards (S1.2)", () => {
    const s = position(["|10o", "|7c"]);
    expect(apply(s, toColumn(fromColumn(1, 0), 0))).not.toBeNull();
  });

  it("moves a run whole (S3.2) and turns the card left over (S3.3)", () => {
    const s = position(["|7o", "1e 2e|6c 5b"]);
    const next = apply(s, toColumn(fromColumn(1, 2), 0))!;
    expect(next.columns[0]).toEqual({ cards: cs("7o 6c 5b"), down: 0 });
    expect(next.columns[1]).toEqual({ cards: cs("1e 2e"), down: 1 });
    // A face-down card never moves.
    expect(apply(s, toColumn(fromColumn(1, 1), 0))).toBeNull();
  });

  it("gives an empty column only to a rey (S3.4)", () => {
    const s = position(["|", "1e|12o 11c", "|11b"]);
    expect(apply(s, toColumn(fromColumn(1, 1), 0))?.columns[0].cards).toEqual(cs("12o 11c"));
    expect(apply(s, toColumn(fromColumn(2, 0), 0))).toBeNull();
  });

  it("takes a card back from its pila (S3.5)", () => {
    const s = position(["|3c"], { piles: [0, 0, 2, 0] });
    const next = apply(s, toColumn({ from: "pile", suit: SUIT.o }, 0))!;
    expect(next.columns[0].cards).toEqual(cs("3c 2o"));
    expect(next.piles).toEqual([0, 0, 1, 0]);
  });

  it("refuses places and cards that aren't there", () => {
    const s = position(["|7o", "|6c"]);
    for (const move of [
      toColumn(fromColumn(1, 0), 9),
      toColumn(fromColumn(9, 0), 0),
      toColumn(fromColumn(1, 5), 0),
      toColumn(fromColumn(1, Number.NaN), 0),
      toColumn(waste, 0),
      toColumn({ from: "pile", suit: 8 }, 0),
      toColumn(fromColumn(0, 0), 0),
    ])
      expect(apply(s, move)).toBeNull();
  });
});

describe("the pilas (S4)", () => {
  it("go up from the as in one suit", () => {
    const s = position(["|1o", "|2o", "|2c"]);
    const one = apply(s, toPile(fromColumn(0, 0)))!;
    expect(one.piles).toEqual([0, 0, 1, 0]);
    expect(apply(one, toPile(fromColumn(1, 0)))?.piles).toEqual([0, 0, 2, 0]);
    expect(apply(one, toPile(fromColumn(2, 0)))).toBeNull();
  });

  it("take one card at a time, the last one", () => {
    const s = position(["|2c 1o"]);
    expect(apply(s, toPile(fromColumn(0, 0)))).toBeNull();
    expect(apply(s, toPile(fromColumn(0, 1)))).not.toBeNull();
    expect(apply({ ...s, piles: [0, 0, 1, 0] }, toPile({ from: "pile", suit: 2 }))).toBeNull();
  });
});

describe("the mazo and the pozo (S5)", () => {
  const draw = (s: State) => apply(s, { kind: "draw" });

  it("turns one card, and the pozo over once it is empty, in the same order", () => {
    let s = position([], { stock: cs("3o 2o 1o") });
    s = draw(s)!;
    expect(s.waste).toEqual(cs("1o"));
    s = draw(draw(s)!)!;
    expect([s.stock, s.waste]).toEqual([[], cs("1o 2o 3o")]);
    s = draw(s)!;
    expect([s.stock, s.waste]).toEqual([cs("3o 2o 1o"), []]);
  });

  it("turns three, or what is left, and only the last can be played (S5.1, S5.2)", () => {
    const s = position(["|2c"], { options: { deck: 40, draw: 3 }, stock: cs("5e 4b 1b 3o 1o") });
    const one = draw(s)!;
    expect(one.waste).toEqual(cs("1o 3o 1b"));
    expect(targetsOf(one, waste)).toEqual([{ to: "pile" }, { to: "column", column: 0 }]);
    expect(draw(one)!.waste).toEqual(cs("1o 3o 1b 4b 5e"));
  });

  it("has nothing to turn without cards", () => {
    expect(draw(position([]))).toBeNull();
  });
});

describe("a tap (S3.6)", () => {
  it("goes to the pila first, a column next and an empty one last", () => {
    expect(tapTarget(position(["|1o", "|2c"]), fromColumn(0, 0))).toEqual({ to: "pile" });
    expect(tapTarget(position(["|6o", "|", "|7c"]), fromColumn(0, 0))).toEqual({
      to: "column",
      column: 2,
    });
    expect(tapTarget(position(["1e|12o", "|"]), fromColumn(0, 1))).toMatchObject({ column: 1 });
  });

  it("doesn't move a rey from one empty column to another", () => {
    expect(tapTarget(position(["|12o", "|"]), fromColumn(0, 0))).toBeNull();
  });
});

describe("the end (S6)", () => {
  it("is won with the four pilas at the rey (S6.1)", () => {
    expect(isWon(position([], { piles: [10, 10, 10, 10] }))).toBe(true);
    expect(isWon(position(["|12o"], { piles: [10, 10, 9, 10] }))).toBe(false);
    expect(isStuck(position([], { piles: [10, 10, 10, 10] }))).toBe(false);
  });

  it("is stuck when no card has anywhere to go in any turn of the mazo (S6.2)", () => {
    const columns = ["1e|7o", "1b|7c"];
    expect(isStuck(position(columns, { stock: cs("3o 4o") }))).toBe(true);
    expect(isStuck(position(columns, { stock: cs("3o 6e 4o") }))).toBe(false);
    // Three at a time the 6 is never the last one shown.
    const three = { options: { deck: 40, draw: 3 } as Options, stock: cs("3o 6e 4o") };
    expect(isStuck(position(columns, three))).toBe(true);
  });

  it("is stuck when the only moves take the same card back and forth (S6.2)", () => {
    // The 6 can sit on either 7, and neither place uncovers anything.
    const columns = ["1o|7o 6c", "1b|7e"];
    expect(tapTarget(position(columns), fromColumn(0, 2))).toEqual({ to: "column", column: 1 });
    expect(isStuck(position(columns))).toBe(true);
    // Moving it lets the 7 de oros go onto a sota, which turns a card over.
    expect(isStuck(position([...columns, "1c|10b"]))).toBe(false);
  });

  it("finishes by itself once nothing is face down (S6.3)", () => {
    const s = position(["|12o 11c", "|12c 11o"], { piles: [10, 10, 7, 7], stock: cs("10c 10o") });
    const moves = finishing(s)!;
    const end = moves.reduce<State>((at, move) => apply(at, move)!, s);
    expect(isWon(end)).toBe(true);
    expect(finishing(end)).toBeNull();
    expect(finishing(position(["12o|11c"], { piles: [10, 10, 9, 8] }))).toBeNull();
    // Nothing can go up: the way isn't this one.
    expect(finishing(position(["|2c 1o", "|1c 2o"], { stock: cs("4o") }))).toBeNull();
  });
});
