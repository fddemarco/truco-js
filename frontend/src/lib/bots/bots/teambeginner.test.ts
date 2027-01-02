// @vitest-environment node
import { describe, expect, it } from "vitest";
import { LEVELS } from "../levels.ts";
import * as A from "../sim/actions.ts";
import { cardId as c, DECK_SIZE, RANK } from "../sim/cards.ts";
import {
  ANSWERING,
  isSignal,
  TeamTable,
  TeamTableMatch,
  NOBODY,
  TEAM_FOLD,
  SIGNAL,
} from "../sim/teamTable.ts";
import { Rng } from "../sim/rng.ts";
import { championSpec } from "../teamChampions.ts";
import { MOVES, Sparse } from "./deep.ts";
import {
  buildTeam,
  observeTeam,
  SIGNAL_RANK,
  sureEnvido,
  surelyWon,
  TeamObservation,
  type TeamBot,
} from "./team.ts";
import { forgetTeam, readTeam, TEAM_INPUTS, type TeamForgets } from "./teamdeep.ts";

const KINDS = ["team:champion", "team:shared"];

/** Whole matches of `bots`, one per seat; `each` sees every move before it is made. */
function play(
  bots: TeamBot[],
  games: number,
  each: (obs: TeamObservation, action: number) => void,
): void {
  const rng = new Rng(3);
  const obs = new TeamObservation();
  for (let g = 0; g < games; g++) {
    const p = new TeamTableMatch(bots.length, 30, g % bots.length);
    for (const b of bots) b.reset?.();
    while (!p.finished) {
      const m = p.deal(rng);
      while (!m.finished) {
        const a = bots[m.toAct].act(observeTeam(m, m.toAct, obs), rng);
        each(obs, a);
        m.apply(a);
      }
      p.close();
    }
  }
}

describe.each([4, 6])("the levels with partners, %i players", (players) => {
  const levels = Object.keys(LEVELS).filter((l) => championSpec(`team:champion~${l}`, players));
  const bot = (key: string) => buildTeam(championSpec(key, players)!);
  const table = (key: string) =>
    Array.from({ length: players }, (_, s) =>
      s % 2 ? buildTeam({ family: "partner" }) : bot(key),
    );

  it.each(KINDS)("%s: play legal moves, and never fold", (kind) => {
    for (const level of levels) {
      const check = (obs: TeamObservation, a: number) => {
        expect(obs.isLegal(a)).toBe(true);
        if (obs.seat % 2 === 0) expect([A.DECK, TEAM_FOLD]).not.toContain(a);
      };
      play(table(`${kind}~${level}`), 2, check);
      // The lab sits one bot in all of its team's places.
      const [one, rival] = [bot(`${kind}~${level}`), buildTeam({ family: "partner" })];
      play(
        Array.from({ length: players }, (_, s) => (s % 2 ? rival : one)),
        2,
        check,
      );
    }
  });

  it.each(KINDS)("%s: say no to nothing that is sure", (kind) => {
    const share = kind === "team:shared";
    const bots = levels.map((level) => bot(`${kind}~${level}`));
    const rng = new Rng(8);
    const obs = new TeamObservation();
    const deck = Array.from({ length: DECK_SIZE }, (_, i) => i);
    let sure = 0;
    for (let g = 0; g < 1500; g++) {
      rng.shuffle(deck);
      const m = new TeamTable().deal(deck, players, 0, 10, 10);
      while (!m.finished) {
        observeTeam(m, m.toAct, obs);
        if (m.phase === ANSWERING) {
          const envido = m.envidoPending !== NOBODY;
          if (envido ? sureEnvido(obs, share) : surelyWon(obs, share)) {
            sure++;
            for (const b of bots) expect(b.act(obs, rng)).not.toBe(A.NO_QUIERO);
          }
        }
        // Any move but the ones that end the hand early.
        const moves = [...obs.legal.subarray(0, obs.nLegal)];
        const on = moves.filter(
          (a) => ![A.DECK, TEAM_FOLD, A.NO_QUIERO].includes(a) && !isSignal(a),
        );
        m.apply(on.length ? on[rng.int(on.length)] : moves[0]);
      }
    }
    expect(sure).toBeGreaterThan(20);
  });

  it("make their signals on the cards they really have", () => {
    let signals = 0;
    play(table("team:champion~50"), 20, (obs, a) => {
      if (obs.seat % 2 || !isSignal(a)) return;
      const cards: number[] = [];
      obs.myCards(cards);
      const rank = SIGNAL_RANK[a - SIGNAL];
      if (!rank) expect(obs.myTally()).toBeGreaterThanOrEqual(28);
      else expect(cards.some((card) => RANK[card] === rank)).toBe(true);
      signals++;
    });
    expect(signals).toBeGreaterThan(20);
  });
});

it("with nothing to forget nor misjudge, it is the champion move by move", () => {
  const spec = championSpec("team:champion", 4)!;
  const [whole, same] = [buildTeam(spec), buildTeam({ ...spec, family: "team-beginner" })];
  play([whole, whole, whole, whole], 1, (obs) => {
    expect(same.act(obs, new Rng(1))).toBe(whole.act(obs, new Rng(1)));
  });
});

it("can't forget what a net doesn't read", () => {
  const { params } = championSpec("team:champion", 4)!;
  const bot = { family: "team-beginner", params: { ...params, forget: "the rules" } };
  expect(() => buildTeam(bot)).toThrow("can't forget");
});

describe("what the team net forgets", () => {
  const mine = [c(3, "coin"), c(4, "cup"), c(5, "club")];
  const others = [c(6, "coin"), c(12, "cup"), c(7, "club"), c(4, "coin"), c(5, "coin")].concat([
    c(10, "coin"),
    c(11, "coin"),
    c(12, "club"),
    c(6, "cup"),
  ]);

  function inputs(m: TeamTable, what: TeamForgets[]): number[] {
    const x = new Sparse(TEAM_INPUTS);
    const obs = observeTeam(m, 0, new TeamObservation());
    readTeam(obs, x, new Uint8Array(MOVES), new Int8Array(3));
    forgetTeam(x, obs.m, what);
    return Array.from({ length: x.n }, (_, k) => x.at[k] * 1000 + x.value[k]);
  }
  const after = (score: number, ...moves: number[]) => {
    const m = new TeamTable().deal([...mine, ...others], 4, 0, 10, score);
    for (const move of moves) m.apply(move);
    return m;
  };

  it("is the score", () => {
    expect(inputs(after(5), [])).not.toEqual(inputs(after(29), []));
    expect(inputs(after(5), ["score"])).toEqual(inputs(after(29), ["score"]));
  });

  it("is what was sung and said in the hand", () => {
    const m = after(10, A.TRUCO, A.QUIERO);
    expect(inputs(m, ["said"]).length).toBeLessThan(inputs(m, []).length);
  });

  it("is the cards of the rounds closed, not the ones on the table", () => {
    const one = after(10, mine[0], others[0], others[3]);
    expect(inputs(one, ["played"])).toEqual(inputs(one, []));
    one.apply(others[6]);
    expect(inputs(one, ["played"])).toHaveLength(inputs(one, []).length - 4);
  });
});
