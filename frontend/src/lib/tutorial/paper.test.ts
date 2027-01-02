// @vitest-environment node
import { describe, expect, it } from "vitest";
import paper from "$lib/bots/notebook/research/2026-12-30-state-of-the-bots.md?raw";
import generations from "$lib/bots/notebook/research/figures/generations.svg?raw";
import {
  ABLATION,
  GENERATIONS,
  GUESSES,
  LEAGUE,
  MATCHES,
  ONE_HABIT,
  ORIGINS,
  PLAYERS,
} from "./paper";

/** The cells of a table of the paper, by its number, without its heading. */
function table(n: number): string[][] {
  const after = paper.slice(paper.indexOf(`**Table ${n}.**`));
  const rows = after
    .slice(after.indexOf("\n|"))
    .trimStart()
    .split("\n\n")[0]
    .split("\n")
    .map((row) => row.split("|").slice(1, -1));
  return rows.slice(2).map((row) => row.map((cell) => cell.replaceAll("*", "").trim()));
}
const first = (cell: string) => parseFloat(cell.replace("+", ""));

describe("the paper's numbers", () => {
  it("table 3: what the network has", () => {
    const rows = table(3);
    expect(ABLATION.map(({ pool, heldOut }) => [pool, heldOut])).toEqual(
      [0, 1, 2, 4, 5].map((i) => [first(rows[i][1]), first(rows[i][2])]),
    );
  });

  it("figure 2: the generations", () => {
    const written = [...generations.matchAll(/>(\d\d\.\d)</g)].map((m) => Number(m[1]));
    expect([...GENERATIONS.signals, ...GENERATIONS.shared]).toEqual(written);
  });

  it("table 10: guessing a partner's card", () => {
    expect(GUESSES.map(({ rules, itself }) => [rules, itself])).toEqual(
      table(10).map((row) => row.slice(1).map(Number)),
    );
  });

  it("table 13: one habit changed", () => {
    expect(ONE_HABIT.map(({ wins }) => wins)).toEqual(table(13).map((row) => first(row[1])));
  });

  it("table 15: who beats whom", () => {
    expect(MATCHES).toEqual(
      table(15).map((row) => row.slice(1).map((cell) => (cell === "–" ? null : Number(cell)))),
    );
    expect(MATCHES).toHaveLength(PLAYERS.length);
  });

  it("table 16: a fresh hunter after each round", () => {
    const rounds = LEAGUE.filter(({ id }) => id !== "rule");
    expect(rounds.map(({ runs }) => [...runs])).toEqual(
      table(16).map((row) => row[2].split("/").map(Number)),
    );
    expect(paper).toContain(`It wins ${LEAGUE[1].runs[0]}%`);
  });

  it("table 12 and section 13: where the points come from", () => {
    const [, hunter, champion] = table(12);
    const { envido, truco } = ORIGINS.hunter;
    expect([...envido]).toEqual([Number(hunter[2]), Number(champion[2])]);
    expect([...truco]).toEqual([Number(hunter[3]), Number(champion[3])]);
    const people = ORIGINS.people;
    expect(paper).toContain(
      `took ${people.envido[0]} points from the envido and gave up ${people.envido[1]}`,
    );
    expect(paper).toContain(`level, ${people.truco[0]} to ${people.truco[1]}`);
  });
});
