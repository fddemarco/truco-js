import { describe, expect, it } from "vitest";
import { isEdge, type Edge, type HomeStep, type Manner, type Room } from "./acts";
import {
  arrive,
  called,
  FINDS,
  found,
  hiddenIn,
  hideOn,
  next,
  petted,
  topOf,
  walkFrom,
} from "./home";
import { RIGS } from "./rigs";
import type { Box } from "./visits";

const PETS = Object.values(RIGS).map((rig) => rig.manner);
const { cat, dog, carpincho } = Object.fromEntries(
  Object.values(RIGS).map((rig) => [rig.id, rig.manner]),
);
const edge = (box: string): Edge => ({ box, along: 0.5 });
const roomy: Room = {
  home: true,
  hides: [edge("truco"), edge("escoba"), edge("conga")],
  tops: [edge("escoba")],
  walk: [{ x: 300, y: 120 }],
};
const bare: Room = { home: true, hides: [], tops: [], walk: [] };
const scrolled: Room = { ...roomy, home: false };

/** Where it is, and how deep, after each step: it can't walk inside a box nor vanish out of one. */
function follow(steps: HomeStep[], from: { at: unknown; depth: string }) {
  let { at, depth } = from;
  for (const step of steps) {
    if (step.pose === "walk") {
      expect(depth, "walks out of a box without getting out").toBe("out");
      expect(step.to).toBeDefined();
    } else if (step.to) expect([depth, step.depth], "moves in sight").toEqual(["down", "down"]);
    at = step.to ?? at;
    depth = step.depth ?? "out";
    if (depth !== "out") expect(isEdge(at as Edge), "hides out of a box").toBe(true);
  }
  return { at, depth };
}
const atHome = { at: "home", depth: "out" };

describe("a pet at home", () => {
  it("does everything it can do, in turn, and is back in its place after each", () => {
    for (const me of PETS) {
      const plans = me.acts.map((_, turn) => next(me, turn, roomy, "home", () => 0));
      expect(new Set(plans.map((p) => JSON.stringify(p))).size).toBe(me.acts.length);
      for (const steps of [arrive(me), ...plans]) expect(follow(steps, atHome)).toEqual(atHome);
      expect(plans[0].some((s) => s.depth === "eyes")).toBe(true);
    }
  });

  it("stays in its place when the page has no room, and says how long for each thing", () => {
    for (const me of PETS)
      for (const turn of [0, 1, 2]) {
        const steps = next(me, turn, bare, "home");
        expect(steps.length).toBeGreaterThan(0);
        expect(steps.every((s) => s.ms && !s.to && !s.depth)).toBe(true);
      }
  });

  it("hides in two different boxes", () => {
    for (const luck of [0, 0.4, 0.99]) {
      const boxes = next(dog, 0, roomy, "home", () => luck).flatMap((s) =>
        isEdge(s.to) ? s.to.box : [],
      );
      expect(new Set(boxes).size).toBe(2);
    }
  });

  it("has her push a match off a box, and him run after the ball", () => {
    const pushes = next(cat, 1, roomy, "home").flatMap((s) => s.match ?? []);
    expect(pushes).toEqual([0, 1, 1, 2, 2, 3]);
    const fetch = next(dog, 1, roomy, "home");
    const run = fetch.find((s) => s.pose === "walk")!;
    expect(run.ball).toEqual(run.to);
  });
});

describe("found in a box", () => {
  const inside = { at: roomy.hides[0], depth: "eyes" };

  it("hides in another one, until it gives up and comes home", () => {
    for (const me of PETS)
      for (let finds = 1; finds <= FINDS; finds++) {
        const steps = found(me, finds, roomy, roomy.hides[0]);
        expect(steps[0].mood).toBe(me.found);
        expect(follow(steps, inside)).toEqual(atHome);
        const again = steps.filter((s) => isEdge(s.to)).map((s) => (s.to as Edge).box);
        expect(again).toHaveLength(finds < FINDS ? 1 : 0);
        expect(again).not.toContain("truco");
      }
  });

  it("with only one box in sight, comes out of it", () => {
    const steps = found(cat, 1, { ...roomy, hides: [edge("truco")] }, edge("truco"));
    expect(follow(steps, inside)).toEqual(atHome);
  });
});

