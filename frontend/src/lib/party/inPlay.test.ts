import { describe, expect, it } from "vitest";
import type { GameAction, GameView } from "$lib/api/client";
import { lastsText, manosText, ownerText, statusLines, whyText, type Party } from "./inPlay";

const nameOf = (seat: number | null | undefined) => ["Vos", "Beto", "Caro", "Dani"][seat ?? 0];

type InPlay = NonNullable<Party["in_play"]>;

/** A 2 v 2 table seen by seat 0 (team 0), with `now` in play and what else `extra` changes. */
function table(now: Partial<InPlay> | null, extra: Partial<Party> = {}, plays = false): GameView {
  const in_play = now && {
    id: "robo",
    kind: "carga",
    team: 0,
    manos: 3,
    manos_left: 3,
    passive: false,
    ...now,
  };
  return {
    me: 0,
    seats: [0, 1, 2, 3].map((seat) => ({ seat, team: seat % 2 })),
    team_names: ["Los Teros", "Los Pumas"],
    actions: plays ? [{ kind: "jugar" } as GameAction] : [],
    party: {
      in_play,
      revealed: [{ id: in_play?.id ?? "robo", team: 0, at: 10, score: [3, 7], odds: 0.58 }],
      charges: [["robo"], []],
      uses: [],
      ...extra,
    },
  } as unknown as GameView;
}

const lines = (view: GameView, usable = false) => statusLines(view, nameOf, usable);

describe("the modifier in play, in words", () => {
  it("says who has it", () => {
    const owner = (now: Partial<InPlay>) => {
      const view = table(now);
      return ownerText(view.party!, view.team_names);
    };
    expect(owner({ team: 1 })).toBe("Los Pumas");
    expect(owner({ id: "carta_falsa", team: null })).toBe("Uno por equipo");
    expect(owner({ id: "truco_caro", kind: "etapa", team: null })).toBe("Toda la mesa");
  });

  it("says how long it lasts and what is left", () => {
    expect(lastsText(table({}).party!)).toBe("Un solo uso, en 3 manos");
    expect(lastsText(table({ kind: "etapa" }).party!)).toBe("Dura 3 manos");
    expect(lastsText(table({ kind: "etapa", manos: 1 }).party!)).toBe("Dura una mano");
    expect(lastsText(table({ kind: "instantaneo", manos: 1 }).party!)).toBeUndefined();
    expect(manosText(table({ manos_left: 2 }).party!)).toBe("quedan 2 manos");
    expect(manosText(table({ manos_left: 1 }).party!)).toBe("última mano");
  });

  it("says what can be done with a power, and nothing about a rule", () => {
    expect(lines(table({}))).toEqual([{ team: 0, text: "Se usa en tu turno" }]);
    expect(lines(table({}, {}, true))).toEqual([{ team: 0, text: "Ahora no se puede usar" }]);
    expect(lines(table({}, {}, true), true)).toEqual([]); // its button says it
    expect(lines(table({ passive: true }))[0].text).toBe("Actúa solo cuando hace falta");
    expect(lines(table({ team: 1 }, { charges: [[], ["robo"]] }))).toEqual([
      { team: 1, text: "Todavía sin usar" },
    ]);
    expect(lines(table({ id: "truco_caro", kind: "etapa", team: null }))).toEqual([]);
    expect(lines(table(null))).toEqual([]);
  });

  it("says who used it, and only the team of a secret one", () => {
    const uses = [{ power: "robo", seat: 1, team: 1, target: 2 }];
    expect(lines(table({ team: 1 }, { charges: [[], []], uses }))[0].text).toBe(
      "Usado por Beto contra Caro",
    );
    const now = { id: "carta_falsa", team: null };
    const secret = [{ power: "carta_falsa", seat: null, team: 1, target: null }];
    expect(lines(table(now, { charges: [["carta_falsa"], []], uses: secret }))).toEqual([
      { team: 0, text: "Se usa en tu turno" },
      { team: 1, text: "Ya usado" },
    ]);
  });

  it("says why that team has it: the score at the sorteo and its chance", () => {
    const why = (score: number[] | null, odds: number | null, now: Partial<InPlay> = {}) =>
      whyText(table(now, { revealed: [{ id: "robo", team: 0, at: 10, score, odds }] }));
    expect(why([3, 7], 0.58)).toBe(
      "Salió al llegar a 10 puntos entre los dos equipos. Se sorteó con el partido 3-7, y el que va perdiendo (Los Teros) tiene más chances. Le tocó a Los Teros, que tenía 58 %.",
    );
    expect(why([7, 3], 0.42)).toContain("(Los Pumas) tiene más chances. Le tocó a Los Teros");
    expect(why([5, 5], 0.5)).toContain("empatado");
    expect(why([3, 7], 0.5)).toContain("mitad y mitad porque Los Teros ya había recibido");
    expect(why(null, null, { kind: "etapa", team: null })).toContain("no lo controla nadie");
    expect(why(null, null, { team: null })).toContain("Cada equipo recibe uno");
    expect(why(null, null)).toBe("Salió al llegar a 10 puntos entre los dos equipos.");
  });
});
