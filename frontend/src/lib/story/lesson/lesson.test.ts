import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Beat } from "$lib/animation";
import { api, type GameView } from "$lib/api/client";
import { MANOS } from "$lib/bots/rocaLesson";
import { createTable } from "$lib/table/create";
import messages from "$lib/truco/messages";
import {
  comicDue,
  leaveRoca,
  lessonDue,
  parseStory,
  readComic,
  setStory,
  sitWithRoca,
  startLeague,
  story,
  taught,
} from "../story.svelte";
import { Lesson } from "./lesson.svelte";
import { ALL_LINES } from "./lines";
import { dealLesson } from "./table";

vi.mock("$lib/table/create", () => ({ createTable: vi.fn() }));

const move = (kind: string) => ({ kind }) as GameView["actions"][number];
const EVERY = ["jugar", "envido", "real_envido", "falta_envido", "truco", "me_voy_al_mazo"];

function view(changes: Partial<GameView> = {}): GameView {
  return {
    started: true,
    score: [0, 0],
    hand_number: 1,
    phase: "playing",
    my_cards: [{}, {}, {}],
    truco_level: 0,
    envido: null,
    pending: [],
    result: null,
    actions: EVERY.map(move),
    ...changes,
  } as GameView;
}
const beat = (kind: string, seat: number | null = null, more: object = {}) =>
  ({ kind, seat, event: { kind, ...more }, ...more }) as unknown as Beat;

const keys = (lesson: Lesson) => lesson.lines.map(({ key }) => key.replace("truco.lesson.", ""));
const read = (lesson: Lesson) => {
  while (lesson.lines.length) {
    lesson.pick(0);
    lesson.next();
  }
};
/** At the table, with the mano's first words read. */
function at(hand_number: number, score = [0, 0]): Lesson {
  const lesson = new Lesson();
  lesson.settled(view({ hand_number, score }));
  read(lesson);
  return lesson;
}

describe("Roca's words", () => {
  it("are all written in both languages", () => {
    for (const locale of ["es", "en"] as const) {
      const texts: Record<string, string> = messages[locale];
      for (const { key } of ALL_LINES) expect(texts[key], key).toBeTruthy();
    }
  });

  it("come before the mano, and hold him and the buttons until they are read", () => {
    const lesson = new Lesson();
    const now = view();
    expect(lesson.holds(now)).toBe(true); // the cards are still being dealt
    lesson.settled(now);
    expect(keys(lesson)).toEqual(["1.start.0", "1.start.1"]);
    expect(lesson.allowed(now)).toEqual([]);
    lesson.next();
    lesson.next(); // a question waits for its answer
    expect(keys(lesson)).toEqual(["1.start.1"]);
    lesson.pick(0);
    expect(lesson.holds(now)).toBe(true);
    lesson.next();
    expect(lesson.holds(now)).toBe(false);
    lesson.settled(now); // the same table again says nothing
    expect(lesson.lines).toEqual([]);
  });

  it("say what the player did", () => {
    const lesson = at(3);
    lesson.saw(beat("reparto"));
    lesson.saw(beat("envido", 1));
    lesson.saw(beat("no_quiero", 0));
    lesson.saw(beat("envido_resuelto", null, { points: [0, 1], tantos: null }));
    lesson.settled(view({ hand_number: 3 }));
    expect(keys(lesson)).toEqual(["3.refused.0"]);

    const won = at(5);
    won.saw(beat("truco", 0));
    won.saw(beat("fin_mano", null, { points: [2, 0] }));
    won.settled(view({ hand_number: 5, phase: null }));
    expect(keys(won)).toEqual(["5.sung.0"]);

    const left = at(7);
    left.saw(beat("me_voy_al_mazo", 0));
    left.saw(beat("fin_mano", null, { points: [0, 1] }));
    left.settled(view({ hand_number: 8 })); // the next one is already dealt
    expect(keys(left)).toEqual(["7.left.0"]);
  });

  it("don't take the points of an envido for the mano", () => {
    const lesson = at(2);
    lesson.saw(beat("envido_resuelto", null, { points: [2, 0], tantos: [28, null] }));
    lesson.saw(beat("fin_mano", null, { points: [2, 1] }));
    lesson.settled(view({ hand_number: 2, phase: null }));
    expect(keys(lesson)).toEqual(["2.lost.0"]);
  });
});

