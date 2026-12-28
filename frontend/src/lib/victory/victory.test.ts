import { existsSync, readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHARACTERS } from "$lib/avatar/avatar";
import type { TableView } from "$lib/table/types";
import { AVATAR, BEATS, ENTRANCES, taken, type Entrance } from "./build";
import { bend, figureOf, pose } from "./figure";
import { finaleOf } from "./mvp";
import { back, soft, track } from "./rig";
import { SCENES } from "./scenes";
import { BUILT, MS, poseOf, viewOf, wordFor } from "./types";
import Victory from "./Victory.svelte";

describe("track", () => {
  it("goes from key to key, and stays at the first and the last", () => {
    const keys = [[1, 10], [2, 20, soft], [3, 0, back]] as const; // prettier-ignore
    const at = [0, 1, 1.5, 2, 3, 9].map((t) => Math.round(track(t, keys)));
    expect(at).toEqual([10, 10, 15, 20, 0, 0]);
  });
});

it("every avatar has its scene", () => {
  expect(SCENES.map((s) => s.character).sort()).toEqual([...CHARACTERS].sort());
});

describe.each(SCENES)("$character", (scene) => {
  it.each([[1920, 1080], [412, 915], [1024, 768], [2560, 1080]])("has every part in a real place at %i×%i", (w, h) => {
    const view = viewOf(w, h);
    for (let t = 0; t <= MS / 1000; t += 0.05) {
      for (const { x = 0, y = 0, turn = 0, scale = 1 } of Object.values(poseOf(scene, t, view))) {
        expect([x, y, turn, scale].flat().every(Number.isFinite)).toBe(true);
      }
    }
  }); // prettier-ignore
  const drawing = readFileSync(`static/victory/${scene.character}.svg`, "utf8");
  const avatar = drawing.match(/<g data-layer="character"[^]*?(?=<g data-layer="front">)/)![0];
  const layer = () => {
    const svg = new DOMParser().parseFromString(`<svg>${avatar}</svg>`, "text/html");
    return svg.querySelector("[data-layer]")!;
  };

  it("is one drawing made only of paths that can be bent, without a part to come apart", () => {
    expect(avatar).not.toMatch(/data-part|<(circle|ellipse|rect|line|use|image)\b/);
    expect(avatar.match(/transform=/g)).toHaveLength(1); // to its scale, all of it
    const commands = [...avatar.matchAll(/ d="([^"]*)"/g)].flatMap(([, d]) => d.match(/[a-z]/gi)!);
    expect([...new Set(commands)].sort()).toEqual(["C", "L", "M", "Z"].filter((c) => commands.includes(c))); // prettier-ignore
  });
  it("bends without folding or tearing", () => {
    const { head, lines } = figureOf(layer(), scene.body)!;
    const at = bend(scene.body, head);
    for (const run of lines.map((l) => l.from)) {
      for (let k = 0; k < run.length; k += 2) {
        // What is next to each other stays next to each other, in the same order.
        const [x, y] = [run[k] / 10, run[k + 1] / 10];
        const [here, right, under] = [at(x, y), at(x + 1, y), at(x, y + 1)];
        const [a, b] = [right.x - here.x, right.y - here.y];
        const [c, d] = [under.x - here.x, under.y - here.y];
        const area = a * d - b * c;
        if (area < 0.5 || Math.hypot(a, b) > 1.5 || Math.hypot(c, d) > 1.5) {
          expect.fail(`${x} ${y}: area ${area}, ${Math.hypot(a, b)}, ${Math.hypot(c, d)}`);
        }
      }
    }
  });
  it("is bent into its pose, and back to the very same drawing", () => {
    const el = layer();
    const figure = figureOf(el, scene.body)!;
    const all = () => [...el.querySelectorAll("path")].map((p) => p.getAttribute("d")!);
    const straight = all().map((d) => d.match(/-?[\d.]+/g)!.map(Number));
    pose(figure, 1);
    expect(all().join("")).not.toContain("NaN");
    expect(all().map((d) => d.match(/-?[\d.]+/g)!.map(Number))).not.toEqual(straight);
    pose(figure, 0);
    expect(all().map((d) => d.match(/-?[\d.]+/g)!.map(Number))).toEqual(straight);
  });
  it("fades in, unless it says otherwise", () => {
    const { fade, y } = poseOf(scene, BEATS[AVATAR], viewOf(1280, 720)).character;
    expect([fade, y]).toEqual(scene.enters === "beneath" ? [1, 960] : [0, 0]);
  });
  it.each(Object.keys(ENTRANCES) as Entrance[])("comes into its pose in one smooth movement and holds it: %s", (enters) => {
    const view = viewOf(1280, 720);
    expect([taken(0), taken(BEATS[AVATAR]), taken(BUILT), taken(MS / 1000)]).toEqual([0, 0, 1, 1]);
    // It only comes, and never far from one frame to the next.
    const at = (t: number) => poseOf({ ...scene, enters }, t, view).character;
    expect(at(BUILT)).toMatchObject({ y: 0, fade: 1 });
    const step = 1 / 60;
    for (let t = BEATS[AVATAR]; t < BUILT; t += step) {
      const up = at(t).y! - at(t + step).y!;
      expect(up).toBeGreaterThanOrEqual(0);
      expect(up).toBeLessThan(22);
      expect(at(t + step).fade! - at(t).fade!).toBeGreaterThanOrEqual(0);
      expect(at(t + step).fade! - at(t).fade!).toBeLessThan(0.03);
      expect(taken(t + step) - taken(t)).toBeGreaterThanOrEqual(0);
      expect(taken(t + step) - taken(t)).toBeLessThan(0.03);
    }
  }); // prettier-ignore
});

