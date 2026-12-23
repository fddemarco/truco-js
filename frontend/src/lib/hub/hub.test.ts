import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_NAME } from "$lib/app";
import { GAMES } from "$lib/games";
import { LABELS } from "./labels";
import { canSpell, spell } from "./matches";
import { PAINTED } from "./painted";

describe("the hub's title in matches", () => {
  it("spells the app's name", () => {
    expect(canSpell(APP_NAME)).toBe(true);
  });

  it("keeps every match inside the drawing, and lays the same ones every time", () => {
    const word = spell(APP_NAME);
    expect(word).toEqual(spell(APP_NAME));
    for (const { x1, y1, x2, y2 } of word.matches) {
      for (const x of [x1, x2]) expect(x > 0 && x < word.width).toBe(true);
      for (const y of [y1, y2]) expect(y > 0 && y < word.height).toBe(true);
    }
  });

  it("says what it has no matches for", () => {
    expect(canSpell("¿A qué?")).toBe(true);
    expect(canSpell("Ñandú")).toBe(false);
  });
});

describe("the matchboxes' labels", () => {
  it.each(GAMES.map((g) => [g.name, g] as const))(
    "%s: its name, and something that moves",
    (_, g) => {
      const svg = new DOMParser().parseFromString(
        `<svg xmlns="http://www.w3.org/2000/svg">${LABELS[g.id](g.name)}</svg>`,
        "image/svg+xml",
      );
      expect(svg.querySelector("parsererror")).toBeNull();
      expect(svg.querySelector(".gag")).not.toBeNull();
      const lettered = [...svg.querySelectorAll("text")].map((t) => t.textContent).join("");
      for (const word of g.name.split(" ")) {
        expect(lettered.toLowerCase()).toContain(word.toLowerCase());
      }
    },
  );
});

describe("the painted matchbooks", () => {
  it.each(Object.keys(PAINTED))("%s has its two sizes in static/hub", (id) => {
    for (const file of [id, `${id}-small`]) {
      expect(existsSync(`static/hub/${file}.webp`)).toBe(true);
    }
  });
});
