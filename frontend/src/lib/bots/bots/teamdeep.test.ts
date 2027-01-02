// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "../sim/actions.ts";
import { cardId as c, DECK_SIZE, RANK } from "../sim/cards.ts";
import { isSignal, TeamTable, TeamTableMatch, TEAM_FOLD, SIGNAL } from "../sim/teamTable.ts";
import { Rng } from "../sim/rng.ts";
import { DeepNet, MOVES, NO_QUIERO, SLOTS, Sparse } from "./deep.ts";
import { buildTeam, layerOf, observeTeam, TeamObservation, type TeamBot } from "./team.ts";
import {
  moveFor,
  readMates,
  readTeam,
  SHARED_INPUTS,
  TEAM_INPUTS,
  teamActionOf,
  TeamDeepBot,
  teamShape,
} from "./teamdeep.ts";

const net = () => new DeepNet(teamShape({ hidden: 8 })).init(new Rng(7));
const deep = () => new TeamDeepBot(net(), layerOf("live", {}));
const rule = () => buildTeam({ family: "partner" });

function inputs(m: TeamTable, seat: number): Map<number, number> {
  const x = new Sparse(TEAM_INPUTS);
  readTeam(observeTeam(m, seat, new TeamObservation()), x, new Uint8Array(MOVES), new Int8Array(3));
  return new Map(Array.from({ length: x.n }, (_, i) => [x.at[i], x.value[i]]));
}

/** `m` with every card `seat` can't see dealt again at random, its partners' included. */
function redeal(m: TeamTable, seat: number, rng: Rng): TeamTable {
  const out = new TeamTable().copyFrom(m);
  const known = new Set<number>(m.dealt.slice(seat * 3, seat * 3 + 3));
  for (let i = 0; i < m.nPlayed; i++) known.add(m.played[i]);
  const rest = Array.from({ length: DECK_SIZE }, (_, i) => i).filter((k) => !known.has(k));
  rng.shuffle(rest);
  for (let i = 0; i < m.players * 3; i++) {
    if (Math.floor(i / 3) === seat || m.hand[i] < 0) continue;
    out.hand[i] = out.dealt[i] = rest.pop()!;
  }
  return out;
}

/** Whole matches, the net in team 0's seats; `each` sees every turn. */
function play(
  players: number,
  seats: TeamBot[],
  games: number,
  each: (m: TeamTable) => void,
): void {
  const rng = new Rng(3);
  const obs = new TeamObservation();
  for (let g = 0; g < games; g++) {
    const p = new TeamTableMatch(players, 30, g % players);
    for (const b of seats) b.reset?.();
    while (!p.finished) {
      const m = p.deal(rng);
      while (!m.finished) {
        each(m);
        const a = seats[m.toAct].act(observeTeam(m, m.toAct, obs), rng);
        expect(obs.isLegal(a)).toBe(true);
        m.apply(a);
      }
      p.close();
    }
  }
}

it("draws its moves from its policy only when asked to", () => {
  const m = new TeamTableMatch(6, 30, 0).deal(new Rng(5));
  const obs = observeTeam(m, m.toAct, new TeamObservation());
  const moves = (draws: boolean) => {
    const bot = new TeamDeepBot(net(), layerOf("alone", {}), draws);
    const rng = new Rng(1);
    return new Set(Array.from({ length: 200 }, () => bot.act(obs, rng)));
  };
  expect(moves(false).size).toBe(1);
  const drawn = moves(true);
  expect(drawn.size).toBeGreaterThan(1);
  for (const a of drawn) expect(obs.isLegal(a)).toBe(true);
});

