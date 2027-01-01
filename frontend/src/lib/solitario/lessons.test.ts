// @vitest-environment node
import { describe, expect, it } from "vitest";
import guideText from "./guide.ts?raw";
import lessonText from "./lessons.ts?raw";
import messageText from "./messages.ts?raw";
import rulesEn from "./rules/en.md?raw";
import rulesEs from "./rules/es.md?raw";
import { advise, movesOf } from "./coach";
import { apply, deal, isWon, type State } from "./game";
import { SOLITARIO_LESSONS } from "./lessons";

describe("the solitario's lessons", () => {
  it.each(SOLITARIO_LESSONS.levels)("$id: each task comes up by following the hints", (lesson) => {
    let state: State = deal(lesson.options, lesson.seed);
    lesson.tasks.forEach((task, i) => {
      for (let moves = 1; ; moves++) {
        const advice = advise(state, task);
        if (advice.kind === "lost") throw new Error("a lesson that can't be won");
        // The first thing asked for can be done at once, and the others soon.
        if (!i) expect(advice.kind).toBe("now");
        const did = task.by(state, advice.move);
        state = apply(state, advice.move)!;
        if (did) break;
        expect(moves).toBeLessThan(task.free ? 300 : 4);
      }
    });
    if (lesson.tasks.at(-1)!.free) expect(isWon(state)).toBe(true);
  });

  it("asks to choose where there is something to choose", () => {
    const lesson = SOLITARIO_LESSONS.levels.find((x) => x.id === "elegir")!;
    const state = deal(lesson.options, lesson.seed);
    const uncover = movesOf(state).filter(
      (m) => m.kind === "move" && m.target.to === "column" && m.source.from === "column",
    );
    const right = uncover.filter((m) => lesson.tasks[0].by(state, m));
    expect(right.length).toBeGreaterThan(0);
    expect(uncover.length - right.length).toBeGreaterThanOrEqual(2);
  });

  it("says each task in both languages, short enough for a phone", () => {
    for (const { tasks } of SOLITARIO_LESSONS.levels)
      for (const { ask } of tasks)
        for (const text of [ask.es, ask.en]) {
          expect(text.length).toBeGreaterThan(20);
          expect(text.length).toBeLessThanOrEqual(125);
        }
  });

  // The table is laid out in more than one way, and will change again.
  it("no help of the solitario says where things are on the screen", () => {
    const place =
      /a la (derecha|izquierda)|hacia (la|arriba|abajo)|de arriba|arriba hay|al costado|acostad|(on|to) the (left|right)|at the (top|bottom)|on (its|their) side/i;
    for (const text of [guideText, lessonText, messageText, rulesEn, rulesEs])
      expect(text.match(place)?.[0]).toBeUndefined();
  });
});
