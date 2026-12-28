// @vitest-environment node
import { describe, expect, it } from "vitest";
import { grammarFor, matchCanto, normalize, similarity, type Legal } from "./cantos";

const opening: Legal = {
  kinds: ["truco", "envido", "real_envido", "falta_envido", "me_voy_al_mazo"],
};
const facingTruco: Legal = {
  kinds: ["quiero", "no_quiero", "retruco", "envido", "me_voy_al_mazo"],
};
const declaring: Legal = {
  kinds: ["declarar", "son_buenas"],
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

  it("says the tanto as words when declaring", () => {
    expect(grammarFor(declaring)).toContain("treinta y tres");
  });
});

describe("matchCanto", () => {
  it("maps exact and short forms to the move", () => {
    expect(matchCanto("truco", opening)?.kind).toBe("truco");
    expect(matchCanto("retruco", facingTruco)?.kind).toBe("retruco");
    expect(matchCanto("mazo", opening)?.kind).toBe("me_voy_al_mazo");
    expect(matchCanto("real en vido", opening)?.kind).toBe("real_envido");
  });

  it("tells quiero from no quiero and quiero retruco", () => {
    expect(matchCanto("quiero", facingTruco)?.kind).toBe("quiero");
    expect(matchCanto("no quiero", facingTruco)?.kind).toBe("no_quiero");
    expect(matchCanto("quiero retruco", facingTruco)?.kind).toBe("retruco");
  });

  it("only matches legal moves", () => {
    // Truco can't be sung back at a truco: the closest legal phrase is too far.
    expect(matchCanto("vale cuatro", facingTruco)).toBeNull();
  });

  it("reads the tanto", () => {
    expect(matchCanto("veintisiete", declaring)).toMatchObject({ kind: "declarar", number: 27 });
    expect(matchCanto("treinta y uno", declaring)).toMatchObject({ number: 31 });
    expect(matchCanto("son buenas", declaring)?.kind).toBe("son_buenas");
  });

  it("matches nothing for silence or unknown words", () => {
    expect(matchCanto("", opening)).toBeNull();
    expect(matchCanto("[unk]", opening)).toBeNull();
    expect(matchCanto("pasame el mate", opening)).toBeNull();
  });

  it("tolerates a letter or two off", () => {
    expect(similarity("embido", "envido")).toBeGreaterThan(0.8);
    expect(matchCanto("trucoo", opening)?.kind).toBe("truco");
  });
});