it("Novato's stage is dark around the light, from the first instant", () => {
  const novato = SCENES.find((s) => s.character === "novato")!;
  const [, far] = /data-part="spot"[^]*?M-(\d+) /.exec(readFileSync("static/victory/novato.svg", "utf8")) ?? []; // prettier-ignore
  for (const view of [viewOf(1920, 1080), viewOf(412, 915)])
    for (let t = 0; t < 1; t += 1 / 60) {
      const { x = 0, y = 0, scale } = poseOf(novato, t, view).spot;
      const reach = +far * (scale as number);
      expect(reach - Math.abs(x)).toBeGreaterThan(view.wide / 2);
      expect(y - reach).toBeLessThan(view.top);
      expect(y + reach).toBeGreaterThan(900);
    }
});

describe("the word of a game", () => {
  const roca = SCENES.find((s) => s.character === "roca")!;
  const said = (voices?: string[]) => [...new Set([0, 1, 2, 3].map((luck) => wordFor(roca, luck, voices)?.id))]; // prettier-ignore
  it("is one of the chosen, or none", () => {
    expect(said(["finished"])).toEqual(["finished"]);
    expect(said(["finished", "patience"])).toEqual(["patience", "finished"]);
    expect(said(["gone"])).toEqual([undefined]);
    expect(said()).toEqual([undefined]);
  });
  it("is recorded when its scene says so", () => {
    for (const { character, words } of SCENES)
      for (const { id, recorded } of words)
        expect(existsSync(`static/audio/victory/${character}-${id}.ogg`), id).toBe(!!recorded);
  });
});

describe("Victory", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // prettier-ignore
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  const [scene, other] = SCENES;
  const [word] = scene.words;

  it("writes nothing on the screen", () => {
    const { container } = render(Victory, { scene, word, onDone: vi.fn() });
    expect(container.textContent?.trim()).toBe("");
  });
  it("is skipped with a tap or a key", async () => {
    const onDone = vi.fn();
    render(Victory, { scene, word, onDone });
    await fireEvent.click(screen.getByRole("button", { name: "Saltar" }));
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(onDone).toHaveBeenCalledTimes(2);
  });
  it("gives way at once without a connection", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline")))); // prettier-ignore
    const onDone = vi.fn();
    render(Victory, { scene: other, word, onDone });
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
  });
});

describe("the MVP", () => {
  const seat = (n: number, more: object = {}) => ({
    seat: n,
    character: CHARACTERS[n],
    team: n % 2,
    ...more,
  });
  const over = (game: string, more: object, seats = [0, 1, 2, 3].map((n) => seat(n))) =>
    ({ id: "a1b2", game, seats, ...more }) as unknown as TableView;
  const who = (view: TableView) => finaleOf(view)?.character;

  it("in truco is who won the most for the team that won", () => {
    const player_stats = [
      { seat: 0, rondas: 2, envidos: 2 },
      { seat: 1, rondas: 9, envidos: 9 }, // the other team
      { seat: 2, rondas: 5, envidos: 0 },
    ];
    const game = { result: { winner: 0 }, player_stats };
    const stats = [{ key: "mvp", seat: 2, value: 12 }];
    expect(who(over("truco", { ...game, stats }))).toBe(CHARACTERS[2]); // as the results say
    expect(who(over("truco", { ...game, stats: [] }))).toBe(CHARACTERS[0]); // an older partido
  });
  it("without partners is the winner", () => {
    expect(who(over("ludo", { winner: 3 }))).toBe(CHARACTERS[3]);
    expect(who(over("damas", { winners: [1] }))).toBe(CHARACTERS[1]);
  });
  it("between partners is who closed the last hand, or either", () => {
    const won = { winner: 1, last_hand: { out: 3 } };
    expect(who(over("domino", won))).toBe(CHARACTERS[3]);
    expect([CHARACTERS[1], CHARACTERS[3]]).toContain(who(over("domino", { winner: 1 })));
  });
  it("in chancho is who has the fewest letters, if only one does", () => {
    const letters = (...n: number[]) =>
      over("chancho", { eliminacion: false }, n.map((l, i) => seat(i, { letters: l }))); // prettier-ignore
    expect(who(letters(7, 1, 3))).toBe(CHARACTERS[1]);
    expect(who(letters(7, 1, 1))).toBeUndefined();
  });
  it("is nobody on a tie, in a game given up, or where the game doesn't say", () => {
    expect(who(over("damas", { winners: [] }))).toBeUndefined();
    expect(who(over("generala", { winners: [0, 2] }))).toBeUndefined();
    expect(who(over("ludo", { winner: 0, ended: { reason: "forfeit" } }))).toBeUndefined();
    expect(who(over("unknown", { winner: 0 }))).toBeUndefined();
  });
  it("is the same, with the same word, on every device", () => {
    const view = over("escoba", { winner: 0 });
    expect(finaleOf(view)).toEqual(finaleOf({ ...view, me: 2 }));
  });
});
