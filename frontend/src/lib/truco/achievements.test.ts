// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { GameView } from "$lib/api/client";
import type { Deed } from "$lib/achievements/levels";
import { PICKS } from "$lib/bots/roster";
import achievements from "./achievements";

type Stats = Partial<GameView["player_stats"][number]>;
const NOTHING = {
  truco_calls: 1,
  envido_calls: 0,
  quieros: 0,
  no_quieros: 1,
  decks: 0,
  good_bluffs: 0,
  signals: 0,
  signal_turns: 5,
  signal_hands: 0,
  behind: 0,
  feats: [],
};

function match(stats: Stats[], more: object = {}): GameView {
  return {
    id: "g",
    game: "truco",
    format: stats.length === 2 ? "pica_pica" : "pairs",
    target: 30,
    lower_half_max: 15,
    score: [30, 20],
    result: { winner: 0 },
    seats: stats.map((_, seat) => ({ seat, team: seat % 2 })),
    player_stats: stats.map((s, seat) => ({ ...NOTHING, seat, ...s })),
    ...more,
  } as unknown as GameView;
}
const deeds = async (view: GameView, seats = [0], bots: Record<number, string> = {}) =>
  achievements.deeds(view, { seats, bots });
const ids = (all: Deed[]) => all.map((d) => d.id);

it("a win counts for its format", async () => {
  expect(ids(await deeds(match([{}, {}])))).toEqual(expect.arrayContaining(["winner", "soloist"]));
  expect(ids(await deeds(match([{}, {}]), [1]))).not.toContain("winner");
});

it("quieros, no quieros and calls count for whoever has the most, a tie too", async () => {
  const view = match([
    { quieros: 4, no_quieros: 1, truco_calls: 2, envido_calls: 3 },
    { quieros: 4, no_quieros: 2, truco_calls: 4, envido_calls: 0 },
  ]);
  expect(await deeds(view)).toEqual(
    expect.arrayContaining([
      { id: "aggressive", add: 4 },
      { id: "loud", add: 5 },
    ]),
  );
  expect(ids(await deeds(view))).not.toContain("prudent");
  expect(await deeds(view, [1])).toContainEqual({ id: "prudent", add: 2 });
});

describe("señas", () => {
  const win = async (mine: Stats, seats = [0]) =>
    ids(await deeds(match([mine, {}, mine, {}]), seats));

  it("every hand, or none at all", async () => {
    expect(await win({ signal_hands: 5, signals: 9 })).toContain("truco_face");
    expect(await win({ signal_hands: 4, signals: 9 })).not.toContain("truco_face");
    expect(await win({})).toContain("poker_face");
    expect(await win({ signals: 1 })).not.toContain("poker_face");
  });

  it("not alone, nor playing the whole team, nor in a game that didn't count them", async () => {
    expect(await win({}, [0, 2])).not.toContain("poker_face");
    expect(await win({ signal_turns: 0 })).not.toContain("poker_face");
    const alone = ids(await deeds(match([{ signal_turns: 0 }, {}])));
    expect(alone).not.toContain("poker_face");
  });
});

describe("rivals", () => {
  it("a bot counts by its name, and a champion by its title", async () => {
    const against = (bot: string) => deeds(match([{}, {}]), [0], { 1: bot });
    expect(await against("fox")).toContainEqual({ id: "know_them_all", meet: "fox" });
    expect(ids(await against("fox"))).not.toContain("heads_up");
    expect(await against("deep-32-long~10")).toContainEqual({ id: "heads_up", reach: 3 });
    expect(await against("rl-maniac2-mem")).toContainEqual({ id: "heads_up", reach: 4 });
    expect(ids(await against("somebody-else"))).not.toContain("know_them_all");
  });

  it("knowing them all is every bot on the list", () => {
    const all = achievements.list.find((a) => a.id === "know_them_all")!;
    expect(all.levels.at(-1)!.goal).toBe(PICKS.length);
  });

  it("a team of champions is worth its weakest, with none on mine", async () => {
    const table = match([{}, {}, {}, {}]);
    const rivals = { 1: "team:champion", 3: "team:champion~25" };
    expect(await deeds(table, [0], { ...rivals, 2: "team:sheriff@live" })).toContainEqual({
      id: "team_duel",
      reach: 2,
    });
    for (const bots of [
      { ...rivals, 2: "team:champion~50" },
      { ...rivals, 3: "team:sheriff@live" },
      { 1: "team:champion" }, // a person in the other seat
    ])
      expect(ids(await deeds(table, [0], bots as Record<number, string>))).not.toContain(
        "team_duel",
      );
  });
});

describe("hazañas", () => {
  const FEATS = achievements.list.filter((a) => a.group === "feats").map((a) => a.id);
  const done = async (mine: Stats, more: object = {}, seats = [0]) =>
    ids(await deeds(match([mine, {}], more), seats)).filter((id) => FEATS.includes(id));

  it("none in a normal win", async () => {
    expect(await done({})).toEqual([]);
  });

  it.each([
    ["no_backing_down", { no_quieros: 0 }, {}],
    ["silent", { truco_calls: 0 }, {}],
    ["not_even_halfway", {}, { score: [30, 15] }],
    ["by_a_hair", {}, { score: [30, 29] }],
    ["back_from_the_dead", { behind: 15 }, {}],
    ["master_of_deceit", { feats: ["master_of_deceit"] }, {}],
    ["famous_hand", { feats: ["famous_hand"] }, { result: { winner: 1 } }],
  ])("%s", async (id, mine, more) => {
    expect(await done(mine as Stats, more)).toEqual([id]);
  });

  it("a rival at zero is still in the lower half too", async () => {
    expect(await done({}, { score: [30, 0] })).toEqual(["not_even_halfway", "thrashing"]);
  });

  it("only winning, where winning is what they are about", async () => {
    expect(
      await done({ no_quieros: 0, truco_calls: 0, behind: 20 }, { result: { winner: 1 } }),
    ).toEqual([]);
  });

  it("not in a short match", async () => {
    const mine = { feats: ["famous_hand"], truco_calls: 0 };
    expect(await done(mine, { target: 15 })).toEqual([]);
  });
});
