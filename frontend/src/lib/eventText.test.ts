import { describe, expect, it } from "vitest";
import type { GameEvent } from "$lib/api/client";
import { describeEvent } from "./eventText";

const view = { me: 0, team_names: ["Nosotros", "Ellos"] };
const nameOf = (seat: number | null | undefined) =>
  seat == null ? "" : seat === 0 ? "Vos" : `Jugador ${seat}`;
const ev = (e: Partial<GameEvent>) => ({ seat: null, number: null, card: null, ...e }) as GameEvent;

describe("describeEvent", () => {
  it("names who moved, unless the log draws their avatar", () => {
    const quiero = ev({ seat: 1, kind: "quiero" });
    expect(describeEvent(quiero, view, nameOf)).toMatch(/^Jugador 1: /);
    expect(describeEvent(quiero, view, nameOf, false)).not.toContain("Jugador 1");
  });

  it("gives the viewer their own conjugation for a ronda", () => {
    const mine = describeEvent(ev({ seat: 0, kind: "ronda", number: 1 }), view, nameOf);
    const theirs = describeEvent(ev({ seat: 1, kind: "ronda", number: 1 }), view, nameOf);
    expect(theirs).toContain("Jugador 1");
    expect(mine).not.toContain("Vos");
  });

  it("credits a no quiero's envido points to the chanter's team", () => {
    const text = describeEvent(ev({ kind: "envido_resuelto", points: [0, 2] }), view, nameOf);
    expect(text).toContain("Ellos");
    expect(text).toContain("+2");
  });

  it("tells a flor nobody answered from one won in a contraflor", () => {
    const alone = describeEvent(ev({ kind: "flor_resuelta", points: [3, 0] }), view, nameOf);
    expect(alone).toBe("Flor para Nosotros (+3)");
    const won = { seat: 1, kind: "flor_resuelta", number: 34, points: [0, 6] };
    expect(describeEvent(ev(won), view, nameOf)).toMatch(/^Jugador 1 ganó la flor .*34.*\(\+6\)$/);
  });
});
