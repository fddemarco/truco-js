// @vitest-environment node
import { DEFAULT_SCORING } from "./scoring";
import { describe, expect, it } from "vitest";
import type { ScoringInfo } from "$lib/api/client";
import { defaults, nextCalls, parseScoring, removeChain, scoringSetup, setChain } from "./scoring";

const chain = (family: "envido" | "truco", c: string[], quiero: number | null, no: number) => ({
  family,
  chain: c,
  quiero,
  no_quiero: no,
});
const INFO: ScoringInfo = {
  target: 30,
  chains: [
    chain("envido", ["envido"], 2, 1),
    chain("envido", ["real_envido"], 3, 1),
    chain("envido", ["falta_envido"], null, 1),
    chain("envido", ["envido", "envido"], 4, 2),
    chain("envido", ["envido", "real_envido"], 5, 2),
    chain("envido", ["envido", "falta_envido"], null, 2),
    chain("envido", ["real_envido", "falta_envido"], null, 3),
    chain("truco", ["truco"], 2, 1),
    chain("truco", ["retruco"], 3, 1),
    chain("truco", ["truco", "retruco"], 3, 2),
  ],
};

describe("nextCalls", () => {
  it("offers only calls that continue a chain of the same family", () => {
    expect(nextCalls(INFO, "envido", [])).toEqual(["envido", "real_envido", "falta_envido"]);
    expect(nextCalls(INFO, "envido", ["real_envido"])).toEqual(["falta_envido"]);
    expect(nextCalls(INFO, "envido", ["falta_envido"])).toEqual([]);
    expect(nextCalls(INFO, "truco", ["truco"])).toEqual(["retruco"]);
  });
});

describe("defaults", () => {
  it("is the rulebook with nothing configured", () => {
    expect(defaults(INFO, [], ["envido", "real_envido"])).toEqual({ quiero: 5, no_quiero: 2 });
    expect(defaults(INFO, [], ["falta_envido"])).toEqual({ quiero: "falta", no_quiero: 1 });
  });

  it("takes no quiero from the configured chain without its last call", () => {
    const chains = [{ chain: ["truco"], quiero: 4, no_quiero: null }];
    expect(defaults(INFO, chains, ["truco", "retruco"]).no_quiero).toBe(4);
    expect(defaults(INFO, chains, ["retruco"]).no_quiero).toBe(4); // skips the truco (12.3)
  });
});

describe("setChain", () => {
  it("never defines a chain twice", () => {
    let chains = setChain([], ["truco"], { quiero: 3 });
    chains = setChain(chains, ["truco"], { no_quiero: 2 });
    expect(chains).toEqual([{ chain: ["truco"], quiero: 3, no_quiero: 2 }]);
    expect(removeChain(chains, ["truco"])).toEqual([]);
  });
});

describe("scoringSetup", () => {
  it("is null when everything is the rulebook", () => {
    expect(scoringSetup(DEFAULT_SCORING)).toBeNull();
    expect(
      scoringSetup({
        ...DEFAULT_SCORING,
        chains: [{ chain: ["truco"], quiero: null, no_quiero: null }],
      }),
    ).toBeNull();
  });

  it("sends the target and the chains with points", () => {
    const prefs = {
      ...DEFAULT_SCORING,
      target: 18,
      chains: [{ chain: ["truco"], quiero: 3, no_quiero: null }],
    };
    expect(scoringSetup(prefs)).toEqual(prefs);
  });
});

describe("parseScoring", () => {
  it("drops bad entries, clamps the target and keeps a chain once", () => {
    const parsed = parseScoring({
      target: 500,
      chains: [
        { chain: ["truco"], quiero: 3 },
        { chain: ["truco"], quiero: 9 },
        { chain: ["hack"], quiero: 1 },
        { chain: ["envido"], quiero: -2, no_quiero: 1 },
        "junk",
      ],
    });
    expect(parsed).toEqual({
      ...DEFAULT_SCORING,
      target: 60,
      chains: [
        { chain: ["truco"], quiero: 3, no_quiero: null },
        { chain: ["envido"], quiero: null, no_quiero: 1 },
      ],
    });
    expect(parseScoring(null)).toEqual(DEFAULT_SCORING);
  });
});
