// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "../sim/actions.ts";
import { cardId as c } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Match } from "../sim/match.ts";
import { Rng } from "../sim/rng.ts";
import { standing } from "./temper.ts";
import { build, TEMPERS, Observation, observe, type BotSpec } from "./index.ts";
import { envidoChance, envidoKeys, trucoChance, trucoChance2, trucoKeys } from "./odds.ts";
import { rivalSignals } from "./signals.ts";
import { solve } from "./locks.ts";
import { PimcBot } from "./pimc.ts";
import { features, FEATURES, MACROS, macroOf, Memory, MEMORY, Net, RECENT, RlBot } from "./rl.ts";

const deal = (cards: number[], opener = 0, s0 = 0, s1 = 0) =>
  new Duel().deal(cards, opener, s0, s1, 30);
const act = (bot: ReturnType<typeof build>, d: Duel) =>
  bot.act(observe(d, d.toAct, new Observation()), new Rng(1));

describe("win-chance tables", () => {
  it("key the envido by position, tally and the rival's card on the table", () => {
    const d = deal([
      c(7, "coin"),
      c(6, "coin"),
      c(4, "cup"),
      c(5, "club"),
      c(1, "cup"),
      c(2, "coin"),
    ]);
    expect(envidoKeys(d, 0, 33)).toEqual(["m|33|-", "m|33"]);
    d.apply(c(4, "cup"));
    expect(envidoKeys(d, 1, 5)).toEqual(["p|5|4", "p|5"]);
  });

  it("key the truco by position, rounds, the table and the ranks left", () => {
    const d = deal([
      c(1, "sword"),
      c(4, "coin"),
      c(5, "coin"),
      c(3, "cup"),
      c(6, "cup"),
      c(4, "cup"),
    ]);
    d.apply(c(5, "coin"));
    expect(trucoKeys(d, 1)[0]).toBe("p||r2|10.3.1");
    d.apply(c(6, "cup")); // the last to play wins the first round with a 6 over a 5
    expect(trucoKeys(d, 1)[0]).toBe("p|W|-|10.1");
  });

  it("rank the best hands above the worst", () => {
    const best = deal([
      c(1, "sword"),
      c(1, "club"),
      c(7, "sword"),
      c(4, "cup"),
      c(5, "cup"),
      c(6, "coin"),
    ]);
    expect(trucoChance(best, 0)).toBeGreaterThan(0.95);
    expect(trucoChance(best, 1)).toBeLessThan(0.05);
    expect(envidoChance(best, 0, 33)).toBe(1);
    expect(envidoChance(best, 0, 0)).toBeLessThan(0.05);
  });
});

describe("rival signals (v2 tables)", () => {
  const hand = () =>
    deal([c(1, "sword"), c(4, "coin"), c(5, "coin"), c(3, "cup"), c(6, "cup"), c(4, "cup")]);

  it("code the rival's calls and answers, an answer going to the envido first", () => {
    const d = hand();
    expect(rivalSignals(d, 1)).toEqual({ truco: "t0", envido: "e-" });
    d.apply(A.ENVIDO);
    d.apply(A.QUIERO);
    expect(rivalSignals(d, 1).envido).toBe("eE");
    expect(rivalSignals(d, 0).envido).toBe("e-a");
    d.apply(A.TRUCO);
    d.apply(A.RETRUCO);
    expect(rivalSignals(d, 0)).toEqual({ truco: "t2", envido: "e-a" });
    expect(rivalSignals(d, 1).truco).toBe("t1");
  });

  it("lower my chance when the rival raises the truco", () => {
    const quiet = hand();
    quiet.apply(c(5, "coin"));
    const raised = hand();
    raised.apply(A.TRUCO);
    raised.apply(A.RETRUCO);
    raised.apply(A.QUIERO);
    raised.apply(c(5, "coin"));
    expect(trucoChance2(raised, 0)).toBeLessThan(trucoChance2(quiet, 0));
  });
});

