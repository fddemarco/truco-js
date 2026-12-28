// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ITEMS } from "$lib/shop/items";
import type { HomeStep } from "./acts";
import { next } from "./home";
import { RIGS } from "./rigs";

const files = Object.keys(import.meta.glob("./pets/*.ts"));
const edge = (box: string) => ({ box, along: 0.5 });
const roomy = {
  home: true,
  hides: [edge("truco"), edge("escoba")],
  tops: [edge("escoba")],
  walk: [{ x: 300, y: 120 }],
};

describe("every pet", () => {
  it("is called as its file is", () => {
    expect(Object.keys(RIGS).sort()).toEqual(files.map((f) => f.slice(7, -3)).sort());
  });

  it("is drawn in every pose that it takes at home", () => {
    for (const { id, manner, draw } of Object.values(RIGS)) {
      const steps: HomeStep[] = [
        ...manner.acts.flatMap((_, turn) => next(manner, turn, roomy, "home", () => 0)),
        ...[0, 1, 2].flatMap((taps) => manner.tapped({ pose: "sit", mood: manner.calm }, taps)!),
        manner.called,
      ];
      const drawing = draw();
      for (const pose of new Set([...steps.map((s) => s.pose), manner.beaten[0]]))
        expect(drawing, `${id}, ${pose}`).toMatch(new RegExp(`class="pose ${pose}\\b`));
    }
  });

  it("looks over a box with its head, which is in the drawing", () => {
    for (const { id, head } of Object.values(RIGS)) {
      expect(head.x - head.half, id).toBeGreaterThanOrEqual(0);
      expect(head.x + head.half, id).toBeLessThanOrEqual(300);
      expect(head.eyes, id).toBeLessThan(180);
    }
  });

  it("is there for each pet and coat that the shop sells", () => {
    for (const item of ITEMS) {
      const who = item.kind === "pet" ? item.pet : item.kind === "coat" ? item.of : null;
      if (who) expect(RIGS[who], item.id).toBeDefined();
    }
  });
});
