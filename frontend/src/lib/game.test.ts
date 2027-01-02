import { describe, expect, it } from "vitest";
import type { GameAction, GameView } from "$lib/api/client";
import {
  cardKeys,
  actionLabel,
  bestSaid,
  tableColumns,
  envidoOrder,
  envidoSaid,
  across,
  pendingCall,
  prompt,
  drawTeamNames,
  fanLayout,
  fanWidth,
  tallyMarks,
  seatsAcross,
  status,
} from "./game";

describe("seating", () => {
  it("puts three per side, with play moving around the table", () => {
    expect(seatsAcross(0)).toEqual([5, 4, 3]);
    expect(seatsAcross(4)).toEqual([2, 1, 0]);
    expect(across(2)).toBe(3); // the last of one side faces the first of the other
    expect(across(1)).toBe(4);
  });
});

describe("actions", () => {
  it("labels actions with game terms", () => {
    expect(
      actionLabel({
        kind: "declare",
        number: 31,
        card: null,
        signal: null,
      }),
    ).toBe("31");
    expect(
      actionLabel({
        kind: "play",
        card: { number: 1, suit: "sword" },
        number: null,
        signal: null,
      }),
    ).toBe("1 de espadas");
  });
});

const act = (kind: GameAction["kind"]): GameAction => ({
  kind,
  card: null,
  number: null,
  signal: null,
});

function table(over: Partial<GameView> = {}): GameView {
  return {
    started: true,
    phase: "playing",
    me: 0,
    to_act: 0,
    can_deal: false,
    result: null,
    seats: Array.from({ length: 6 }, (_, i) => ({ seat: i, name: `P${i}` })),
    team_names: ["Los Pumas", "Los Teros"],
    actions: [],
    pending: [],
    envido_calls: [],
    envido: null,
    truco_level: 0,
    truco_accepted: 0,
    results: [],
    ...over,
  } as unknown as GameView;
}

describe("fanLayout", () => {
  it("overlaps the cards at rest and shows 70 % of each when open", () => {
    const closed = fanLayout(3, false);
    const open = fanLayout(3, true);
    expect(open[1].x - open[0].x).toBeCloseTo(0.7);
    expect(closed[1].x - closed[0].x).toBeCloseTo(0.3);
    expect(open[0].rotate).toBeLessThan(0);
    expect(open[1].rotate).toBe(0);
    expect(open[2].rotate).toBeGreaterThan(0);
    expect(fanWidth(3, true)).toBeCloseTo(2.4);
    expect(fanWidth(0, true)).toBe(0);
  });
});