describe("smart", () => {
  it("accepts when no quiero would hand the rival the match anyway", () => {
    const bot = build({
      family: "smart",
      params: { truco_accept_threshold: 15, envido_sing_threshold: 99 },
    });
    const d = deal(
      [c(4, "coin"), c(5, "coin"), c(6, "cup"), c(1, "sword"), c(1, "club"), c(3, "coin")],
      1,
      20,
      29,
    );
    d.apply(A.TRUCO); // the rival (hand) sings with 29 points: no quiero is their 30th
    expect(act(bot, d)).toBe(A.QUIERO);
  });

  it("answers with the cheapest card that wins", () => {
    const bot = build({
      family: "smart",
      params: { envido_sing_threshold: 99, truco_sing_threshold: 99, bluff: 0 },
    });
    const d = deal([
      c(4, "coin"),
      c(5, "coin"),
      c(6, "cup"),
      c(1, "sword"),
      c(3, "club"),
      c(12, "coin"),
    ]);
    d.apply(c(6, "cup"));
    expect(act(bot, d)).toBe(c(12, "coin"));
  });
});

describe("odds", () => {
  it("sings envido with a sure tally", () => {
    const bot = build({ family: "odds", params: { envido_bluff: 0 } });
    const d = deal([
      c(7, "coin"),
      c(6, "coin"),
      c(4, "cup"),
      c(5, "club"),
      c(1, "cup"),
      c(2, "coin"),
    ]);
    expect([A.ENVIDO, A.FALTA_ENVIDO]).toContain(act(bot, d));
  });
});

describe("pimc", () => {
  it("plays legal moves through whole matches", async () => {
    const { runTask } = await import("@games/lab/runner");
    const { truco } = await import("../lab/play.ts");
    const pimc = { family: "pimc", params: { samples: 8, search: "all" } };
    expect(() =>
      runTask(truco, {
        metric: "match",
        seed: 3,
        from: 0,
        to: 4,
        target: 30,
        me: pimc,
        opp: { family: "random" },
      }),
    ).not.toThrow();
  });

  it("only samples rival hands that fit the tally they said (11.5)", () => {
    const d = deal(
      [c(7, "coin"), c(6, "coin"), c(4, "cup"), c(5, "club"), c(1, "cup"), c(2, "coin")],
      1,
    );
    d.apply(A.ENVIDO);
    d.apply(A.QUIERO); // the hand (seat 1) says 5, the last to play (seat 0) 33: seat 1 samples a 33
    const bot = new PimcBot({ samples: 1 });
    const obs = observe(d, d.toAct, new Observation());
    const world = (bot as unknown as { world: Duel }).world;
    const determinize = (
      bot as unknown as { determinize(o: Observation, r: Rng): boolean }
    ).determinize.bind(bot);
    const rng = new Rng(9);
    for (let i = 0; i < 20; i++) {
      expect(determinize(obs, rng)).toBe(true);
      expect(world.tallyOf(0)).toBe(33);
    }
  });
});

describe("rl", () => {
  it("map the engine's actions to macros and back", () => {
    expect(
      [0, 39, A.ENVIDO, A.FALTA_ENVIDO, A.RETRUCO, A.QUIERO, A.NO_QUIERO, A.DECK].map(macroOf),
    ).toEqual([0, 0, 1, 3, 4, 5, 6, 7]);
  });

  it("give legal macros probabilities that sum to 1 and illegal ones 0", () => {
    const d = deal([
      c(1, "sword"),
      c(4, "coin"),
      c(5, "coin"),
      c(3, "cup"),
      c(6, "cup"),
      c(4, "cup"),
    ]);
    const obs = observe(d, 0, new Observation());
    const x = new Float32Array(FEATURES);
    const mask = new Uint8Array(MACROS);
    features(obs, x, mask);
    expect([...mask]).toEqual([1, 1, 1, 1, 1, 0, 0, 1]);
    const net = new Net(8);
    for (let i = 0; i < net.w.length; i++) net.w[i] = Math.sin(i);
    const p = new Float32Array(MACROS);
    net.forward(x, mask, p);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
    expect(p[5]).toBe(0);
    const bot = build({ family: "rl", params: { hidden: 8, weights: net.toString() } });
    expect(obs.isLegal(bot.act(obs, new Rng(1)))).toBe(true);
  });
});

