// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { GameView } from "$lib/api/client";
import type { Deed } from "$lib/achievements/levels";
import { PICKS } from "$lib/bots/roster";
import achievements from "./achievements";

type Stats = Partial<GameView["player_stats"][number]>;
const NOTHING = {
  truco_cantos: 1,
  envido_cantos: 0,
  quieros: 0,
  no_quieros: 1,
  mazos: 0,
  good_bluffs: 0,
  senas: 0,
  sena_turns: 5,
  sena_manos: 0,
  behind: 0,
  feats: [],
};

function partido(stats: Stats[], more: object = {}): GameView {
  return {
    id: "g",
    game: "truco",
    format: stats.length === 2 ? "pica_pica" : "parejas",
    target: 30,
    malas_max: 15,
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

it("a win counts for its format, and in Modo Fiesta", async () => {
  expect(ids(await deeds(partido([{}, {}])))).toEqual(
    expect.arrayContaining(["ganador", "solista"]),
  );
  expect(ids(await deeds(partido([{}, {}], { party: {} })))).toContain("fiestero");
  expect(ids(await deeds(partido([{}, {}]), [1]))).not.toContain("ganador");
});

it("quieros, no quieros and cantos count for whoever has the most, a tie too", async () => {
  const view = partido([
    { quieros: 4, no_quieros: 1, truco_cantos: 2, envido_cantos: 3 },
    { quieros: 4, no_quieros: 2, truco_cantos: 4, envido_cantos: 0 },
  ]);
  expect(await deeds(view)).toEqual(
    expect.arrayContaining([
      { id: "agresivo", add: 4 },
      { id: "ruidoso", add: 5 },
    ]),
  );
  expect(ids(await deeds(view))).not.toContain("prudente");
  expect(await deeds(view, [1])).toContainEqual({ id: "prudente", add: 2 });
});

describe("señas", () => {
  const win = async (mine: Stats, seats = [0]) =>
    ids(await deeds(partido([mine, {}, mine, {}]), seats));

  it("every mano, or none at all", async () => {
    expect(await win({ sena_manos: 5, senas: 9 })).toContain("cara_de_truco");
    expect(await win({ sena_manos: 4, senas: 9 })).not.toContain("cara_de_truco");
    expect(await win({})).toContain("cara_de_poker");
    expect(await win({ senas: 1 })).not.toContain("cara_de_poker");
  });

  it("not alone, nor playing the whole team, nor in a game that didn't count them", async () => {
    expect(await win({}, [0, 2])).not.toContain("cara_de_poker");
    expect(await win({ sena_turns: 0 })).not.toContain("cara_de_poker");
    const alone = ids(await deeds(partido([{ sena_turns: 0 }, {}])));
    expect(alone).not.toContain("cara_de_poker");
  });
});

describe("rivals", () => {
  it("a bot counts by its name, and a champion by its title", async () => {
    const against = (bot: string) => deeds(partido([{}, {}]), [0], { 1: bot });
    expect(await against("zorro")).toContainEqual({ id: "los_conozco_a_todos", meet: "zorro" });
    expect(ids(await against("zorro"))).not.toContain("mano_a_mano");
    expect(await against("deep-32-long~10")).toContainEqual({ id: "mano_a_mano", reach: 3 });
    expect(await against("rl-maniac2-mem")).toContainEqual({ id: "mano_a_mano", reach: 4 });
    expect(ids(await against("somebody-else"))).not.toContain("los_conozco_a_todos");
  });

  it("knowing them all is every bot on the list", () => {
    const all = achievements.list.find((a) => a.id === "los_conozco_a_todos")!;
    expect(all.levels.at(-1)!.goal).toBe(PICKS.length);
  });

  it("a team of champions is worth its weakest, with none on mine", async () => {
    const table = partido([{}, {}, {}, {}]);
    const rivals = { 1: "team:champion", 3: "team:champion~25" };
    expect(await deeds(table, [0], { ...rivals, 2: "team:sheriff@live" })).toContainEqual({
      id: "duelo_de_equipos",
      reach: 2,
    });
    for (const bots of [
      { ...rivals, 2: "team:champion~50" },
      { ...rivals, 3: "team:sheriff@live" },
      { 1: "team:champion" }, // a person in the other seat
    ])
      expect(ids(await deeds(table, [0], bots as Record<number, string>))).not.toContain(
        "duelo_de_equipos",
      );
  });
});

describe("hazañas", () => {
  const HAZANAS = achievements.list.filter((a) => a.group === "hazanas").map((a) => a.id);
  const done = async (mine: Stats, more: object = {}, seats = [0]) =>
    ids(await deeds(partido([mine, {}], more), seats)).filter((id) => HAZANAS.includes(id));

  it("none in a normal win", async () => {
    expect(await done({})).toEqual([]);
  });

  it.each([
    ["sin_achicarse", { no_quieros: 0 }, {}],
    ["mudo", { truco_cantos: 0 }, {}],
    ["ni_a_las_buenas", {}, { score: [30, 15] }],
    ["por_un_pelo", {}, { score: [30, 29] }],
    ["de_entre_los_muertos", { behind: 15 }, {}],
    ["maestro_del_engano", { feats: ["maestro_del_engano"] }, {}],
    ["mano_sonada", { feats: ["mano_sonada"] }, { result: { winner: 1 } }],
  ])("%s", async (id, mine, more) => {
    expect(await done(mine as Stats, more)).toEqual([id]);
  });

  it("a rival at zero is still in malas too", async () => {
    expect(await done({}, { score: [30, 0] })).toEqual(["ni_a_las_buenas", "paliza"]);
  });

  it("only winning, where winning is what they are about", async () => {
    expect(
      await done({ no_quieros: 0, truco_cantos: 0, behind: 20 }, { result: { winner: 1 } }),
    ).toEqual([]);
  });

  it("not in a short partido, nor in Modo Fiesta", async () => {
    const mine = { feats: ["mano_sonada"], truco_cantos: 0 };
    expect(await done(mine, { target: 15 })).toEqual([]);
    expect(await done(mine, { party: {} })).toEqual([]);
  });
});
