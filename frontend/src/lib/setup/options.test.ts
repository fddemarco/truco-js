// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEFAULT_SCORING } from "$lib/scoring";
import { fromOptions, toOptions, type RoomSetup } from "./options";

const base: RoomSetup = { size: 2, soloFullTables: false, mode: "strict" };
const rest = { team_names: null, speed: "normal" as const };

describe("a room's options", () => {
  it.each([
    [{ size: 2 }, "pica_pica"],
    [{ size: 4 }, "pairs_pica_pica"],
    [{ size: 4, soloFullTables: true }, "pairs"],
    [{ size: 6 }, "rulebook"],
    [{ size: 6, soloFullTables: true, mode: "interactive" }, "full_table"],
  ] as const)("say %o as a format, and back", (changes, format) => {
    const setup = { ...base, ...changes };
    const options = toOptions(setup, DEFAULT_SCORING, rest);
    expect(options.format).toBe(format);
    expect(fromOptions(options, false)).toEqual({ setup, scoring: DEFAULT_SCORING });
  });

  it("keep the player's solo full tables while it is one against one", () => {
    const options = toOptions(base, DEFAULT_SCORING, rest);
    expect(fromOptions(options, true).setup.soloFullTables).toBe(true);
  });

  it("carry the points of each call", () => {
    const scoring = { ...DEFAULT_SCORING, target: 15 } as typeof DEFAULT_SCORING;
    expect(fromOptions(toOptions(base, scoring, rest), false).scoring.target).toBe(15);
  });
});
