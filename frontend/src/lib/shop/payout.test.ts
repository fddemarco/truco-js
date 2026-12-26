import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Published } from "$lib/published";
import type { TableView } from "$lib/table/types";
import { dayOf, FIRST_WIN, PAYOUTS, payFor, PLAYED, WIN } from "./payout";
import { earnedIn, emptyPurse } from "./purse.svelte";

const TODAY = new Date(2026, 11, 24, 23, 50);
const TOMORROW = new Date(2026, 11, 25, 0, 10);

/** A truco won by team 0, with a seat per team in turns. */
const over = (id: string, more: object = {}): TableView =>
  ({
    id,
    game: "truco",
    target: 30,
    result: { winner: 0 },
    seats: [0, 1, 0, 1].map((team, seat) => ({ seat, team })),
    ...more,
  }) as unknown as TableView;

beforeEach(emptyPurse);
afterEach(emptyPurse);

describe("what a game pays", () => {
  it("is more for a win, and more still for the day's first", () => {
    payFor(over("first"), [0], [], TODAY);
    payFor(over("second"), [0], [], TODAY);
    payFor(over("lost"), [1], [], TODAY);
    payFor(over("next day"), [2], [], TOMORROW);
    expect(["first", "second", "lost", "next day"].map(earnedIn)).toEqual([
      WIN + FIRST_WIN,
      WIN,
      PLAYED,
      WIN + FIRST_WIN,
    ]);
  });

  it("is half for a game half as long", () => {
    payFor(over("short", { target: 15 }), [1], [], TODAY);
    expect(earnedIn("short")).toBe(PLAYED / 2);
  });

  it("is nothing for one that goes on, was left early or was only watched", () => {
    payFor(over("on", { result: null }), [0], [], TODAY);
    payFor(over("left", { ended: { winners: [0] } }), [0], [], TODAY);
    payFor(over("watched"), [], [], TODAY);
    expect(["on", "left", "watched"].map(earnedIn)).toEqual([null, null, null]);
  });

  it("is for having played on a shared phone, where someone always wins", () => {
    payFor(over("shared"), [0, 1], [], TODAY);
    expect(earnedIn("shared")).toBe(PLAYED);
  });

  it("is a win for one person playing a whole team", () => {
    payFor(over("team"), [0, 2], [0, 2], TODAY);
    expect(earnedIn("team")).toBe(WIN + FIRST_WIN);
  });

  it("counts the days where the player is", () => {
    expect([dayOf(TODAY), dayOf(TOMORROW)]).toEqual(["2026-12-24", "2026-12-25"]);
  });

  it("is known for every game that was released in the app", () => {
    const { games } = JSON.parse(readFileSync("src/lib/published.json", "utf8")) as Published;
    for (const [id, state] of Object.entries(games))
      if (state === "ready") expect(PAYOUTS[id], id).toBeDefined();
  });
});
