// @vitest-environment node
import { describe, expect, it } from "vitest";
import achievements from "./achievements";
import cheers from "./cheers";
import { flightsOf } from "./flights";
import type { ChinchonBeat } from "./session.svelte";
import type { ChinchonView } from "./types";

const c = (number: number, suit: string) => ({ number, suit });
const beat = (events: object[], view: object = {}) =>
  ({
    id: 4,
    ms: 1000,
    think: 0,
    events,
    view: {
      me: 0,
      my_cards: [c(1, "coin"), c(2, "coin")],
      seats: [
        { seat: 0, cards: 2 },
        { seat: 1, cards: 2 },
      ],
      ...view,
    },
  }) as unknown as ChinchonBeat;
const path = (b: ChinchonBeat) => flightsOf(b)!.cards.map((f) => f.path);

describe("the cards in the air", () => {
  it("come from the stock face down and from the pile face up", () => {
    const stock = beat([{ kind: "draw", seat: 1, source: "stock" }]);
    expect(path(stock)).toEqual([[["stock"], ["seat-1"]]]);
    expect(flightsOf(stock)!.cards[0].card).toBeNull();
    const pile = beat([{ kind: "draw", seat: 0, source: "pile", card: c(7, "cup") }]);
    expect(path(pile)).toEqual([[["card-7-cup", "pile"], ["card-7-cup"]]]);
    expect(flightsOf(pile)!.cards[0].card).toEqual(c(7, "cup"));
  });

  it("show a card drawn from the stock to nobody else, and a cut's face down", () => {
    const mine = beat([{ kind: "draw", seat: 0, source: "stock" }], { drawn: c(3, "coin") });
    expect(path(mine)).toEqual([[["stock"], ["card-3-coin"]]]);
    const [cut] = flightsOf(beat([{ kind: "cut", seat: 1 }]))!.cards;
    expect(cut).toMatchObject({ card: null, path: [["seat-1"], ["pile"]] });
  });

  it("are dealt to everyone, one after another", () => {
    const deal = flightsOf(beat([{ kind: "deal", seat: 1 }]))!;
    expect(deal.cards.map((f) => f.path[1][0])).toEqual(["seat-1", "card-1-coin", "card-2-coin"]);
    expect(deal.cards[2].after).toBeGreaterThan(deal.cards[1].after!);
  });
});

it("cheers a player's cuts, more the better they are", () => {
  const cut = (loose: object[], events: object[] = [], seat = 0) =>
    cheers.level(
      beat([{ kind: "cut", seat }, ...events], { last_hand: { seats: [{ seat, loose }] } }),
      (s) => s === 0,
    );
  expect(cut([c(1, "coin")])).toBe(1);
  expect(cut([])).toBe(2);
  expect(cut([], [{ kind: "chinchon", seat: 0 }])).toBe(3);
  expect(cut([], [], 1)).toBe(0);
  expect(cheers.level(beat([{ kind: "discard", seat: 0 }]), () => true)).toBe(0);
});

describe("the achievements", () => {
  const stats = (seat: number, more = {}) => ({
    seat,
    cuts: 3,
    minus_ten: 1,
    chinchones: 0,
    points: 0,
    ...more,
  });
  const deeds = (more = {}) =>
    achievements.deeds(
      {
        seats: [{ rejoined: false }, { rejoined: true }],
        winner: 0,
        player_stats: [stats(0), stats(1)],
        ...more,
      } as unknown as ChinchonView,
      { seats: [0], bots: {} },
    );

  it("count the win and the cuts of who played here", () => {
    expect(deeds()).toEqual([
      { id: "winner", add: 1 },
      { id: "cutter", add: 3 },
      { id: "minus_ten", add: 1 },
    ]);
  });

  it("know a chinchón, and a win after a rejoin", () => {
    const ids = (more: object) => deeds(more).map((d) => d.id);
    expect(ids({ player_stats: [stats(0, { chinchones: 1 })] })).toContain("chinchon");
    expect(ids({ seats: [{ rejoined: true }] })).toContain("rejoin");
    expect(ids({ seats: [{ rejoined: true }], winner: 1 })).not.toContain("rejoin");
  });

  it("don't count a lesson", () => {
    expect(deeds({ assisted: true })).toEqual([]);
  });
});
