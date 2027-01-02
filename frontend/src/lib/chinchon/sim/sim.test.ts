// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Match, type Config, type Move } from "./game.ts";
import { arrange, deck, isChinchon, isRun, isGroup, layOff, order } from "./melds.ts";

type Step = [number, "draw" | "discard" | "cut", "stock" | "pile" | null, number | null, number[]];
type Golden = {
  seed: number;
  players: number;
  deck: 40 | 48 | 50;
  limit: number;
  minus_ten: boolean;
  rejoin: boolean;
  winner: number;
  hands: {
    seats: number[];
    dealer: number;
    deck: number[];
    rebuilt: number[] | null;
    steps: Step[];
    cutter: number | null;
    chinchon: boolean;
    points: (number | null)[];
    scores: number[];
    out: number[];
  }[];
};

const golden: Golden[] = readFileSync(new URL("./golden/chinchon.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));

const toMove = ([, kind, source, card]: Step): Move =>
  kind === "draw" ? { kind, source: source! } : { kind, card: card! };
const sorted = (a: readonly number[]) => [...a].sort((x, y) => x - y);

describe("the chinchón sim replays the Python engine's games", () => {
  it("has games of every size and deck", () => {
    expect(new Set(golden.map((g) => g.players))).toEqual(new Set([2, 3, 4]));
    expect(new Set(golden.map((g) => g.deck))).toEqual(new Set([40, 48, 50]));
    expect(golden.some((g) => g.hands.some((h) => h.rebuilt))).toBe(true);
  });

  for (const g of golden) {
    it(`match ${g.seed}: ${g.players} players, ${g.deck} cards`, () => {
      const config: Config = {
        players: g.players,
        deck: g.deck,
        limit: g.limit,
        minusTen: g.minus_ten,
        rejoin: g.rejoin,
      };
      const match = new Match(config, g.hands[0].dealer);
      for (const h of g.hands) {
        expect(sorted(h.deck)).toEqual(sorted(deck(g.deck)));
        const hand = match.deal(h.deck);
        const rebuild = (cards: number[]) => {
          expect(sorted(cards)).toEqual(sorted(h.rebuilt!));
          cards.splice(0, cards.length, ...h.rebuilt!);
        };
        expect(hand.seats).toEqual(h.seats);
        expect(hand.dealer).toBe(h.dealer);
        for (const step of h.steps) {
          const seat = step[0];
          expect(hand.toAct).toBe(seat);
          const legal = hand.legal(seat);
          const cuts = legal.flatMap((m) => (m.kind === "cut" ? [m.card] : []));
          expect(sorted(cuts)).toEqual(step[4]);
          hand.play(seat, toMove(step), rebuild);
        }
        expect(hand.finished).toBe(true);
        expect(hand.rebuilt).toBe(h.rebuilt !== null);
        expect(hand.cutter).toBe(h.cutter ?? -1);
        expect(hand.chinchon).toBe(h.chinchon);
        expect(hand.points).toEqual(h.points);
        match.close();
        expect(match.scores).toEqual(h.scores);
        expect(sorted([...match.out])).toEqual(h.out);
      }
      expect(match.winner).toBe(g.winner);
    });
  }
});

describe("chinchón's melds", () => {
  const n48 = order(48);
  const n40 = order(40);
  // sword 0, club 1, coin 2, cup 3: id = suit * 12 + number - 1.
  const c = (n: number, s: number) => s * 12 + n - 1;

  it("knows a group (C5.3) and a run (C5.2) with one joker at most (C5.4)", () => {
    expect(isGroup([c(5, 0), c(5, 1), c(5, 2)])).toBe(true);
    expect(isGroup([c(5, 0), c(5, 1), 48])).toBe(true);
    expect(isGroup([c(5, 0), 48, 49])).toBe(false);
    expect(isRun([c(3, 2), c(4, 2), c(5, 2)], n48)).toBe(true);
    expect(isRun([c(3, 2), c(5, 2), 48], n48)).toBe(true);
    expect(isRun([c(3, 2), c(4, 1), c(5, 2)], n48)).toBe(false);
  });

  it("runs the 7 into the 10 in the 40-card deck only (C1.2)", () => {
    expect(isRun([c(6, 0), c(7, 0), c(10, 0)], n40)).toBe(true);
    expect(isRun([c(6, 0), c(7, 0), c(10, 0)], n48)).toBe(false);
    expect(isRun([c(11, 0), c(12, 0), 48], n48)).toBe(true); // the joker below
  });

  it("sees a chinchón: seven in a row, no joker (C7.3)", () => {
    const run = [1, 2, 3, 4, 5, 6, 7].map((n) => c(n, 3));
    expect(isChinchon(run, n48)).toBe(true);
    expect(isChinchon([...run.slice(1), 48], n48)).toBe(false);
  });

  it("arranges a hand leaving the fewest points", () => {
    const hand = [c(1, 0), c(2, 0), c(3, 0), c(3, 1), c(3, 2), c(3, 3), 48];
    const a = arrange(hand, n48);
    expect(a.points).toBe(0);
    expect(a.melds.flat().length).toBe(7);
  });

  it("lays a card off on a meld already down, never a joker (C5.4, C6.3)", () => {
    const table = [[c(4, 1), c(5, 1), c(6, 1)]];
    expect(layOff(table, [c(7, 1), c(3, 1), 48], n48)).toEqual([c(7, 1), c(3, 1)]);
    expect(table[0]).toHaveLength(5);
  });
});