describe("the page scrolls", () => {
  it("turns up in a box that is in sight, and stays in the boxes until its place is", () => {
    for (const me of PETS) {
      const steps = hiddenIn(me, scrolled, edge("gone"))!;
      expect(steps.some((s) => s.to === "home")).toBe(false);
      expect(isEdge(steps[1].to)).toBe(true);
      expect(next(me, 0, scrolled, edge("truco")).some((s) => s.to === "home")).toBe(false);
      expect(hiddenIn(me, roomy, edge("gone"))!.at(-1)!.to).toBe("home");
    }
  });

  it("does nothing with no box in sight", () => {
    expect(hiddenIn(cat, { ...bare, home: false }, "home")).toBeNull();
    expect(next(cat, 0, { ...bare, home: false }, "home")).toHaveLength(1);
  });
});

describe("called with a tap on the table", () => {
  it("goes there and comes home, out of its box first", () => {
    const to = { x: 50, y: 400 };
    for (const me of PETS) {
      expect(follow(called(me, to, false), atHome)).toEqual(atHome);
      expect(follow(called(me, to, true), { at: edge("truco"), depth: "eyes" })).toEqual(atHome);
      expect(called(me, to, false).some((s) => s.to === to)).toBe(true);
    }
  });
});

describe("a tap on it", () => {
  const calm = (me: Manner) => arrive(me)[0];

  it("has an answer from each, and then it goes on", () => {
    const rest = next(dog, 1, roomy, "home");
    for (const me of PETS) {
      const steps = petted(me, calm(me), rest, 0)!;
      expect(steps[0].mood).not.toBe(calm(me).mood);
      expect(steps.some((s) => s.ball)).toBe(false);
    }
  });

  it("takes her through her three answers", () => {
    const moods = [0, 1, 2, 3].map((n) => petted(cat, calm(cat), [], n)![0].mood);
    expect(moods).toEqual(["peek", "shadow", "fangs", "peek"]);
  });

  it("piles oranges on Tiburcio until they all fall", () => {
    let now = calm(carpincho);
    const moods = [0, 1, 2].map((n) => (now = petted(carpincho, now, [], n)![0]).mood);
    expect(moods).toEqual(["happy", "pile", "tumble"]);
    expect(petted(carpincho, now, [], 3)).toBeNull();
  });
});

describe("where there is room", () => {
  const box = (left: number, top: number, right: number, bottom: number): Box => ({
    left,
    top,
    right,
    bottom,
  });
  const cover = box(200, 300, 360, 400);

  it("looks over the part of the edge that covers the least", () => {
    expect(hideOn("a", cover, [], 200).along).toBe(0.72);
    expect(hideOn("a", cover, [box(280, 250, 360, 290)], 200).along).toBe(0.28);
  });

  it("sits only on a box with nothing over it", () => {
    expect(topOf("a", cover, [cover], 200)?.box).toBe("a");
    expect(topOf("a", cover, [box(200, 200, 360, 280)], 200)).toBeNull();
  });

  it("walks along its line, where nothing is", () => {
    const home = { x: 100, y: 200 };
    const points = walkFrom(home, { left: 0, right: 700 }, [box(500, 100, 600, 180)], 200);
    expect(points.length).toBeGreaterThan(0);
    for (const { x, y } of points) {
      expect(y).toBe(200);
      expect(x + 80 <= 500 || x - 80 >= 600).toBe(true);
      expect(Math.abs(x - 100)).toBeGreaterThan(60);
    }
  });
});
