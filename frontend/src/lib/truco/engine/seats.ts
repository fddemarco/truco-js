/**
 * Seats, teams, numbering and turn order (3.4, 3.5, 5.2, 5.5, 15.4).
 *
 * Play moves to the right, which is seat + 1. Team 0 has the even seats and team 1 the odd ones.
 * With six, the table is a rectangle with three a side: 0-1-2 from left to right, and 3-4-5 going
 * on around it, so 0-5, 1-4 and 2-3 are straight across. The rivals of a duel (`facing`, seat + 3)
 * are across for the #2s and diagonal for the others. Two against two seats 0-1 and 2-3, and each
 * partner is diagonally across. One against one there are seats 0 and 1 only.
 */
import type { Rng } from "$lib/local/game/luck";
import { rank, shuffledDeck } from "./cards.ts";

export const teamOf = (seat: number): number => seat % 2;
export const other = (team: number): number => 1 - team;
export const rightOf = (seat: number, players: number): number => (seat + 1) % players;
/** Which side of the table the seat is on. */
export const side = (seat: number, players: number): number => Math.floor(seat / (players / 2));
/** The seat straight across the table. */
export const across = (seat: number, players: number): number => players - 1 - seat;
/** The rival with the same reserved number (3.5), who is also the pica-pica's (15.2). */
export const facing = (seat: number, players: number): number =>
  players === 4 ? across(seat, players) : (seat + 3) % 6;

/** The seats of the other side, from the viewer's left to their right. */
export function seatsAcross(seat: number, players: number): number[] {
  const perSide = players / 2;
  return Array.from({ length: perSide }, (_, i) =>
    across(perSide * side(seat, players) + i, players),
  );
}

/** The reserved number, 1-2-3, of the player at `seat` (3.4). */
export function numberOf(seat: number, players: number): number {
  if (players === 2) return 1;
  return Math.floor((teamOf(seat) === 0 ? seat : facing(seat, players)) / 2) + 1;
}

export const orderFrom = (start: number, players: number): number[] =>
  Array.from({ length: players }, (_, i) => (start + i) % players);

/** The duels of a pica-pica hand in play order, each as (the one who leads, their rival) (15.4). */
export function duelOrder(opener: number, players: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (const seat of orderFrom(opener, players))
    if (!pairs.some((pair) => pair.includes(seat))) pairs.push([seat, facing(seat, players)]);
  return pairs;
}

/** Each player draws a card and the highest deals; those who tie draw again (5.2). */
export function chooseFirstDealer(rng: Rng, players: number): number {
  let contenders = Array.from({ length: players }, (_, i) => i);
  while (contenders.length > 1) {
    const deck = shuffledDeck(rng);
    const draws = contenders.map((_, i) => rank(deck[i]));
    const best = Math.max(...draws);
    contenders = contenders.filter((_, i) => draws[i] === best);
  }
  return contenders[0];
}