describe.each([4, 6])("the team net, %i players", (players) => {
  const table = () => Array.from({ length: players }, (_, s) => (s % 2 ? rule() : deep()));

  it("plays whole matches with legal moves, and never folds for its partners", () => {
    play(players, table(), 4, (m) => {
      for (let i = 0; i < m.logLen; i++)
        if ((m.log[i] >> 6) % 2 === 0) expect([A.DECK, TEAM_FOLD]).not.toContain(m.log[i] & 63);
    });
  });

  it("with its team's cards in sight, reads its partners' and never the rivals'", () => {
    const read = (m: TeamTable, seat: number) => {
      const x = new Sparse(SHARED_INPUTS);
      readMates(observeTeam(m, seat, new TeamObservation()), x);
      return Array.from({ length: x.n }, (_, i) => [x.at[i], x.value[i]]);
    };
    const shared = () =>
      new TeamDeepBot(
        new DeepNet(teamShape({ hidden: 8, share: 1 })).init(new Rng(7)),
        layerOf("alone", {}),
      );
    const seats = Array.from({ length: players }, (_, s) => (s % 2 ? rule() : shared()));
    const rng = new Rng(9);
    let changed = 0;
    play(players, seats, 3, (m) => {
      const seat = m.toAct;
      const other = redeal(m, seat, rng);
      if (JSON.stringify(read(other, seat)) !== JSON.stringify(read(m, seat))) changed++;
      // Its own team's cards back, only the rivals' stay dealt again.
      for (let i = 0; i < players * 3; i++) {
        if ((Math.floor(i / 3) ^ seat) & 1) continue;
        other.hand[i] = m.hand[i];
        other.dealt[i] = m.dealt[i];
      }
      expect(read(other, seat)).toEqual(read(m, seat));
      if (seat % 2 === 0)
        for (let i = 0; i < m.logLen; i++)
          if ((m.log[i] >> 6) % 2 === 0) expect(isSignal(m.log[i] & 63)).toBe(false);
    });
    expect(changed).toBeGreaterThan(100);
  });

  it("never uses the cards it can't see, its partners' included", () => {
    const rng = new Rng(9);
    let turns = 0;
    play(players, table(), 3, (m) => {
      const seat = m.toAct;
      expect(inputs(redeal(m, seat, rng), seat)).toEqual(inputs(m, seat));
      turns++;
    });
    expect(turns).toBeGreaterThan(100);
  });

  it("plays every seat alike: the same table turned two seats reads the same", () => {
    const rng = new Rng(4);
    const deck = Array.from({ length: DECK_SIZE }, (_, i) => i);
    for (let g = 0; g < 20; g++) {
      rng.shuffle(deck);
      const n = players * 3;
      const turned = Array.from({ length: n }, (_, i) => deck[(i + 6) % n]);
      const a = new TeamTable().deal(deck, players, 2, 11, 7);
      const b = new TeamTable().deal(turned, players, 0, 11, 7);
      while (!a.finished) {
        expect(b.toAct).toBe((a.toAct - 2 + players) % players);
        expect(inputs(b, b.toAct)).toEqual(inputs(a, a.toAct));
        const legal: number[] = [];
        const move = legal[rng.int(a.legal(legal) - 8)] ?? A.DECK; // no signals: nobody draws
        a.apply(move);
        b.apply(move);
      }
    }
  });
});

describe("the team net", () => {
  const weak = [c(4, "cup"), c(5, "cup"), c(12, "coin")];
  const deal = (score0 = 0, score1 = 0) =>
    new TeamTable().deal(
      [
        ...weak,
        c(1, "sword"),
        c(4, "coin"),
        c(4, "club"),
        c(6, "cup"),
        c(6, "coin"),
        c(5, "coin"),
      ].concat([c(7, "cup"), c(10, "coin"), c(11, "club")]),
      4,
      0,
      score0,
      score1,
    );

  it("reads a partner's signal until the card is played", () => {
    const m = deal();
    const quiet = inputs(m, 0);
    m.forceSeen = 1; // seat 0 notices
    m.signalFrom(2, 0);
    const told = inputs(m, 0);
    expect(told.size).toBeGreaterThan(quiet.size);
    // A signal seen twice says no more.
    m.forceSeen = 1;
    m.signalFrom(2, 0);
    expect(inputs(m, 0)).toEqual(told);
  });

  it("makes its layer's signals before it plays, and none at a table without them", () => {
    const m = new TeamTable().deal(
      [c(1, "sword"), ...weak.slice(0, 2), ...Array.from({ length: 9 }, (_, i) => 30 + i)],
      4,
      0,
      0,
      0,
    );
    m.rng = new Rng(1);
    const obs = new TeamObservation();
    expect(deep().act(observeTeam(m, 0, obs), new Rng(1))).toBe(SIGNAL);
    m.signalsPerTurn = 0;
    expect(isSignal(deep().act(observeTeam(m, 0, obs), new Rng(1)))).toBe(false);
  });

  it("never refuses a call that then ends the match (11.10)", () => {
    for (const [score, folds] of [
      [29, 0],
      [10, 1],
    ]) {
      const m = deal(20, score);
      m.apply(weak[0]);
      m.apply(A.TRUCO);
      const bot = deep();
      bot.think(observeTeam(m, m.toAct, new TeamObservation()));
      expect(bot.mask[NO_QUIERO]).toBe(folds);
    }
  });

  it("names every action it can take, and back", () => {
    const m = deal();
    const obs = observeTeam(m, 0, new TeamObservation());
    const bot = deep();
    bot.think(obs);
    expect(Array.from(bot.slots, (s) => RANK[s])).toEqual([7, 2, 1]);
    for (const a of [...weak, A.ENVIDO, A.FALTA_ENVIDO, A.TRUCO])
      expect(teamActionOf(obs, moveFor(a, bot.slots), bot.slots)).toBe(a);
    expect(moveFor(TEAM_FOLD, bot.slots)).toBe(-1);
    expect(SLOTS).toBe(3);
  });

  it("keeps its habits out of replays, and forgets them with the match", () => {
    const bot = deep();
    const obs = new TeamObservation();
    bot.think(observeTeam(deal(), 0, obs));
    const fresh = Array.from(bot.p);
    bot.habits.live = false;
    bot.think(observeTeam(deal(5, 9), 0, obs));
    bot.habits.live = true;
    bot.think(observeTeam(deal(), 0, obs));
    expect(Array.from(bot.p)).toEqual(fresh);
    bot.think(observeTeam(deal(1, 0), 0, obs)); // the next hand: the first one counts now
    bot.think(observeTeam(deal(), 0, obs));
    expect(Array.from(bot.p)).not.toEqual(fresh);
    bot.reset();
    bot.think(observeTeam(deal(), 0, obs));
    expect(Array.from(bot.p)).toEqual(fresh);
  });
});
