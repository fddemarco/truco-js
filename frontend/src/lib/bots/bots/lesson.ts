/**
 * Roca, when he teaches (`rocaLesson.ts`). It is the only bot that knows the player's cards: they
 * are written in the lesson, and it finds the mano by its own. With them it plays each mano so
 * that it wins the ones it can, and never wins more than what is left until match point. It is
 * not for the lab nor for the roster.
 */
import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { NOBODY, PARDA, type Duel } from "../sim/duel.ts";
import { cardsOf, LESSON_TARGET, MANOS, type LessonMano } from "../rocaLesson.ts";
import { register, type Bot } from "./bot.ts";
import type { Observation } from "./obs.ts";

/** The rondas so far: who won each (0 or 1), or PARDA. */
type Rondas = readonly number[];

/** Who wins the mano with these rondas (7.6), or NOBODY while it goes on. */
function winner(rondas: Rondas, mano: number): number {
  for (const seat of [0, 1]) if (rondas.filter((r) => r === seat).length === 2) return seat;
  if (rondas.length < 2 || !rondas.includes(PARDA)) return NOBODY;
  const first = rondas.find((r) => r !== PARDA);
  return first ?? (rondas.length === 3 ? mano : NOBODY);
}

/** Whether `me` can win the mano whatever the other does, seeing both hands. Cards are ranks, and
 * `led` is the one waiting on the table, if any. */
function wins(
  me: number,
  hands: readonly [number[], number[]],
  rondas: Rondas,
  opens: number,
  led: number | null,
  mano: number,
): boolean {
  const turn = led === null ? opens : 1 - opens;
  const after = (i: number): boolean => {
    const card = hands[turn][i];
    const rest = hands[turn].filter((_, j) => j !== i);
    const left: [number[], number[]] = turn ? [hands[0], rest] : [rest, hands[1]];
    if (led === null) return wins(me, left, rondas, opens, card, mano);
    const won = card === led ? PARDA : card > led ? turn : opens;
    const now = [...rondas, won];
    const over = winner(now, mano);
    if (over !== NOBODY) return over === me;
    return wins(me, left, now, won === PARDA ? mano : won, null, mano);
  };
  const ways = hands[turn].map((_, i) => i);
  return turn === me ? ways.some(after) : ways.every(after);
}

const sorted = (cards: number[]) => [...cards].sort((a, b) => a - b).join();
const BY_CARDS = new Map(MANOS.map((mano) => [sorted(cardsOf(mano.roca)), mano]));

/** What the cards already played leave in the player's hand. */
function yours(d: Duel, mano: LessonMano, me: number): number[] {
  const gone = new Set<number>();
  for (let i = 0; i < d.rondas * 2 + d.inRonda; i++)
    if (d.playedBy[i] !== me) gone.add(d.played[i]);
  return cardsOf(mano.you).filter((card) => !gone.has(card));
}

function card(obs: Observation, mano: LessonMano): number {
  const { d, seat } = obs;
  const left: number[] = [];
  obs.myCards(left);
  left.sort((a, b) => RANK[a] - RANK[b]);
  const rondas = [...d.results.slice(0, d.rondas)];
  const led = d.inRonda ? d.played[d.rondas * 2] : null;
  if (mano.leads && !rondas.length && led === null) return cardsOf(mano.leads)[0];
  const ranks = (cards: number[]) => cards.map((c) => RANK[c]);
  const theirs = ranks(yours(d, mano, seat));
  const good = left.filter((mine) => {
    const rest = ranks(left.filter((c) => c !== mine));
    const hands = (cards: number[]): [number[], number[]] =>
      seat ? [theirs, cards] : [cards, theirs];
    if (led === null) return wins(seat, hands(rest), rondas, seat, RANK[mine], d.mano);
    const won = RANK[mine] === RANK[led] ? PARDA : RANK[mine] > RANK[led] ? seat : 1 - seat;
    const now = [...rondas, won];
    const over = winner(now, d.mano);
    if (over !== NOBODY) return over === seat;
    return wins(seat, hands(rest), now, won === PARDA ? d.mano : won, null, d.mano);
  });
  if (good.length) return good[0];
  const beats = led === null ? [] : left.filter((c) => RANK[c] > RANK[led]);
  return beats[0] ?? left[0];
}

function act(obs: Observation): number {
  const { d, seat } = obs;
  const hand = [...d.dealt.slice(seat * 3, seat * 3 + 3)];
  const mano = BY_CARDS.get(sorted(hand));
  // Cards that aren't the lesson's: he plays whatever he can, and pays nothing.
  if (!mano) return obs.isLegal(A.NO_QUIERO) ? A.NO_QUIERO : obs.legal[0];
  const now = d.liveScore(seat);
  /** The last score that isn't his partido, and the last that leaves something to win. */
  const most = LESSON_TARGET - 1;
  const room = most - 1;
  if (obs.isLegal(A.QUIERO)) {
    if (d.answeringEnvido()) {
      let points = 0;
      for (let i = 0; i < d.envidoLen; i++) points += [2, 3, Infinity][d.envidoCalls[i]];
      const wants = points <= (mano.wantsEnvido ?? 0) && now + points <= room;
      return wants ? A.QUIERO : A.NO_QUIERO;
    }
    const points = d.trucoLevel + 1;
    const wants = mano.wantsTruco && points <= 3 && now + points <= most;
    return wants ? A.QUIERO : A.NO_QUIERO;
  }
  if (mano.envido && obs.isLegal(A.ENVIDO) && now + mano.envido <= room) return A.ENVIDO;
  // Only with room for the retruco: he never sings what he would have to take back.
  const sings = mano.truco === d.rondas && d.trucoLevel === 0 && now + 3 <= most;
  if (sings && obs.isLegal(A.TRUCO)) return A.TRUCO;
  return card(obs, mano);
}

register("lesson", (): Bot => ({ name: "roca-lesson", act }));
