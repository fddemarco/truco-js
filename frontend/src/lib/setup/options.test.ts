// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEFAULT_SCORING } from "$lib/scoring";
import { fromOptions, toOptions, type RoomSetup } from "./options";

const base: RoomSetup = { size: 2, soloRedondas: false, mode: "strict", party: "off" };
const rest = { team_names: null, speed: "normal" as const };

describe("a room's options", () => {
  it.each([
    [{ size: 2 }, "pica_pica"],
    [{ size: 4 }, "parejas_pica_pica"],
    [{ size: 4, soloRedondas: true }, "parejas"],
    [{ size: 6 }, "reglamento"],
    [{ size: 6, soloRedondas: true, mode: "interactive", party: "caos" }, "redonda"],
  ] as const)("say %o as a format, and back", (changes, format) => {
    const setup = { ...base, ...changes };
    const options = toOptions(setup, DEFAULT_SCORING, rest);
    expect(options.format).toBe(format);
    expect(fromOptions(options, false)).toEqual({ setup, scoring: DEFAULT_SCORING });
  });

  it("keep the player's solo redondas while it is one against one", () => {
    const options = toOptions(base, DEFAULT_SCORING, rest);
    expect(fromOptions(options, true).setup.soloRedondas).toBe(true);
  });

  it("carry the points of each canto", () => {
    const scoring = { ...DEFAULT_SCORING, target: 15 } as typeof DEFAULT_SCORING;
    expect(fromOptions(toOptions(base, scoring, rest), false).scoring.target).toBe(15);
  });
});
