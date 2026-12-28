// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { GameAction } from "$lib/api/client";
import { nextStep, powersOf } from "./powers";

const act = (o: Partial<GameAction>): GameAction => ({
  kind: "usar_poder",
  card: null,
  number: null,
  sena: null,
  power: null,
  target: null,
  suit: null,
  ...o,
});
const card = (number: number, suit: string) => ({ number, suit, effect: null, shown_as: null });

describe("power picker", () => {
  it("groups the power moves by power and leaves other moves out", () => {
    const actions = [
      act({ power: "espia", target: 1 }),
      act({ kind: "jugar", card: card(1, "espada") }),
      act({ power: "espia", target: 3 }),
      act({ power: "mudo", target: 1 }),
    ];
    const powers = powersOf(actions);
    expect([...powers.keys()]).toEqual(["espia", "mudo"]);
    expect(powers.get("espia")).toHaveLength(2);
  });

  it("asks only what the power still needs, in order, then gives the move", () => {
    // Robo in a 2 v 2: which rival, then which of my cards.
    const robo = [1, 3].flatMap((target) =>
      [card(4, "copa"), card(7, "oro")].map((c) => act({ power: "robo", target, card: c })),
    );
    const first = nextStep(robo, {});
    expect(first).toMatchObject({ field: "target", options: [1, 3] });
    const second = nextStep(robo, { target: 3 });
    expect(second).toMatchObject({ field: "card", options: ["4-copa", "7-oro"] });
    expect(nextStep(robo, { target: 3, card: "7-oro" })).toEqual({ done: robo[3] });
  });

  it("skips a question with one answer (one rival: no target to pick)", () => {
    const falsa = [6, 7].flatMap((number) =>
      ["oro", "copa"].map((suit) =>
        act({ power: "carta_falsa", card: card(4, "copa"), number, suit }),
      ),
    );
    expect(nextStep(falsa, {})).toMatchObject({ field: "number", options: [6, 7] });
    expect(nextStep(falsa, { number: 7 })).toMatchObject({ field: "suit" });
    expect(nextStep([act({ power: "rebobinar" })], {})).toEqual({
      done: act({ power: "rebobinar" }),
    });
  });
});
