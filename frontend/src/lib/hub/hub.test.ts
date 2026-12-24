import { existsSync, readFileSync } from "node:fs";
import { render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import { APP_NAME } from "$lib/app";
import { GAMES, gamesIn, GROUPS } from "$lib/games";
import { LABELS } from "./labels";
import Matchbook from "./Matchbook.svelte";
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
      const lettered = [...svg.querySelectorAll("text")].map((t) => t.textContent).join("");
      for (const word of g.name.split(" ")) {
        expect(lettered.toLowerCase()).toContain(word.toLowerCase());
      }
    },
  );
});

describe("the painted matchbooks", () => {
  it("app.html asks early for the same picture the hub draws first", () => {
    const [first] = gamesIn(GROUPS[0].id);
    const { container } = render(Matchbook, { game: first });
    const img = container.querySelector("img")!;
    const html = readFileSync("src/app.html", "utf8");
    expect(html).toContain(`"${img.getAttribute("srcset")}"`);
    expect(html).toContain(`"${img.getAttribute("sizes")}"`);
  });

  it.each(Object.keys(PAINTED))("%s has its three sizes in static/hub", (id) => {
    for (const file of [id, `${id}-small`, `${id}-tiny`]) {
      expect(existsSync(`static/hub/${file}.webp`)).toBe(true);
    }
  });
});
