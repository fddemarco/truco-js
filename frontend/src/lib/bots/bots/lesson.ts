/**
 * Rock, when he teaches (`rockLesson.ts`). It is the only bot that knows the player's cards: they
 * are written in the lesson, and it finds the hand by its own. With them it plays each hand so
 * that it wins the ones it can, and never wins more than what is left until match point. It is
 * not for the lab nor for the roster.
 */
import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { NOBODY, TIE, type Duel } from "../sim/duel.ts";
import { cardsOf, LESSON_TARGET, HANDS, type LessonHand } from "../rockLesson.ts";
import { register, type Bot } from "./bot.ts";
import type { Observation } from "./obs.ts";

/** The rounds so far: who won each (0 or 1), or TIE. */
type Rounds = readonly number[];

/** Who wins the hand with these rounds (7.6), or NOBODY while it goes on. */
function winner(rounds: Rounds, opener: number): number {
  for (const seat of [0, 1]) if (rounds.filter((r) => r === seat).length === 2) return seat;
  if (rounds.length < 2 || !rounds.includes(TIE)) return NOBODY;
  const first = rounds.find((r) => r !== TIE);
  return first ?? (rounds.length === 3 ? opener : NOBODY);
}

/** Whether `me` can win the hand whatever the other does, seeing both hands. Cards are ranks, and
 * `led` is the one waiting on the table, if any. */
function wins(
  me: number,
  hands: readonly [number[], number[]],
  rounds: Rounds,
  opens: number,
  led: number | null,
  opener: number,
): boolean {
  const turn = led === null ? opens : 1 - opens;
  const after = (i: number): boolean => {
    const card = hands[turn][i];
    const rest = hands[turn].filter((_, j) => j !== i);
    const left: [number[], number[]] = turn ? [hands[0], rest] : [rest, hands[1]];
    if (led === null) return wins(me, left, rounds, opens, card, opener);
    const won = card === led ? TIE : card > led ? turn : opens;
    const now = [...rounds, won];
    const over = winner(now, opener);
    if (over !== NOBODY) return over === me;
    return wins(me, left, now, won === TIE ? opener : won, null, opener);
  };
  const ways = hands[turn].map((_, i) => i);
  return turn === me ? ways.some(after) : ways.every(after);
}

const sorted = (cards: number[]) => [...cards].sort((a, b) => a - b).join();
const BY_CARDS = new Map(HANDS.map((plan) => [sorted(cardsOf(plan.rock)), plan]));

/** What the cards already played leave in the player's hand. */
function yours(d: Duel, plan: LessonHand, me: number): number[] {
  const gone = new Set<number>();
  for (let i = 0; i < d.rounds * 2 + d.inRound; i++)
    if (d.playedBy[i] !== me) gone.add(d.played[i]);
  return cardsOf(plan.you).filter((card) => !gone.has(card));
}

function card(obs: Observation, plan: LessonHand): number {
  const { d, seat } = obs;
  const left: number[] = [];
  obs.myCards(left);
  left.sort((a, b) => RANK[a] - RANK[b]);
  const rounds = [...d.results.slice(0, d.rounds)];
  const led = d.inRound ? d.played[d.rounds * 2] : null;
  if (plan.leads && !rounds.length && led === null) return cardsOf(plan.leads)[0];
  const ranks = (cards: number[]) => cards.map((c) => RANK[c]);
  const theirs = ranks(yours(d, plan, seat));
  const good = left.filter((mine) => {
    const rest = ranks(left.filter((c) => c !== mine));
    const hands = (cards: number[]): [number[], number[]] =>
      seat ? [theirs, cards] : [cards, theirs];
    if (led === null) return wins(seat, hands(rest), rounds, seat, RANK[mine], d.opener);
    const won = RANK[mine] === RANK[led] ? TIE : RANK[mine] > RANK[led] ? seat : 1 - seat;
    const now = [...rounds, won];
    const over = winner(now, d.opener);
    if (over !== NOBODY) return over === seat;
    return wins(seat, hands(rest), now, won === TIE ? d.opener : won, null, d.opener);
  });
  if (good.length) return good[0];
  const beats = led === null ? [] : left.filter((c) => RANK[c] > RANK[led]);
  return beats[0] ?? left[0];
}

function act(obs: Observation): number {
  const { d, seat } = obs;
  const hand = [...d.dealt.slice(seat * 3, seat * 3 + 3)];
  const plan = BY_CARDS.get(sorted(hand));
  // Cards that aren't the lesson's: he plays whatever he can, and pays nothing.
  if (!plan) return obs.isLegal(A.NO_QUIERO) ? A.NO_QUIERO : obs.legal[0];
  const now = d.liveScore(seat);
  /** The last score that isn't his match, and the last that leaves something to win. */
  const most = LESSON_TARGET - 1;
  const room = most - 1;
  if (obs.isLegal(A.QUIERO)) {
    if (d.answeringEnvido()) {
      let points = 0;
      for (let i = 0; i < d.envidoLen; i++) points += [2, 3, Infinity][d.envidoCalls[i]];
      const wants = points <= (plan.wantsEnvido ?? 0) && now + points <= room;
      return wants ? A.QUIERO : A.NO_QUIERO;
    }
    const points = d.trucoLevel + 1;
    const wants = plan.wantsTruco && points <= 3 && now + points <= most;
    return wants ? A.QUIERO : A.NO_QUIERO;
  }
  if (plan.envido && obs.isLegal(A.ENVIDO) && now + plan.envido <= room) return A.ENVIDO;
  // Only with room for the retruco: he never sings what he would have to take back.
  const sings = plan.truco === d.rounds && d.trucoLevel === 0 && now + 3 <= most;
  if (sings && obs.isLegal(A.TRUCO)) return A.TRUCO;
  return card(obs, plan);
}

register("lesson", (): Bot => ({ name: "rock-lesson", act }));
