// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEFAULT_SCORING, parseScoring, scoringSetup, setChain } from "$lib/scoring";
import {
  envidoFlat,
  ownChains,
  setEnvidoFlat,
  variantsOf,
  versionOf,
  VERSIONS,
  withVersion,
} from "./variants";

describe("truco's versions", () => {
  it.each(VERSIONS)("%s is told by what it sets, also once stored", (id) => {
    const set = withVersion(DEFAULT_SCORING, id);
    expect(versionOf(set)).toBe(id);
    expect(versionOf(parseScoring(JSON.parse(JSON.stringify(set))))).toBe(id);
    expect(withVersion(set, "reglamento")).toEqual(DEFAULT_SCORING);
  });

  it("the reglamento sends nothing", () => {
    expect(scoringSetup(withVersion(DEFAULT_SCORING, "reglamento"))).toBeNull();
    expect(scoringSetup(withVersion(DEFAULT_SCORING, "cordobes"))).toMatchObject({ flor: true });
  });

  it("keep the partido's length, but for the Bonaerense's 40", () => {
    const short = { ...DEFAULT_SCORING, target: 15 };
    expect(withVersion(short, "cordobes").target).toBe(15);
    const forty = withVersion(short, "bonaerense");
    expect(forty.target).toBe(40);
    expect(versionOf({ ...forty, target: 30 })).toBeNull();
    expect(withVersion(forty, "cordobes").target).toBe(30);
  });

  it("a canto's points changed by hand make it a mix", () => {
    const set = withVersion(DEFAULT_SCORING, "tucumano");
    const chains = setChain(set.chains, ["truco"], { quiero: 3 });
    expect(versionOf({ ...set, chains })).toBeNull();
    expect(ownChains({ ...set, chains })).toHaveLength(1);
  });
});

describe("the pica-pica by difference", () => {
  const set = { ...DEFAULT_SCORING, pica_pica: "diferencia" as const };

  it("is a variant of no version, sent and kept", () => {
    expect(variantsOf(set)).toEqual(["diferencia"]);
    expect(versionOf(set)).toBeNull();
    expect(scoringSetup(set)).toMatchObject({ pica_pica: "diferencia" });
    expect(parseScoring(JSON.parse(JSON.stringify(set)))).toEqual(set);
    expect(withVersion(set, "reglamento")).toEqual(DEFAULT_SCORING);
  });

  it("is off for anything else stored", () => {
    expect(parseScoring({ pica_pica: "otra" }).pica_pica).toBe("suma");
  });
});

describe("the envido that doesn't add up", () => {
  it("goes on and off, and leaves the other chains alone", () => {
    const own = { ...DEFAULT_SCORING, chains: setChain([], ["truco"], { quiero: 3 }) };
    const flat = setEnvidoFlat(own, true);
    expect(envidoFlat(flat)).toBe(true);
    expect(variantsOf(flat)).toEqual(["flat"]);
    expect(flat.chains).toContainEqual({
      chain: ["envido", "real_envido"],
      quiero: 3,
      no_quiero: null,
    });
    expect(setEnvidoFlat(flat, false)).toEqual(own);
  });
});
