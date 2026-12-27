import { fireEvent, render, screen } from "@testing-library/svelte";
import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "$lib/truco/messages";
import {
  comicDue,
  comicsOf,
  HEROES,
  parseStory,
  readComic,
  setStory,
  startLeague,
} from "../story.svelte";
import { TIER_IDS } from "../tiers";
import Comic from "./Comic.svelte";
import { COMIC_IDS, PAGE, pagesOf, SILENT } from "./comics";

beforeEach(() => setStory({ hero: "novato" }));

describe("the comics", () => {
  it("have every drawing, inside its page, and all their words in both languages", () => {
    for (const comic of COMIC_IDS) {
      const keys: string[] = SILENT[comic].map((id) => `${id}.alt`);
      for (const hero of HEROES) {
        for (const { src, box, words } of pagesOf(comic, hero).flat()) {
          expect(existsSync(`static${src}`), src).toBe(true);
          expect(box[0] + box[2]).toBeLessThanOrEqual(PAGE.width);
          expect(box[1] + box[3]).toBeLessThanOrEqual(PAGE.height);
          keys.push(...words.map(({ text }) => text));
        }
      }
      for (const locale of ["es", "en"] as const) {
        const texts: Record<string, string> = messages[locale];
        for (const key of keys) expect(texts[`truco.comic.${comic}.${key}`], key).toBeTruthy();
      }
    }
  });

  it("have few words in a balloon", () => {
    for (const texts of Object.values(messages)) {
      for (const [key, text] of Object.entries(texts)) {
        if (/^truco\.comic\.\w+\.\w+$/.test(key))
          expect(text.split(/\s+/).length, key).toBeLessThanOrEqual(12);
      }
    }
  });

  it("come one drawing at a time, and end with the last", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "opening", hero: "novato", onDone });
    const drawings = pagesOf("opening", "novato").flat().length;
    expect(screen.getByText(/Recién llegás al barrio/)).toBeTruthy();
    expect(screen.queryByText("¡Ja, ja, ja!")).toBeNull();
    for (let i = 1; i < drawings; i++)
      await fireEvent.click(screen.getByRole("button", { name: "Seguir" }));
    expect(screen.getByText(/Ja, ja, ja/)).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole("button", { name: "A jugar" }));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("can be skipped", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "opening", hero: "novata", onDone });
    await fireEvent.click(screen.getByRole("button", { name: "Saltar" }));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("come up once, before their league", () => {
    expect(comicDue("barrial")).toBe("opening");
    expect(comicDue("mundial")).toBeNull(); // it isn't open
    readComic("opening");
    expect(comicDue("barrial")).toBeNull();
    setStory({ hero: "novato" });
    startLeague("barrial", 1);
    expect(comicDue("barrial")).toBeNull();
    setStory({ hero: "novato", won: ["barrial"] });
    expect(comicDue("provincial")).toBe("provincial");
    expect(parseStory('{"read":["opening","x"]}').read).toEqual(["opening"]);
  });

  it("tell who Roca was after the world champion's series, and the end after beating him", () => {
    const won = [...TIER_IDS];
    setStory({ hero: "novato", won, read: ["mundial"] });
    expect(comicDue("mundial")).toBeNull();
    setStory({ hero: "novato", won, beaten: ["mundial"], read: ["mundial"] });
    expect(comicDue("mundial")).toBe("campeon");
    readComic("campeon");
    expect(comicDue("mundial")).toBeNull();
    setStory({
      hero: "novato",
      won,
      beaten: ["mundial"],
      final: true,
      read: ["mundial", "campeon"],
    });
    expect(comicDue("mundial")).toBe("final");
    expect(comicsOf("mundial")).toEqual(["mundial", "campeon", "final"]);
  });
});