describe("the buttons", () => {
  const lit = (hand: number) =>
    at(hand)
      .allowed(view({ hand_number: hand }))
      .map(({ kind }) => kind);

  it("only answer his envido, without raising it, until the lessons are over", () => {
    const pending = [{ family: "envido", chanter: 1 }] as GameView["pending"];
    const actions = ["envido", "real_envido", "quiero", "no_quiero"].map(move);
    const lit = (hand_number: number) =>
      at(hand_number)
        .allowed(view({ hand_number, pending, actions }))
        .map(({ kind }) => kind);
    expect(lit(3)).toEqual(["quiero", "no_quiero"]);
    expect(lit(4)).toEqual(["quiero", "no_quiero"]);
    expect(lit(9)).toEqual(["envido", "real_envido", "quiero", "no_quiero"]);
  });

  it("come as he explains them, and the falta never", () => {
    expect(lit(1)).toEqual(["jugar"]);
    expect(lit(3)).toEqual(["jugar", "envido"]);
    expect(lit(5)).toEqual(["jugar", "truco"]);
    expect(lit(7)).toEqual(["jugar", "truco", "me_voy_al_mazo"]);
    for (const n of [8, MANOS.length, MANOS.length + 3])
      expect(lit(n)).toEqual(EVERY.filter((kind) => kind !== "falta_envido"));
  });
});

describe("match point", () => {
  it("stops the partido with the last cards dealt", () => {
    const lesson = at(10, [6, 12]);
    lesson.settled(view({ hand_number: 10, phase: null, score: [6, 14] }));
    expect(lesson.over).toBe(false); // the last mano is still to be dealt
    const last = view({ hand_number: 11, score: [6, 14] });
    lesson.settled(last);
    expect(keys(lesson)).toEqual(["last"]);
    expect(lesson.over).toBe(false);
    lesson.next();
    expect(lesson.over).toBe(true);
    expect(lesson.holds(last)).toBe(true);
    expect(lesson.allowed(last)).toEqual([]);
  });

  it("stops it at a truco that would give him the partido, before he answers", () => {
    const pending = [{ family: "truco", chanter: 0 }] as GameView["pending"];
    const sung = view({ hand_number: 10, score: [6, 13], phase: "answering", pending });
    const lesson = at(10, [6, 13]);
    expect(lesson.over).toBe(false);
    expect(lesson.holds(sung)).toBe(true);
    lesson.settled(sung);
    expect(lesson.over).toBe(true);
  });
});

describe("the lesson in the story", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setStory({ hero: "novato" });
  });

  it("comes between the two parts of the comic", () => {
    expect(lessonDue("barrial")).toBe(false);
    readComic("opening");
    expect(lessonDue("barrial")).toBe(true);
    expect(comicDue("barrial")).toBeNull();
    sitWithRoca("local.a");
    expect(parseStory(JSON.stringify(story())).lesson).toBe("local.a");
    taught();
    expect(story().lesson).toBeNull();
    expect(lessonDue("barrial")).toBe(false);
    expect(comicDue("barrial")).toBe("teacher");
    readComic("teacher");
    expect(comicDue("barrial")).toBeNull();
  });

  it("isn't for whoever has started the league, nor for Novata", () => {
    readComic("opening");
    startLeague("barrial", 1);
    expect(lessonDue("barrial")).toBe(false);
    setStory({ hero: "novata", read: ["opening"] });
    expect(lessonDue("barrial")).toBe(false);
  });

  it("goes back to the table left halfway, and deals another if it is gone or given up", async () => {
    vi.mocked(createTable).mockResolvedValue({ id: "local.b" });
    const table = vi.spyOn(api, "GET");
    const answers = (status: number, data?: object) =>
      table.mockResolvedValueOnce({ data, response: { status } } as never);

    setStory({ hero: "novato", lesson: "local.a" });
    answers(200, { ended: null, result: null });
    expect(await dealLesson()).toEqual({ path: "/play/local.a" });
    expect(createTable).not.toHaveBeenCalled();
    answers(404);
    expect(await dealLesson()).toEqual({ path: "/play/local.b" });
    expect(story().lesson).toBe("local.b");
    leaveRoca();
    expect(await dealLesson()).toEqual({ path: "/play/local.b" });
    expect(createTable).toHaveBeenCalledTimes(2);
    const body = vi.mocked(createTable).mock.calls[0][0].body;
    expect(body).toMatchObject({ scoring: { target: 15 }, deals: { dealer: 1 } });
  });
});
