import { describe, expect, it } from "vitest";
import * as A from "../sim/actions.ts";
import { cardId as c, DECK_SIZE, RANK } from "../sim/cards.ts";
import { isSena, Mesa, MesaPartido, NOS_VAMOS, SENA } from "../sim/mesa.ts";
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
const rule = () => buildTeam({ family: "socio" });

function inputs(m: Mesa, seat: number): Map<number, number> {
  const x = new Sparse(TEAM_INPUTS);
  readTeam(observeTeam(m, seat, new TeamObservation()), x, new Uint8Array(MOVES), new Int8Array(3));
  return new Map(Array.from({ length: x.n }, (_, i) => [x.at[i], x.value[i]]));
}

/** `m` with every card `seat` can't see dealt again at random, its partners' included. */
function redeal(m: Mesa, seat: number, rng: Rng): Mesa {
  const out = new Mesa().copyFrom(m);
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

/** Whole partidos, the net in team 0's seats; `each` sees every turn. */
function play(players: number, seats: TeamBot[], games: number, each: (m: Mesa) => void): void {
  const rng = new Rng(3);
  const obs = new TeamObservation();
  for (let g = 0; g < games; g++) {
    const p = new MesaPartido(players, 30, g % players);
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

describe.each([4, 6])("the team net, %i players", (players) => {
  const table = () => Array.from({ length: players }, (_, s) => (s % 2 ? rule() : deep()));

  it("plays whole partidos with legal moves, and never takes its partners to the mazo", () => {
    play(players, table(), 4, (m) => {
      for (let i = 0; i < m.logLen; i++)
        if ((m.log[i] >> 6) % 2 === 0) expect([A.MAZO, NOS_VAMOS]).not.toContain(m.log[i] & 63);
    });
  });

  it("at a level, plays another move about as often as its epsilon says, never the mazo", () => {
    const layer = layerOf("live", {});
    const sure = new TeamDeepBot(net(), layer);
    const noisy = new TeamDeepBot(net(), layer, 0.5);
    const rng = new Rng(5);
    const obs = new TeamObservation();
    let [turns, other] = [0, 0];
    play(4, [rule(), rule(), rule(), rule()], 4, (m) => {
      const mute = new Mesa().copyFrom(m);
      mute.senasPerTurn = 0;
      observeTeam(mute, m.toAct, obs);
      const a = noisy.act(obs, rng);
      expect(obs.isLegal(a)).toBe(true);
      expect([A.MAZO, NOS_VAMOS]).not.toContain(a);
      const b = sure.act(obs, rng);
      if (sure.think(obs) < 2) return;
      turns++;
      if (a !== b) other++;
    });
    expect(other / turns).toBeGreaterThan(0.2);
    expect(other / turns).toBeLessThan(0.5);
  });

  it("with its team's cards in sight, reads its partners' and never the rivals'", () => {
    const read = (m: Mesa, seat: number) => {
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
          if ((m.log[i] >> 6) % 2 === 0) expect(isSena(m.log[i] & 63)).toBe(false);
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
      const a = new Mesa().deal(deck, players, 2, 11, 7);
      const b = new Mesa().deal(turned, players, 0, 11, 7);
      while (!a.finished) {
        expect(b.toAct).toBe((a.toAct - 2 + players) % players);
        expect(inputs(b, b.toAct)).toEqual(inputs(a, a.toAct));
        const legal: number[] = [];
        const move = legal[rng.int(a.legal(legal) - 8)] ?? A.MAZO; // no señas: nobody draws
        a.apply(move);
        b.apply(move);
      }
    }
  });
});

describe("the team net", () => {
  const weak = [c(4, "copa"), c(5, "copa"), c(12, "oro")];
  const deal = (score0 = 0, score1 = 0) =>
    new Mesa().deal(
      [
        ...weak,
        c(1, "espada"),
        c(4, "oro"),
        c(4, "basto"),
        c(6, "copa"),
        c(6, "oro"),
        c(5, "oro"),
      ].concat([c(7, "copa"), c(10, "oro"), c(11, "basto")]),
      4,
      0,
      score0,
      score1,
    );

  it("reads a partner's seña until the card is played", () => {
    const m = deal();
    const quiet = inputs(m, 0);
    m.forceSeen = 1; // seat 0 notices
    m.signalFrom(2, 0);
    const told = inputs(m, 0);
    expect(told.size).toBeGreaterThan(quiet.size);
    // A seña seen twice says no more.
    m.forceSeen = 1;
    m.signalFrom(2, 0);
    expect(inputs(m, 0)).toEqual(told);
  });

  it("makes its layer's señas before it plays, and none at a table without them", () => {
    const m = new Mesa().deal(
      [c(1, "espada"), ...weak.slice(0, 2), ...Array.from({ length: 9 }, (_, i) => 30 + i)],
      4,
      0,
      0,
      0,
    );
    m.rng = new Rng(1);
    const obs = new TeamObservation();
    expect(deep().act(observeTeam(m, 0, obs), new Rng(1))).toBe(SENA);
    m.senasPerTurn = 0;
    expect(isSena(deep().act(observeTeam(m, 0, obs), new Rng(1)))).toBe(false);
  });

  it("never refuses a canto that then ends the partido (11.10)", () => {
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
    expect(moveFor(NOS_VAMOS, bot.slots)).toBe(-1);
    expect(SLOTS).toBe(3);
  });

  it("keeps its habits out of replays, and forgets them with the partido", () => {
    const bot = deep();
    const obs = new TeamObservation();
    bot.think(observeTeam(deal(), 0, obs));
    const fresh = Array.from(bot.p);
    bot.habits.live = false;
    bot.think(observeTeam(deal(5, 9), 0, obs));
    bot.habits.live = true;
    bot.think(observeTeam(deal(), 0, obs));
    expect(Array.from(bot.p)).toEqual(fresh);
    bot.think(observeTeam(deal(1, 0), 0, obs)); // the next mano: the first one counts now
    bot.think(observeTeam(deal(), 0, obs));
    expect(Array.from(bot.p)).not.toEqual(fresh);
    bot.reset();
    bot.think(observeTeam(deal(), 0, obs));
    expect(Array.from(bot.p)).toEqual(fresh);
  });
});
