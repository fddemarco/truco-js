import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_TIMING, stepBeats } from "./animation";
import type { StepView } from "./api/client";
import { choose, readChosen } from "./flags";
import { GAME_TIMES } from "./gameTimes";
import { emptyDraft } from "./published";
import { forgetTimes, setTime, timeOfKind, timesOf } from "./times.svelte";
import TRUCO from "./truco/times";

afterEach(() => {
  choose({ as: "site", draft: emptyDraft() });
  forgetTimes();
});

const said = (kind: string, cantoMs = DEFAULT_TIMING.cantoMs) =>
  stepBeats(
    [{ index: 0, seat: 0, events: [{ kind, seat: 0 }], view: {} } as unknown as StepView],
    new Set(),
    { ...DEFAULT_TIMING, cantoMs },
  )[0].ms;

describe("the times of a game", () => {
  it("change the next event of their own, and no other", () => {
    setTime("truco", "envido", 1100, TRUCO.envido.ms);
    expect(said("envido")).toBe(1100);
    expect(said("truco")).toBe(TRUCO.truco.ms);
    // The player's own setting is how many times that.
    expect(said("envido", DEFAULT_TIMING.cantoMs * 2)).toBe(2200);
  });

  it("are kept in the draft, until they are the game's own again", () => {
    setTime("truco", "envido", 1100, TRUCO.envido.ms);
    expect(readChosen().draft.times).toEqual({ truco: { envido: 1100 } });
    setTime("truco", "envido", TRUCO.envido.ms, TRUCO.envido.ms);
    expect(readChosen().draft.times).toEqual({});
  });

  it("are set apart for two games at the same table", () => {
    setTime("conga", "cut", 2000, GAME_TIMES.conga.cut.ms);
    expect(timesOf("conga", GAME_TIMES.conga).cut).toBe(2000);
    expect(timesOf("chinchon", GAME_TIMES.chinchon).cut).toBe(GAME_TIMES.chinchon.cut.ms);
  });
});

it.each(Object.entries(GAME_TIMES))("%s has at most one time for each event", (_, times) => {
  const kinds = Object.entries(times).flatMap(([key, time]) => time.kinds ?? [key]);
  expect(new Set(kinds).size).toBe(kinds.length);
  for (const [key, time] of Object.entries(times))
    for (const kind of time.kinds ?? [key]) expect(timeOfKind(times, kind)).toBe(key);
});