describe("rl memory", () => {
  it("count the rival's calls and folds from earlier hands, committed when the next hand starts", () => {
    const m = new Memory();
    const obs = new Observation();
    const d = deal([
      c(1, "sword"),
      c(4, "coin"),
      c(5, "coin"),
      c(3, "cup"),
      c(6, "cup"),
      c(4, "cup"),
    ]);
    observe(d, 0, obs);
    m.see(obs);
    d.apply(A.TRUCO); // seat 0, hand, sings
    d.apply(A.NO_QUIERO); // seat 1 folds
    observe(d, 0, obs);
    m.see(obs);
    expect(m.hands).toBe(0);
    const next = deal(
      [c(1, "sword"), c(4, "coin"), c(5, "coin"), c(3, "cup"), c(6, "cup"), c(4, "cup")],
      1,
      1,
      0,
    );
    observe(next, 0, obs);
    m.see(obs);
    expect([m.hands, m.myCalls, m.folds, m.truco]).toEqual([1, 1, 1, 0]);
    m.reset();
    expect(m.hands).toBe(0);
  });

  it("count how often the rival's envido raises won when they were accepted", () => {
    const m = new Memory();
    const obs = new Observation();
    // Seat 1 holds 33 of tally and raises seat 0's envido; seat 0 pays with 6 and loses.
    const cards = [
      c(4, "cup"),
      c(5, "club"),
      c(6, "sword"),
      c(7, "coin"),
      c(6, "coin"),
      c(4, "club"),
    ];
    const d = deal(cards);
    d.apply(A.ENVIDO);
    d.apply(A.REAL_ENVIDO);
    d.apply(A.QUIERO);
    observe(d, 0, obs);
    m.see(obs);
    observe(deal(cards, 1, d.points[0], d.points[1]), 0, obs);
    m.see(obs);
    expect([m.envidoCalled, m.envidoWon, m.raiseCalled, m.raiseWon]).toEqual([1, 1, 1, 1]);
    const x = new Float32Array(MEMORY);
    m.write(x, 0);
    expect(x[8]).toBeCloseTo(2 / 3);
    expect(x[9]).toBeCloseTo(1 / 5);
  });

  it("tell folding first and raising later from the reverse, which the totals don't", () => {
    const obs = new Observation();
    const cards = [
      c(4, "cup"),
      c(5, "club"),
      c(6, "sword"),
      c(7, "coin"),
      c(6, "coin"),
      c(4, "club"),
    ];
    // Seat 1 answers seat 0's envido, hand by hand: folds, or raises and is paid.
    const remember = (answers: ("fold" | "raise")[]) => {
      const m = new Memory();
      answers.forEach((answer, i) => {
        const d = deal(cards, 0, i, 0);
        d.apply(A.ENVIDO);
        if (answer === "fold") d.apply(A.NO_QUIERO);
        else {
          d.apply(A.REAL_ENVIDO);
          d.apply(A.QUIERO);
        }
        m.see(observe(d, 0, obs));
      });
      m.see(observe(deal(cards, 0, answers.length, 0), 0, obs));
      const totals = new Float32Array(MEMORY);
      const recent = new Float32Array(RECENT);
      m.write(totals, 0);
      m.writeRecent(recent, 0);
      return { totals: [...totals], recent: [...recent] };
    };
    const trap = remember(["fold", "fold", "raise", "raise"]);
    const reverse = remember(["raise", "raise", "fold", "fold"]);
    expect(trap.totals).toEqual(reverse.totals);
    const [, envido, raised, folded] = trap.recent;
    expect(raised).toBeCloseTo(0.64);
    expect(folded).toBeCloseTo(0.36 * 0.64);
    expect(envido).toBeCloseTo(raised); // the raise is its only call
    expect(reverse.recent[2]).toBeCloseTo(folded);
    expect(reverse.recent[3]).toBeCloseTo(raised);
  });

  it("with clutch, never fold when no quiero hands the rival the match", () => {
    // A net that always wants to fold.
    const net = new Net(4);
    const [, , , b2] = net.offsets;
    net.w[b2 + 6] = 10;
    const weights = net.toString();
    const cards = [
      c(4, "cup"),
      c(5, "club"),
      c(6, "sword"),
      c(7, "coin"),
      c(2, "cup"),
      c(4, "club"),
    ];
    const d = deal(cards, 0, 23, 29); // the rival, seat 1, is at 29
    d.apply(A.ENVIDO);
    d.apply(A.FALTA_ENVIDO); // a no quiero gives seat 1 the envido's 2 points: the match
    const folds = new RlBot({ hidden: 4, weights });
    const clutch = new RlBot({ hidden: 4, weights, clutch: 1 });
    expect(act(folds, d)).toBe(A.NO_QUIERO);
    expect(act(clutch, d)).not.toBe(A.NO_QUIERO);
    expect(act(clutch, d)).not.toBe(A.DECK);
    // Far from the end, the same fold is allowed.
    const early = deal(cards, 0, 10, 12);
    early.apply(A.ENVIDO);
    early.apply(A.FALTA_ENVIDO);
    expect(act(clutch, early)).toBe(A.NO_QUIERO);
  });

  it("read its input size from the weights, with or without memory", () => {
    const bot = new RlBot({ hidden: 4, memory: 1 });
    expect(bot.net.inputs).toBe(FEATURES + MEMORY);
    const again = new RlBot({ hidden: 4, weights: bot.net.toString() });
    expect(again.memory).not.toBeNull();
    expect(new RlBot({ hidden: 4 }).memory).toBeNull();
  });
});

