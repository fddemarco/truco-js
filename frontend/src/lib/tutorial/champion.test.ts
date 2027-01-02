// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CHAMPION } from "$lib/bots/roster";
import { DeepBot, DeepNet, DECK, shapeOf, SLOTS } from "$lib/bots/bots/deep";
import { Observation, observe } from "$lib/bots/bots/obs";
import * as A from "$lib/bots/sim/actions";
import { cardId } from "$lib/bots/sim/cards";
import { Duel } from "$lib/bots/sim/duel";
import { CHAMPION_LEVELS } from "./champion";
import { HABITS, SHOWN_HABITS } from "./habits";
import type { Step } from "./levels";
import { acceptValue, bluffBreakEven, breakEven, card, cards, singValue, tally } from "./truco";

type Choice = Extract<Step, { kind: "choice" }>;
const id = (code: string) => {
  const c = card(code);
  return cardId(c.number, c.suit);
};
const SAID: Record<string, number> = {
  envido: A.ENVIDO,
  no_quiero: A.NO_QUIERO,
  truco: A.TRUCO,
};
const MOVE = {
  envido: SLOTS,
  real: SLOTS + 1,
  truco: SLOTS + 3,
  quiero: SLOTS + 4,
  noQuiero: SLOTS + 5,
  deck: DECK,
};

/**
 * The champion's move, a card's code or a call, with `hand` left to play after `moves`
 * ("y:3c r:12b": mine and the rival's, cards or calls), knowing nothing of the rival.
 */
function plays(hand: string, moves = "", scores: [number, number] = [0, 0], opener = "y"): string {
  const steps = moves
    .split(" ")
    .filter(Boolean)
    .map((m) => [m[0], m.slice(2)]);
  const played = (who: string) =>
    steps.filter(([w, m]) => w === who && /^\d/.test(m)).map(([, m]) => id(m));
  const mine = [...hand.split(" ").map(id), ...played("y")];
  // The bot doesn't see the rival's other cards: any will do.
  const theirs = played("r");
  for (let c = 0; theirs.length < 3; c++)
    if (!mine.includes(c) && !theirs.includes(c)) theirs.push(c);
  const d = new Duel().deal([...mine, ...theirs], opener === "y" ? 0 : 1, ...scores);
  for (const [who, m] of steps) {
    expect(d.toAct, `${who}:${m} out of turn`).toBe(who === "y" ? 0 : 1);
    d.apply(m in SAID ? SAID[m] : id(m));
  }
  expect(d.toAct).toBe(0);
  const params = CHAMPION.spec.params!;
  const bot = new DeepBot(DeepNet.parse(shapeOf(params), String(params.weights)));
  bot.think(observe(d, 0, new Observation()));
  const best = bot.best();
  if (best < SLOTS) return hand.split(" ").find((c) => id(c) === bot.slots[best])!;
  return Object.entries(MOVE).find(([, move]) => move === best)?.[0] ?? String(best);
}

/** The lessons' positions, by hand: the moves before it, the scores, and what each option means. */
const POSITIONS: Record<
  string,
  { opener?: "y" | "r"; moves?: string; scores?: [number, number][]; options?: string[] }
> = {
  "1e 12b 5o": { scores: [[0, 0], [12, 9], [9, 14], [20, 18]] }, // prettier-ignore
  "3e 12b 11o": { scores: [[0, 0], [12, 9], [9, 14], [20, 18]] }, // prettier-ignore
  "1e 11c 4b": { opener: "r", moves: "r:12o" },
  "7e 3c 5o": { opener: "r", moves: "r:3o" },
  "1e 4b": { opener: "r", moves: "r:11b y:3c", options: ["4b", "1e", "truco"] },
  "1b 3o": { opener: "r", moves: "r:10b y:12c", options: ["3o", "1b", "truco"] },
  "5b": { opener: "r", moves: "r:11o y:3c y:10b r:2e r:12c", options: ["5b", "deck", "truco"] },
  "11e 5b 4o": { options: ["11e", "deck", "truco"] },
  "7c 4c 11e": {
    opener: "r",
    moves: "r:truco",
    scores: [[12, 9]],
    options: ["quiero", "noQuiero", "envido"],
  },
  "6b 1b 12c": { opener: "r", moves: "r:10e", options: ["card", "envido", "real"] },
};

