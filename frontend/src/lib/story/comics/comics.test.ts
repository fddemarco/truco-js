import { fireEvent, render, screen } from "@testing-library/svelte";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "$lib/truco/messages";
import { comicDue, comicOf, parseStory, readComic, setStory, startLeague } from "../story.svelte";
import Comic from "./Comic.svelte";
import { COMIC_IDS, pictureOf, shotsOf } from "./comics";

beforeEach(() => {
  vi.useFakeTimers();
  setStory({ hero: "novato" });
});
afterEach(() => vi.useRealTimers());

const next = () => fireEvent.click(screen.getByRole("button", { name: "Seguir" }));
const showing = () => document.querySelector("[data-shot]:not(.under)")!.getAttribute("data-shot");

describe("the comics", () => {
  it("have every picture, and all their words in both languages", () => {
    for (const comic of COMIC_IDS) {
      for (const shot of shotsOf(comic)) {
        expect(existsSync(`static${pictureOf(comic, shot)}`), shot.id).toBe(true);
        for (const locale of ["es", "en"] as const) {
          const texts: Record<string, string> = messages[locale];
          for (const key of [`${shot.id}.alt`, ...(shot.words ?? []).map(({ text }) => text)])
            expect(texts[`truco.comic.${comic}.${key}`], key).toBeTruthy();
        }
      }
    }
  });

  it("wait for a tap where something is said, except a caption that only sets the scene", () => {
    for (const { id, hold, words } of COMIC_IDS.flatMap(shotsOf))
      if (hold) expect(words?.every(({ as }) => as === "caption") ?? true, id).toBe(true);
  });

  it("come one picture at a time, and end with the last", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "opening", onDone });
    const { length } = shotsOf("opening");
    expect(screen.getByText("Recién llegás al barrio.")).toBeTruthy();
    for (let i = 1; i < length; i++) await next();
    expect(showing()).toBe("street");
    expect(onDone).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole("button", { name: "A jugar" }));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("go on by themselves where two scenes are joined, but not after going back", async () => {
    render(Comic, { comic: "opening", onDone: vi.fn() });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(showing()).toBe("arrives");
    await next();
    await vi.advanceTimersByTimeAsync(3_900);
    expect(showing()).toBe("room");
    await fireEvent.click(screen.getByRole("button", { name: "Atrás" }));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(showing()).toBe("bus");
  });

  it("can be skipped", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "opening", onDone });
    await fireEvent.click(screen.getByRole("button", { name: "Saltar" }));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("come up once, before their league, and only to who is in the pictures", () => {
    expect(comicDue("barrial")).toBe("opening");
    readComic("opening");
    expect(comicDue("barrial")).toBeNull();
    expect(comicOf("barrial")).toBe("opening");
    setStory({ hero: "novato" });
    startLeague("barrial", 1);
    expect(comicDue("barrial")).toBeNull();
    setStory({ hero: "novata" });
    expect(comicOf("barrial")).toBeNull();
    expect(parseStory('{"read":["opening","x"]}').read).toEqual(["opening"]);
  });
});