describe("styles", () => {
  it("play legal moves through whole matches", () => {
    const specs = [
      { family: "maniac" },
      { family: "passive" },
      { family: "scorekeeper" },
      { family: "mirror" },
      { family: "noisy", params: { base: '{"family":"mirror"}', epsilon: 0.3 } },
    ];
    const rng = new Rng(5);
    const obs = new Observation();
    for (const spec of specs) {
      const bots = [build(spec), build({ family: "random" })];
      bots[0].reset?.();
      const p = new Match(30, 0);
      while (!p.finished) {
        const d = p.deal(rng);
        while (!d.finished) {
          const o = observe(d, d.toAct, obs);
          const a = bots[d.toAct].act(o, rng);
          expect(o.isLegal(a)).toBe(true);
          d.apply(a);
        }
        p.close();
      }
    }
  });
});

describe("tempers", () => {
  const seat0 = (hand: number[]) => [...hand, c(3, "cup"), c(6, "cup"), c(12, "cup")];
  const bot = (params: Record<string, number>) =>
    build({ family: "temper", params: { risk: 0, greed: 0, trap: 0, bluff: 0, ...params } });

  it("risk more when losing near the end and less when winning, not before", () => {
    const cards = seat0([c(2, "coin"), c(4, "cup"), c(5, "club")]);
    expect(standing(deal(cards, 0, 5, 14), 0)).toBeCloseTo(0);
    expect(standing(deal(cards, 0, 20, 27), 0)).toBe(-1);
    expect(standing(deal(cards, 0, 27, 20), 0)).toBe(1);
    // The rival, hand, sings truco: how many hands each pays over the same deals.
    const pays = (risk: number, mine: number, theirs: number) => {
      const rng = new Rng(5);
      const who = bot({ risk });
      let paid = 0;
      for (let i = 0; i < 400; i++) {
        const p = new Match(30, 0);
        p.score[0] = mine;
        p.score[1] = theirs;
        const d = p.deal(rng);
        expect(d.opener).toBe(1);
        d.apply(A.TRUCO);
        if (act(who, d) !== A.NO_QUIERO) paid++;
      }
      return paid;
    };
    expect(pays(1, 17, 23)).toBeGreaterThan(pays(0, 17, 23));
    expect(pays(1, 27, 20)).toBeLessThan(pays(0, 27, 20));
    expect(pays(1, 5, 12)).toBe(pays(0, 5, 12));
  });

  it("raise a strong hand with greed, and with a trap wait for the rival's envido", () => {
    const strong = seat0([c(7, "coin"), c(6, "coin"), c(4, "club")]); // 33 of tally
    expect(act(bot({}), deal(strong))).not.toBe(A.TRUCO);
    expect([A.ENVIDO, A.FALTA_ENVIDO]).toContain(act(bot({}), deal(strong)));
    const trapped = act(bot({ trap: 1 }), deal(strong));
    expect(trapped).toBeLessThan(A.ENVIDO); // hand: it plays a card and waits
    const d = deal(strong, 1);
    d.apply(A.ENVIDO);
    expect([A.REAL_ENVIDO, A.FALTA_ENVIDO]).toContain(act(bot({ trap: 1 }), d));
  });

  it("falta lover sings the falta on anything, and folds a weak truco", () => {
    const weak = seat0([c(4, "cup"), c(5, "club"), c(6, "sword")]);
    const faltaLover = build({ family: "falta-lover" });
    expect(act(faltaLover, deal(weak))).toBe(A.FALTA_ENVIDO);
    const d = deal(weak, 1);
    d.apply(c(3, "cup"));
    d.apply(c(4, "cup"));
    d.apply(A.TRUCO);
    expect(act(faltaLover, d)).toBe(A.NO_QUIERO);
  });

  it("never refuse when that alone loses the match", () => {
    const d = deal(seat0([c(4, "coin"), c(5, "club"), c(6, "sword")]), 1, 20, 29);
    d.apply(A.TRUCO);
    for (const spec of TEMPERS) expect(act(build(spec), d)).not.toBe(A.NO_QUIERO);
  });
});