describe("tallyMarks", () => {
  it("draws a score as squares of five matchsticks", () => {
    expect(tallyMarks(0)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(tallyMarks(13)).toEqual([5, 5, 3, 0, 0, 0]);
    expect(tallyMarks(30)).toEqual([5, 5, 5, 5, 5, 5]);
    expect(tallyMarks(34)).toEqual([5, 5, 5, 5, 5, 5]);
    expect(tallyMarks(12, 18)).toEqual([5, 5, 2, 0]); // a shorter match: fewer squares
    expect(tallyMarks(20, 18)).toEqual([5, 5, 5, 3]);
  });
});

describe("team names", () => {
  it("draws two different names, fresh ones when possible", () => {
    const [a, b] = drawTeamNames(() => 0);
    expect(a).not.toBe(b);
    const again = drawTeamNames(() => 0, [a, b]);
    expect(again).not.toContain(a);
    expect(again).not.toContain(b);
  });
});

describe("prompt", () => {
  it("tells the viewer to play when a card can be played", () => {
    expect(prompt(table({ actions: [act("play"), act("truco")] }))).toMatchObject({
      tone: "go",
      key: "game.prompt.play",
    });
  });

  it("asks for an answer naming the call and who sang it", () => {
    const view = table({
      actions: [act("quiero"), act("no_quiero"), act("retruco")],
      pending: [{ family: "truco", chanter: 3, in_turn: true, irregular: false }],
      truco_level: 2,
    });
    expect(prompt(view)).toEqual({
      tone: "answer",
      key: "game.prompt.answer",
      vars: { name: "P3", call: "Retruco" },
    });
  });

  it("says who the table is waiting for, and on what", () => {
    expect(prompt(table({ to_act: 4 }))).toEqual({
      tone: "wait",
      key: "game.prompt.wait",
      vars: { name: "P4" },
    });
    const sung = table({
      phase: "answering",
      to_act: 1,
      pending: [{ family: "envido", chanter: 0, in_turn: true, irregular: false }],
      envido_calls: ["real_envido"],
    });
    expect(prompt(sung).vars).toEqual({ name: "P1", call: "Real envido" });
  });

  it("waits on the player in turn, not on a calls out of turn", () => {
    const view = table({
      to_act: 4,
      pending: [{ family: "truco", chanter: 3, in_turn: false, irregular: false }],
      truco_level: 1,
    });
    expect(prompt(view)).toEqual({ tone: "wait", key: "game.prompt.wait", vars: { name: "P4" } });
  });

  it("asks for the tally, the next deal, and announces the winner", () => {
    const declaring = table({ phase: "declaring", actions: [act("declare")] });
    expect(prompt(declaring).key).toBe("game.prompt.declare");
    expect(prompt({ ...declaring, to_act: 2, actions: [] })).toEqual({
      tone: "wait",
      key: "game.prompt.wait",
      vars: { name: "P2" },
    });
    expect(prompt(table({ can_deal: true, to_act: null })).key).toBe("game.prompt.dealWait");
    expect(prompt(table({ result: { kind: "points", winner: 1 } }))).toEqual({
      tone: "done",
      key: "game.won",
      vars: { team: "Los Teros" },
    });
  });
});

describe("status", () => {
  it("lists the rounds so far and the envido and truco state", () => {
    const s = status(
      table({
        results: [1, null],
        envido: {
          calls: ["envido", "real_envido"],
          accepted: true,
          team: 0,
          points: 5,
          winner_seat: 2,
          tallies: { 0: 25, 2: 28 },
        },
        truco_level: 1,
        truco_accepted: 0,
      }),
    );
    expect(s.rounds).toEqual([1, "tie", null]);
    expect(s.envido).toEqual({
      label: "Envido + Real envido",
      state: "accepted",
      points: 5,
      tally: 28,
    });
    expect(s.truco).toEqual({ label: "Truco", state: "sung" });
    expect(pendingCall(table())).toBeNull();
  });
});

describe("envido said", () => {
  const turns = [0, 1, 2, 3, 4, 5];
  const envido = (tallies: Record<number, number | null>) => ({
    calls: ["envido"],
    accepted: true,
    team: 0,
    points: 2,
    winner_seat: null,
    tallies,
  });

  it("replays the order numbers were said in: a team holding the best waits its turn (11.5)", () => {
    // 0 says 20, 1 says son buenas, 2 (team 0, ahead) waits, 3 says 30, then 4 says 31 and 5
    // (team 1, behind) son buenas; 2 never has to speak.
    const said = { 0: 20, 1: null, 3: 30, 4: 31, 5: null };
    expect(envidoOrder(said, turns).map((s) => s.seat)).toEqual([0, 1, 3, 4, 5]);
    // 2 holds back while team 0 leads and speaks once 3 took the lead and 4 said son buenas;
    // then 5, who waited while 3 led
    const later = { 0: 20, 1: null, 3: 30, 4: null, 2: 33, 5: null };
    expect(envidoOrder(later, turns).map((s) => s.seat)).toEqual([0, 1, 3, 4, 2, 5]);
  });

  it("shows the declarations as they are said, and the numbers on the envido's last beats", () => {
    const declaring = table({ phase: "declaring", opener: 2, declarations: { 2: 27, 3: null } });
    expect(envidoSaid(declaring)).toEqual([
      { seat: 2, number: 27 },
      { seat: 3, number: null },
    ]);
    const done = table({ opener: 0, envido: envido({ 0: 25, 1: 28 }) });
    expect(envidoSaid(done, "envido_resolved").map((s) => s.number)).toEqual([25, 28]);
    expect(envidoSaid(done, "son_buenas")).toHaveLength(2);
    // over: play goes on
    expect(envidoSaid(done, "play")).toEqual([]);
    expect(envidoSaid(done)).toEqual([]);
    // no quiero: nobody said a number
    const rejected = table({ envido: { ...envido({}), accepted: false } });
    expect(envidoSaid(rejected, "envido_resolved")).toEqual([]);
  });

  it("finds the best number so far, a tie going to whoever is closer to the opener (11.6)", () => {
    const view = table({ opener: 3 });
    expect(bestSaid([], view)).toBeNull();
    expect(bestSaid([{ seat: 1, number: null }], view)).toBeNull();
    const said = [
      { seat: 3, number: 28 },
      { seat: 4, number: 30 },
      { seat: 5, number: null },
      { seat: 1, number: 30 },
    ];
    expect(bestSaid(said, view)).toBe(4);
    expect(bestSaid(said.slice(0, 1), view)).toBe(3);
  });
});

describe("tableColumns", () => {
  it("puts three across and three on the viewer's side, from the viewer's left", () => {
    expect(tableColumns(0)).toEqual({ far: [5, 4, 3], near: [0, 1, 2] });
    expect(tableColumns(4)).toEqual({ far: [2, 1, 0], near: [3, 4, 5] });
  });

  it("seats one against one face to face in the middle", () => {
    expect(tableColumns(0, 2)).toEqual({ far: [null, 1, null], near: [null, 0, null] });
    expect(tableColumns(1, 2)).toEqual({ far: [null, 0, null], near: [null, 1, null] });
  });

  it("seats two against two at the ends, two per side", () => {
    expect(tableColumns(0, 4)).toEqual({ far: [3, null, 2], near: [0, null, 1] });
    expect(tableColumns(2, 4)).toEqual({ far: [1, null, 0], near: [2, null, 3] });
    expect(across(1, 4)).toBe(2);
    expect(seatsAcross(0, 4)).toEqual([3, 2]); // a rival in front, the partner diagonal
  });
});

describe("cardKeys", () => {
  it("keys cards by face, numbering the repeats so no two keys match", () => {
    const down = { number: 0, suit: "" };
    const cards = [{ number: 1, suit: "sword" }, down, down, { number: 1, suit: "sword" }];
    expect(cardKeys(cards)).toEqual(["1-sword", "0-", "0-#2", "1-sword#2"]);
  });
});

describe("a table with flor", () => {
  const flor = (over: object) => ({ sung: [1], calls: [], results: [], ...over });
  const paid = { accepted: false, team: 1, winner_seat: null, value: null };

  it("asks for the flor before anything else, and for its answer", () => {
    expect(prompt(table({ actions: [act("flor")] }))).toMatchObject({ key: "game.prompt.flor" });
    const sung = table({
      actions: [act("no_quiero"), act("contraflor")],
      pending: [{ family: "flor", chanter: 1, in_turn: true, irregular: false }],
      flor: flor({ calls: ["flor"] }),
    });
    expect(prompt(sung)).toEqual({
      tone: "answer",
      key: "game.prompt.answer",
      vars: { name: "P1", call: "Flor" },
    });
    expect(status(sung).envido).toMatchObject({ label: "Flor", state: "sung" });
  });

  it("shows how it ended in the envido's place", () => {
    const alone = flor({ results: [{ ...paid, calls: ["flor"], points: 3 }] });
    expect(status(table({ flor: alone })).envido).toMatchObject({ state: "accepted", points: 3 });
    const refused = flor({ results: [{ ...paid, calls: ["flor", "contraflor"], points: 4 }] });
    expect(status(table({ flor: refused })).envido).toMatchObject({
      label: "Flor + Contraflor",
      state: "rejected",
      points: 4,
    });
  });
});
