// @vitest-environment node
import { describe, expect, it } from "vitest";
import { build, Observation, observe } from "./bots/index.ts";
import { cardsOf, isMatchPoint, LESSON_BOT, LESSON_TARGET, LESSONS, HANDS } from "./rockLesson.ts";
import { botSpec } from "./roster.ts";
import * as A from "./sim/actions.ts";
import { tally } from "./sim/cards.ts";
import { Duel } from "./sim/duel.ts";
import { Rng } from "./sim/rng.ts";

const rock = build(botSpec(LESSON_BOT)!);
const rng = new Rng(1);
const YOU = 0;
const ROCK = 1;
const name = (action: number) => A.actionName(action, () => "card");

interface End {
  you: number;
  rock: number;
  /** The match stopped for the comic. */
  over: boolean;
  /** The player's moves, the cards by their number in the hand. */
  moves: string;
}

/** Every way a hand can go, from a score: all that the player can do against what he does. */
function ways(n: number, from: readonly [number, number]): End[] {
  const handNo = HANDS[n];
  const cards = [...cardsOf(handNo.you), ...cardsOf(handNo.rock)];
  const allowed = new Set<string>([...handNo.sings, "card", "quiero", "no_quiero"]);
  const ends: End[] = [];
  function go(d: Duel, moves: string) {
    const score = { you: d.liveScore(YOU), rock: d.liveScore(ROCK) };
    const sang = d.trucoPending === YOU && d.envidoPending < 0;
    if (d.finished || isMatchPoint(score.rock, sang)) {
      ends.push({ ...score, over: isMatchPoint(score.rock, sang), moves });
      return;
    }
    if (d.toAct === ROCK) {
      d.apply(rock.act(observe(d, ROCK, new Observation()), rng));
      go(d, moves);
      return;
    }
    const legal: number[] = [];
    const count = d.legal(legal);
    for (const action of legal.slice(0, count)) {
      if (!allowed.has(name(action))) continue;
      const next = new Duel().copyFrom(d);
      next.apply(action);
      go(next, `${moves} ${action < 40 ? cards.indexOf(action) : name(action)}`);
    }
  }
  go(new Duel().deal(cards, n % 2, from[YOU], from[ROCK], LESSON_TARGET), "");
  return ends;
}
/** What each side can win in a hand, from the start: `you-rock`. */
const results = (n: number) =>
  [...new Set(ways(n, [0, 0]).map((e) => `${e.you}-${e.rock}`))].sort();

describe("Rock's lesson", () => {
  it("has six different cards in each hand", () => {
    for (const { you, rock: his } of HANDS)
      expect(new Set([...cardsOf(you), ...cardsOf(his)]).size).toBe(6);
  });

  it("always gets him to match point, and never lets the player win", () => {
    let live = new Set(["0-0"]);
    const last: number[] = [];
    let most = 0;
    for (let n = 0; n < HANDS.length; n++) {
      const next = new Set<string>();
      for (const score of live) {
        const from = score.split("-").map(Number) as [number, number];
        for (const end of ways(n, from)) {
          most = Math.max(most, end.you);
          expect(end.rock, `hand ${n + 1} from ${score}:${end.moves}`).toBeLessThan(LESSON_TARGET);
          if (end.over) last.push(n + 1);
          else next.add(`${end.you}-${end.rock}`);
        }
      }
      live = next;
    }
    expect([...live]).toEqual([]); // nobody is still playing after the last one
    expect(most).toBeLessThan(LESSON_TARGET);
    expect(Math.min(...last)).toBeGreaterThanOrEqual(LESSONS - 1);
  });

  it("gives each lesson what it says", () => {
    const tallies = HANDS.map(({ you, rock: his }) =>
      [you, his].map((hand) => tally(...(cardsOf(hand) as [number, number, number]))),
    );
    expect(results(0)).toEqual(["0-1"]);
    expect(results(1)).toEqual(["0-1", "1-0"]);
    expect(tallies[2]).toEqual([28, 27]);
    expect(results(2)).toEqual(["0-2", "2-1"]);
    expect(tallies[3]).toEqual([27, 27]);
    expect(results(4)).toEqual(["1-0", "2-0"]);
    expect(results(5)).toEqual(["0-1", "0-2", "0-3"]);
    expect(results(6)).toEqual(["0-1", "0-2", "0-3"]);
    expect(tallies[7]).toEqual([30, 29]);
    const first = ways(1, [0, 0]).find((end) => end.moves === " 0 1");
    expect(first).toMatchObject({ you: 1, rock: 0 }); // the 3 ties his, and the 2 wins
  });

  it("can't be won after the lessons, and he wins something in each", () => {
    for (let n = LESSONS; n < HANDS.length; n++)
      for (const end of ways(n, [0, 0]))
        expect(end.rock, `${n + 1}:${end.moves}`).toBeGreaterThan(0);
  });
});
