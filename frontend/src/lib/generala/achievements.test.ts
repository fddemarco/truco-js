// @vitest-environment node
import { expect, it } from "vitest";
import achievements from "./achievements";
import type { GeneralaView } from "./types";

const seat = (i: number, sheet: object, total: number) => ({ seat: i, sheet, total });
const deeds = (view: object) =>
  achievements.deeds(
    {
      seats: [seat(0, { generala: 50, one: 3 }, 160), seat(1, { generala: 50, double: 100 }, 260)],
      winners: [0],
      served: null,
      ...view,
    } as unknown as GeneralaView,
    { seats: [0], bots: {} },
  );
const ids = (view: object) => deeds(view).map((d) => d.id);

it("counts the win, the generalas and the points of who played here", () => {
  expect(deeds({})).toEqual([
    { id: "winner", add: 1 },
    { id: "generalas", add: 1 },
    { id: "best_score", reach: 160 },
  ]);
});

it("knows a generala served and a doble, and doesn't count a tie as won (G7.3)", () => {
  expect(ids({ served: 0 })).toContain("served");
  expect(ids({ served: 1 })).not.toContain("served");
  expect(deeds({ seats: [seat(0, { generala: 50, double: 100 }, 250)] })).toContainEqual({
    id: "generalas",
    add: 2,
  });
  expect(ids({ seats: [seat(0, { generala: 50, double: 100 }, 250)] })).toContain("double");
  expect(ids({ seats: [seat(0, { generala: 50, double: 0 }, 150)] })).not.toContain("double");
  expect(ids({ winners: [0, 1] })).not.toContain("winner");
});

it("doesn't count a lesson", () => {
  expect(deeds({ assisted: true })).toEqual([]);
});