describe("sparring", () => {
  it("play legal moves through whole matches", () => {
    const specs: BotSpec[] = [
      { family: "trapper" },
      { family: "reckoner" },
      { family: "shover" },
      { family: "chameleon", params: { every: 1 } },
      { family: "straight" },
      { family: "straight", params: { warm: 4 } },
      { family: "lock", params: { base: '{"family":"maniac"}' } },
      ...TEMPERS,
      { family: "falta-lover" },
    ];
    const rng = new Rng(7);
    const obs = new Observation();
    for (const spec of specs) {
      const bots = [build(spec), build({ family: "random" })];
      bots[0].reset?.();
      const p = new Match(30, 0);
      while (!p.finished) {
        const d = p.deal(rng);
        while (!d.finished) {
          const o = observe(d, d.toAct, obs);
          const a = bots[d.toAct].act(o, rng);
          expect(o.isLegal(a)).toBe(true);
          d.apply(a);
        }
        p.close();
      }
    }
  });

  it("trapper sings truco on a weak hand and waits on a strong one", () => {
    const strong = deal([
      c(1, "sword"),
      c(1, "club"),
      c(4, "cup"),
      c(4, "coin"),
      c(5, "cup"),
      c(6, "coin"),
    ]);
    const bluffer = build({ family: "trapper", params: { bluff: 1, envido_bluff: 0 } });
    expect(act(bluffer, strong)).not.toBe(A.TRUCO);
    const weak = deal([
      c(4, "cup"),
      c(5, "coin"),
      c(6, "club"),
      c(1, "sword"),
      c(1, "club"),
      c(7, "sword"),
    ]);
    expect(act(bluffer, weak)).toBe(A.TRUCO);
  });

  it("straight raises an envido to real only with a big tally, and pays a raise only with one", () => {
    const straight = build({ family: "straight" });
    const big = deal([
      c(4, "cup"),
      c(5, "club"),
      c(6, "sword"),
      c(7, "coin"),
      c(6, "coin"),
      c(4, "club"),
    ]);
    big.apply(A.ENVIDO); // seat 0, hand
    expect(act(straight, big)).toBe(A.REAL_ENVIDO); // 33
    const small = deal([
      c(4, "cup"),
      c(5, "club"),
      c(6, "sword"),
      c(7, "coin"),
      c(2, "cup"),
      c(4, "club"),
    ]);
    small.apply(A.ENVIDO);
    expect(act(straight, small)).toBe(A.NO_QUIERO); // 7
    // 27 against a real envido: not enough to pay a raise; 33 is.
    const mid = deal([
      c(4, "cup"),
      c(5, "club"),
      c(6, "sword"),
      c(7, "coin"),
      c(12, "coin"),
      c(4, "club"),
    ]);
    mid.apply(A.REAL_ENVIDO);
    expect(act(straight, mid)).toBe(A.NO_QUIERO);
    const top = deal([
      c(4, "cup"),
      c(5, "club"),
      c(6, "sword"),
      c(7, "coin"),
      c(6, "coin"),
      c(4, "club"),
    ]);
    top.apply(A.REAL_ENVIDO);
    expect(act(straight, top)).toBe(A.QUIERO);
  });

  it("heater (straight with warm) keeps a big tally quiet leading, waiting to raise", () => {
    const warm = build({ family: "straight", params: { warm: 4 } });
    // Seat 0, hand, holds 33: plain straight sings it, heater plays a card.
    const big = [
      c(7, "coin"),
      c(6, "coin"),
      c(4, "club"),
      c(4, "cup"),
      c(5, "club"),
      c(6, "sword"),
    ];
    expect(act(build({ family: "straight" }), deal(big))).toBe(A.ENVIDO);
    const move = act(warm, deal(big));
    expect(move).toBeLessThan(A.ENVIDO);
    // Then the rival's envido meets a real envido.
    const d = deal(big);
    d.apply(move);
    d.apply(A.ENVIDO);
    expect(act(warm, d)).toBe(A.REAL_ENVIDO);
  });
});

