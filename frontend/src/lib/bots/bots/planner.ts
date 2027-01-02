/**
 * The joint planner: one planner for the whole team, over all of the team's cards (the bound
 * for the coordination gap, `pnpm lab team gap --bound planner`). Every seat of the team acts
 * as the same planner would: it knows its partners' cards (TeamObservation.mateHand, as the
 * clique oracle does) but not the rivals', so it samples the rivals' hidden cards from the
 * unseen ones and, for each move the team could make now (cards, calls, answers, deck; never
 * signals: one planner has nothing to tell itself), plays the hand out in every sample and
 * keeps the move with the best mean result (the team's hand points minus the rivals').
 *
 * With `share: 0` each seat searches alone: the partners' cards are sampled like the rivals',
 * so the joint planner minus it is what sharing every card is worth under the same search.
 *
 * The rollouts are double dummy: every seat plays its true cards with a simple rule that
 * knows its own team's cards (the cheapest card that takes the round, low when a partner
 * already holds it; answers by the team's best card and tally; no new calls). The samples
 * don't weigh the rivals' calls or signals, and the hand's points stand in for the match:
 * the bound is a strong team, not a perfect one.
 */

import * as A from "../sim/actions.ts";
import { DECK_SIZE, RANK } from "../sim/cards.ts";
import { ANSWERING, isSignal, TeamTable, TEAM_TABLE_MAX_LEGAL, NOBODY } from "../sim/teamTable.ts";
import type { Rng } from "../sim/rng.ts";
import { registerTeam, type TeamBot, type TeamObservation } from "./team.ts";

const world = new TeamTable();
const sim = new TeamTable();
const legal = new Int8Array(TEAM_TABLE_MAX_LEGAL);
const rollLegal = new Int8Array(TEAM_TABLE_MAX_LEGAL);
const unseen = new Int8Array(DECK_SIZE);
const used = new Uint8Array(DECK_SIZE);

/** A full deal consistent with what `obs` knows: partners' cards from mateHand, the rivals'
 * unplayed cards drawn from the unseen ones. */
export function sampleWorld(
  obs: TeamObservation,
  rng: Rng,
  out: TeamTable,
  share = true,
): TeamTable {
  const m = out.copyFrom(obs.m);
  used.fill(0);
  for (let i = obs.seat * 3; i < obs.seat * 3 + 3; i++) if (m.dealt[i] >= 0) used[m.dealt[i]] = 1;
  for (let i = 0; i < m.nPlayed; i++) used[m.played[i]] = 1;
  if (share) for (let i = 0; i < 18; i++) if (obs.mateHand[i] >= 0) used[obs.mateHand[i]] = 1;
  let n = 0;
  for (let c = 0; c < DECK_SIZE; c++) if (!used[c]) unseen[n++] = c;
  for (let s = 0; s < m.players; s++) {
    if (s === obs.seat) continue;
    const mate = share && (s & 1) === (obs.seat & 1);
    let k = 0;
    for (let i = s * 3; i < s * 3 + 3; i++) {
      // dealt: the played cards come first (observeTeam), then the rest of the hand.
      if (m.dealt[i] >= 0) continue;
      let card: number;
      if (mate) {
        while (obs.mateHand[s * 3 + k] < 0) k++;
        card = obs.mateHand[s * 3 + k++];
      } else {
        const j = rng.int(n);
        card = unseen[j];
        unseen[j] = unseen[--n];
      }
      m.dealt[i] = card;
      m.hand[i] = card;
    }
    // hand: only what is still unplayed.
    for (let i = s * 3; i < s * 3 + 3; i++) {
      const c = m.hand[i];
      if (c < 0) continue;
      for (let p = 0; p < m.nPlayed; p++) if (m.played[p] === c) m.hand[i] = -1;
    }
  }
  return m;
}

function teamBest(m: TeamTable, team: number): number {
  let best = 0;
  for (let s = team; s < m.players; s += 2) {
    if (!m.isActive(s)) continue;
    for (let i = s * 3; i < s * 3 + 3; i++)
      if (m.hand[i] >= 0 && RANK[m.hand[i]] > best) best = RANK[m.hand[i]];
  }
  return best;
}

