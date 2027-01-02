// @vitest-environment node
import { describe, expect, it } from "vitest";
import { grammarFor, matchCall, normalize, similarity, type Legal } from "./calls";

const opening: Legal = {
  kinds: ["truco", "envido", "real_envido", "falta_envido", "fold"],
};
const facingTruco: Legal = {
  kinds: ["quiero", "no_quiero", "retruco", "envido", "fold"],
};
const declaring: Legal = {
  kinds: ["declare", "son_buenas"],
  numbers: Array.from({ length: 34 }, (_, n) => n),
};

describe("normalize", () => {
  it("drops case, accents and punctuation", () => {
    expect(normalize("  ¡Veintitrés!  ")).toBe("veintitres");
    expect(normalize("Me voy al  MAZO.")).toBe("me voy al mazo");
  });
});

describe("grammarFor", () => {
  it("lists only the legal phrases, each once, plus [unk]", () => {
    const g = grammarFor(facingTruco);
    expect(g).toContain("quiero");
    expect(g).toContain("quiero retruco");
    expect(g).not.toContain("truco");
    expect(g.at(-1)).toBe("[unk]");
    expect(new Set(g).size).toBe(g.length);
  });

  it("says the tally as words when declaring", () => {
    expect(grammarFor(declaring)).toContain("treinta y tres");
  });
});

describe("matchCall", () => {
  it("maps exact and short forms to the move", () => {
    expect(matchCall("truco", opening)?.kind).toBe("truco");
    expect(matchCall("retruco", facingTruco)?.kind).toBe("retruco");
    expect(matchCall("mazo", opening)?.kind).toBe("fold");
    expect(matchCall("real en vido", opening)?.kind).toBe("real_envido");
  });

  it("tells quiero from no quiero and quiero retruco", () => {
    expect(matchCall("quiero", facingTruco)?.kind).toBe("quiero");
    expect(matchCall("no quiero", facingTruco)?.kind).toBe("no_quiero");
    expect(matchCall("quiero retruco", facingTruco)?.kind).toBe("retruco");
  });

  it("only matches legal moves", () => {
    // Truco can't be sung back at a truco: the closest legal phrase is too far.
    expect(matchCall("vale cuatro", facingTruco)).toBeNull();
  });

  it("reads the tally", () => {
    expect(matchCall("veintisiete", declaring)).toMatchObject({ kind: "declare", number: 27 });
    expect(matchCall("treinta y uno", declaring)).toMatchObject({ number: 31 });
    expect(matchCall("son buenas", declaring)?.kind).toBe("son_buenas");
  });

  it("matches nothing for silence or unknown words", () => {
    expect(matchCall("", opening)).toBeNull();
    expect(matchCall("[unk]", opening)).toBeNull();
    expect(matchCall("pasame el mate", opening)).toBeNull();
  });

  it("tolerates a letter or two off", () => {
    expect(similarity("embido", "envido")).toBeGreaterThan(0.8);
    expect(matchCall("trucoo", opening)?.kind).toBe("truco");
  });
});