describe("locks", () => {
  // Seat 0 leads with the 7 of swords and two low cards; seat 1 holds the two anchos.
  const cards = [
    c(7, "sword"),
    c(4, "cup"),
    c(5, "cup"),
    c(1, "sword"),
    c(1, "club"),
    c(6, "coin"),
  ];

  it("solve the card play exactly once the rival has shown a card", () => {
    const d = deal(cards);
    expect(solve(observe(d, 0, new Observation())).hands).toBe(0); // three cards hidden: not solved
    d.apply(c(4, "cup"));
    d.apply(c(1, "sword")); // the last to play wins the first round with the ancho
    d.apply(c(1, "club")); // and leads the ancho of clubs: seat 0 can't beat it
    const s = solve(observe(d, 0, new Observation()));
    expect(s.hands).toBe(35); // one card hidden, any of the 35 unseen
    expect(s.wins).toBe(0);
  });

  it("only count the rival hands that fit the tally they said (11.5)", () => {
    const d = deal(cards, 1);
    d.apply(A.ENVIDO);
    d.apply(A.QUIERO); // seat 1 (hand) says its tally: the 6 de coin alone, 6
    d.apply(c(6, "coin"));
    const free = new Duel().copyFrom(d);
    free.said[1] = -1;
    const said = solve(observe(d, 0, new Observation()));
    const blind = solve(observe(free, 0, new Observation()));
    expect(said.hands).toBeGreaterThan(0);
    expect(said.hands).toBeLessThan(blind.hands);
  });

  it("lock raises a sure win and stops paying to see a sure loss", () => {
    const won = deal([
      c(1, "sword"),
      c(1, "club"),
      c(4, "cup"),
      c(4, "coin"),
      c(5, "coin"),
      c(6, "coin"),
    ]);
    won.apply(c(4, "cup"));
    won.apply(c(6, "coin")); // the last to play wins with a 6 and leads again
    won.apply(c(5, "coin"));
    const passive = build({ family: "lock", params: { base: '{"family":"passive"}' } });
    expect(act(passive, won)).toBe(A.TRUCO); // both anchos left against one hidden card
    // The rival won the first round and I the second; my 4 leads the third, and any card
    // the rival holds wins or ties it (a tie goes to the first round's winner, 7.6).
    const lost = deal([
      c(6, "cup"),
      c(7, "sword"),
      c(4, "coin"),
      c(1, "sword"),
      c(5, "cup"),
      c(6, "coin"),
    ]);
    for (const a of [c(6, "cup"), c(1, "sword"), c(5, "cup"), c(7, "sword"), c(4, "coin")])
      lost.apply(a);
    lost.apply(A.TRUCO);
    const caller = build({
      family: "lock",
      params: { base: '{"family":"threshold","params":{"truco_accept_threshold":0}}' },
    });
    expect(act(caller, lost)).toBe(A.NO_QUIERO);
    const plain = build({ family: "threshold", params: { truco_accept_threshold: 0 } });
    expect(act(plain, lost)).toBe(A.QUIERO);
  });
});

describe("trap (note 0066)", () => {
  const trap = (params: Record<string, number> = {}) =>
    build({ family: "trap", params: { base: '{"family":"smart"}', ...params } });

  /** Seat 0 wins the first round, loses the second; seat 1 leads the last with a truco. */
  function lastRound(mine: number): Duel {
    const d = deal([c(12, "coin"), c(4, "cup"), mine, c(11, "cup"), c(6, "coin"), c(5, "cup")]);
    for (const a of [c(12, "coin"), c(11, "cup"), c(4, "cup"), c(6, "coin"), A.TRUCO]) {
      d.apply(a);
    }
    return d;
  }

  it("raises a last-round truco with a 2 or better before the rival's card is seen", () => {
    expect(act(trap(), lastRound(c(2, "sword")))).toBe(A.RETRUCO);
    expect(act(trap(), lastRound(c(1, "sword")))).toBe(A.RETRUCO);
  });

  it("leaves weaker cards to the base", () => {
    const d = lastRound(c(10, "club"));
    expect(act(trap(), d)).toBe(act(build({ family: "smart" }), d));
    expect(act(trap({ raise: 0 }), lastRound(c(1, "sword")))).toBe(
      act(build({ family: "smart" }), lastRound(c(1, "sword"))),
    );
  });
});