function teamTally(m: TeamTable, team: number): number {
  let best = 0;
  for (let s = team; s < m.players; s += 2) if (m.isActive(s)) best = Math.max(best, m.tallyOf(s));
  return best;
}

function has(n: number, a: number): boolean {
  for (let i = 0; i < n; i++) if (rollLegal[i] === a) return true;
  return false;
}

/** The rollouts' rule for the seat to act, on the true cards. */
function rolloutAct(m: TeamTable): number {
  const n = m.legal(rollLegal);
  const seat = m.toAct;
  const team = seat & 1;
  if (m.phase === ANSWERING) {
    if (m.envidoPending !== NOBODY) {
      const t = teamTally(m, team);
      if (t >= 31) for (let a = A.REAL_ENVIDO; a <= A.FALTA_ENVIDO; a++) if (has(n, a)) return a;
      return t >= 26 ? A.QUIERO : A.NO_QUIERO;
    }
    const best = teamBest(m, team);
    if (best >= 13 && has(n, A.RETRUCO)) return A.RETRUCO;
    if (best >= 13 && has(n, A.VALE_CUATRO)) return A.VALE_CUATRO;
    return best >= 10 ? A.QUIERO : A.NO_QUIERO;
  }
  // A card: low if a partner holds the round and no rival is left, else the cheapest winner.
  const from = m.roundStart[m.rounds];
  let rank = -1;
  let mine = false;
  for (let i = from; i < m.nPlayed; i++) {
    const r = RANK[m.played[i]];
    if (r > rank) {
      rank = r;
      mine = (m.playedBy[i] & 1) === team;
    } else if (r === rank && (m.playedBy[i] & 1) !== team) mine = false;
  }
  let rivalsLeft = 0;
  for (let k = 1; k < m.players; k++) {
    const s = (seat + k) % m.players;
    if ((s & 1) !== team && m.isActive(s) && (m.roundMask & (1 << s)) === 0) rivalsLeft++;
  }
  let low = -1;
  let win = -1;
  for (let i = 0; i < n; i++) {
    const c = rollLegal[i];
    if (c >= A.ENVIDO) continue;
    if (low < 0 || RANK[c] < RANK[low]) low = c;
    if (RANK[c] > rank && (win < 0 || RANK[c] < RANK[win])) win = c;
  }
  if (low < 0) return rollLegal[0];
  if (mine && rivalsLeft === 0) return low;
  return win >= 0 ? win : low;
}

function playOut(m: TeamTable, team: number): number {
  let guard = 0;
  while (!m.finished && guard++ < 200) m.apply(rolloutAct(m));
  return m.points[team] - m.points[team ^ 1];
}

registerTeam("planner", (params) => {
  const samples = Number(params.samples ?? 16);
  // share 0: the same search, but partners' cards are sampled like the rivals' (each seat
  // plans alone with its own cards): the joint planner minus the team's information.
  const share = Number(params.share ?? 1) === 1;
  const mean = new Float64Array(TEAM_TABLE_MAX_LEGAL);
  return {
    name: "planner",
    act(obs: TeamObservation, rng: Rng): number {
      let n = 0;
      for (let i = 0; i < obs.nLegal; i++) if (!isSignal(obs.legal[i])) legal[n++] = obs.legal[i];
      if (n <= 1) return n ? legal[0] : obs.legal[0];
      mean.fill(0);
      const team = obs.seat & 1;
      for (let k = 0; k < samples; k++) {
        sampleWorld(obs, rng, world, share);
        for (let i = 0; i < n; i++) {
          sim.copyFrom(world);
          sim.apply(legal[i]);
          mean[i] += playOut(sim, team);
        }
      }
      let best = 0;
      for (let i = 1; i < n; i++) if (mean[i] > mean[best]) best = i;
      return legal[best];
    },
  } satisfies TeamBot;
});
