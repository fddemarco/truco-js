// @vitest-environment node
import { describe, expect, it } from "vitest";
import achievements from "./achievements";
import cheers from "./cheers";
import { flightsOf } from "./flights";
import { beatsOf, READING, type EscobaBeat } from "./session.svelte";
import type { EscobaStepView, EscobaView } from "./types";

const c = (number: number, suit: string) => ({ number, suit });
const SEVEN = c(7, "coin");
const play = (card: object, cards: object[], escoba = false, seat = 0) => [
  { kind: "play", seat, card, cards },
  ...(escoba ? [{ kind: "escoba", seat }] : []),
];
const beat = (events: object[], my_cards: object[] = []) =>
  ({
    id: 4,
    ms: 1000,
    think: 200,
    events,
    view: { my_cards, seats: [{ team: 0 }, { team: 1 }] },
  }) as unknown as EscobaBeat;

describe("the cards in the air", () => {
  it("go to what they lift, and then all to the pile", () => {
    const flights = flightsOf(beat(play(c(5, "cup"), [c(10, "club")], false, 1)), [])!;
    expect(flights.cards.map((f) => f.path)).toEqual([
      [
        ["card-5-cup", "seat-1"],
        ["card-10-club", "felt"],
        ["pile-1", "seat-1"],
      ],
      [["card-10-club"], ["card-10-club"], ["pile-1", "seat-1"]],
    ]);
    expect(flights.ms).toBeLessThan(800);
  });

  it("go to the felt when they lift nothing", () => {
    const [flight] = flightsOf(beat(play(c(5, "cup"), [])), [])!.cards;
    expect(flight.path).toEqual([
      ["card-5-cup", "seat-0"],
      ["card-5-cup", "felt"],
    ]);
  });

  it("are dealt one after another, and only the new ones", () => {
    const deal = beat([{ kind: "deal", seat: 1, cards: [c(1, "coin")] }], [SEVEN, c(2, "coin")]);
    const { cards } = flightsOf(deal, [SEVEN])!;
    expect(cards.map((f) => [f.id, f.after])).toEqual([
      ["2-coin", 0],
      ["1-coin", 0.07],
    ]);
  });
});

it("cheers a player's seven of coins and escobas, never a rival's", () => {
  const level = (events: object[]) => cheers.level(beat(events), (seat) => seat === 0);
  expect(level(play(c(5, "cup"), []))).toBe(0);
  expect(level(play(c(5, "cup"), [c(10, "coin")]))).toBe(0);
  expect(level(play(SEVEN, [c(10, "club")]))).toBe(1);
  expect(level(play(c(5, "cup"), [c(12, "coin")], true))).toBe(1);
  expect(level(play(c(5, "cup"), [c(6, "coin"), c(4, "coin")], true))).toBe(2);
  expect(level(play(SEVEN, [c(10, "club")], true))).toBe(3);
  expect(level(play(SEVEN, [c(10, "club")], true, 1))).toBe(0);
});

describe("the achievements", () => {
  const stats = (seat: number, more = {}) => ({
    seat,
    cards: 50,
    escobas: 2,
    best_escobas: 2,
    sevens: 1,
    ...more,
  });
  const over = (more = {}) =>
    ({
      seats: [{ team: 0 }, { team: 1 }],
      winner: 0,
      player_stats: [stats(0), stats(1)],
      full_hands: [0, 0],
      ...more,
    }) as unknown as EscobaView;
  const deeds = (view: EscobaView) => achievements.deeds(view, { seats: [0], bots: {} });

  it("count the win, the escobas and the sevens de coin of who played here", () => {
    expect(deeds(over())).toEqual([
      { id: "winner", add: 1 },
      { id: "street_sweeper", add: 2 },
      { id: "seven_of_coins", add: 1 },
    ]);
    expect(deeds(over({ winner: 1, player_stats: [stats(0, { escobas: 0, sevens: 0 })] }))).toEqual(
      [],
    );
  });

  it("know four escobas in one hand, and a hand with every point", () => {
    const view = over({ player_stats: [stats(0, { best_escobas: 4 })], full_hands: [1, 0] });
    expect(deeds(view).map((d) => d.id)).toEqual(
      expect.arrayContaining(["four_escobas", "full_count"]),
    );
    expect(deeds(over({ full_hands: [0, 2] })).map((d) => d.id)).not.toContain("full_count");
  });

  it("don't count a lesson", () => {
    expect(deeds(over({ assisted: true }))).toEqual([]);
  });
});

it("leaves the count to be read after a hand, but not at the end of the game", () => {
  const step = {
    index: 1,
    seat: 0,
    events: [...play(SEVEN, []), { kind: "hand_end" }],
    view: { finished: false },
  } as unknown as EscobaStepView;
  const [last, read] = beatsOf(step, 0);
  expect(read).toMatchObject({ kind: READING, events: [] });
  expect(read.ms).toBeGreaterThan(last.ms);
  expect(beatsOf({ ...step, view: { ...step.view, finished: true } }, 0)).toHaveLength(1);
});