describe("champion lessons: the bot makes the moves they teach", () => {
  const questions = CHAMPION_LEVELS.flatMap((l) => l.steps).filter(
    (s): s is Choice => s.kind === "choice" && !!s.hand,
  );

  it("has a position for every question with a hand", () => {
    expect(questions.map((q) => q.hand).sort()).toEqual(Object.keys(POSITIONS).sort());
  });

  it.each(questions.map((q) => [q.hand!, q] as const))("%s", (hand, q) => {
    const { opener, moves, scores = [[0, 0]], options } = POSITIONS[hand];
    const right = q.cardOptions ? q.cardOptions.split(" ")[q.answer] : options![q.answer];
    for (const score of scores) expect(plays(hand, moves, score, opener)).toBe(right);
    // The card the lesson shows is the one the position has on the table.
    if (q.table) expect(moves!.split(" ").at(-1)).toBe(`r:${q.table[0][1]}`);
  });

  it("accepts the truco with a 3 and a face card, not with a 3 and two low cards", () => {
    const refused = "r:envido y:no_quiero r:truco";
    expect(plays("3o 12b 4c", refused, [0, 0], "r")).toBe("quiero");
    expect(plays("3o 5b 4c", refused, [0, 0], "r")).toBe("noQuiero");
  });
});

describe("champion lessons: what they claim, in the lab's numbers", () => {
  const { worth, rates, rivals } = HABITS;
  const helps = (habit: string, group: "table" | "strong") =>
    worth[habit][group][0] > worth[habit][group][1];
  const hurts = (habit: string, group: "table" | "strong") =>
    worth[habit][group][0] < -worth[habit][group][1];

  it("measured the champion the table offers", () => {
    expect(HABITS.bot).toBe(CHAMPION.key);
  });

  it("every habit shown wins matches against the table's bots, bluffing the most", () => {
    for (const { id: habit } of SHOWN_HABITS) expect(helps(habit, "table"), habit).toBe(true);
    const most = Math.max(...Object.values(worth).map((w) => w.table[0]));
    expect(worth.bluff.table[0]).toBe(most);
  });

  it("exactly three change sign against the stronger bots", () => {
    const turn = SHOWN_HABITS.map((h) => h.id).filter((h) => hurts(h, "strong"));
    expect(turn.sort()).toEqual(["envidoFirst", "fold", "real"]);
    for (const habit of ["bluff", "leadHigh"])
      expect(worth[habit].strong[0]).toBeGreaterThan(worth[habit].table[0]);
  });

  it("does what the text calls usual at least four times in five", () => {
    for (const usual of [
      "hidesTopCard",
      "leadsOnlyCard",
      "leadsMiddle",
      "cheapestWinner",
      "tiesWithTopCard",
      "baits",
      "singsTwoGood",
      "foldsWeak",
      "realAsLast",
      "envidoFirstHigh",
      "lastBluff",
    ])
      expect(rates[usual].share, usual).toBeGreaterThan(0.8);
  });

  it("does what the text says half the time about half the time", () => {
    for (const half of ["envidoFirstLow", "waitsAsHand"])
      expect(Math.abs(rates[half].share - 0.5), half).toBeLessThan(0.1);
  });

  it("reads the rivals as the lessons say", () => {
    const bar = bluffBreakEven(2, 1, 1);
    const seen = Object.entries(rivals).filter(([, r]) => r.refuses.seen >= 30);
    // Only the Calculator calls the last-round bluff often enough, and it is bluffed anyway.
    expect(seen.filter(([, r]) => r.refuses.share < bar).map(([k]) => k)).toEqual(["odds2-pool-1"]);
    expect(rivals["odds2-pool-1"].bluff.share).toBeGreaterThan(0.9);
    const twice = rivals.bluffer.pays.share / rivals["odds2-pool-1"].pays.share;
    expect(twice).toBeGreaterThan(1.8);
    expect(twice).toBeLessThan(2);
  });

  it("does the sums of the bluff right", () => {
    expect(breakEven(2, 1)).toBe(0.25);
    expect(singValue(0.2, 0, 2, 1)).toBeCloseTo(-1.4, 12);
    expect(singValue(0.6, 0, 2, 1)).toBeCloseTo(-0.2, 12);
    expect(acceptValue(0, 1)).toBe(-1);
    expect(tally(cards("7c 4c 11e"))).toBe(31);
    expect(tally(cards("6b 1b 12c"))).toBe(27);
    expect(tally(cards("11e 5b 4o"))).toBe(5);
  });
});
