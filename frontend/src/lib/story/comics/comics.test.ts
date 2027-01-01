import { fireEvent, render, screen } from "@testing-library/svelte";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "$lib/truco/messages";
import {
  comicDue,
  comicsOf,
  parseStory,
  readComic,
  setStory,
  startLeague,
  taught,
} from "../story.svelte";
import { TIER_IDS } from "../tiers";
import Comic from "./Comic.svelte";
import { COMIC_IDS, musicOf, pictureOf, shotsOf, type ComicId } from "./comics";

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
          const keys = [
            `${shot.id}.alt`,
            ...(shot.words ?? []).map(({ text }) => text),
            ...(shot.says ?? []).map((_, n) => `${shot.id}.${n}`),
          ];
          for (const key of keys) expect(texts[`truco.comic.${comic}.${key}`], key).toBeTruthy();
        }
      }
    }
  });

  it("wait for a tap where something is said, and go on where nothing is", () => {
    for (const { id, hold, says } of COMIC_IDS.flatMap(shotsOf)) expect(!!hold, id).toBe(!says);
  });

  it("have their music, which changes with the scene and goes on until the next", () => {
    for (const shot of COMIC_IDS.flatMap(shotsOf))
      if (shot.music) expect(existsSync(`static/audio/story/${shot.music}.ogg`)).toBe(true);
    const at = (id: string, comic: ComicId = "opening") => {
      const shots = shotsOf(comic);
      return musicOf(
        shots,
        shots.findIndex((shot) => shot.id === id),
      );
    };
    expect(at("window")).toEqual({ music: "/audio/story/lluvia.ogg", rain: true });
    expect(at("warned")).toEqual({ music: "/audio/story/club.ogg", rain: false });
    expect(at("street", "teacher")).toEqual({ music: "/audio/story/maestro.ogg", rain: true });
  });

  it("write each line letter by letter: a tap ends it, and the next one goes on", async () => {
    render(Comic, { comic: "opening", onDone: vi.fn() });
    const first = "Recién llegás al barrio. Es de noche, llueve y no conocés a nadie.";
    const written = () => document.querySelector(".line")!.firstChild!.textContent;
    await vi.advanceTimersByTimeAsync(900);
    expect(written()!.length).toBeGreaterThan(2);
    expect(written()!.length).toBeLessThan(first.length);
    await next();
    expect(written()).toBe(first);
    await next();
    expect(showing()).toBe("arrives");
    expect(document.querySelector("[aria-live]")!.textContent).toMatch(/^En tu pueblo/);
    await next();
    await next();
    expect(showing()).toBe("bus");
    await fireEvent.click(screen.getByRole("button", { name: "Atrás" }));
    expect(showing()).toBe("arrives");
    expect(written()).toMatch(/^En tu pueblo/); // whole, without waiting
  });

  it("come one picture at a time, and end with the last", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "teacher", onDone });
    for (let i = 0; i < 200 && !screen.queryByRole("button", { name: "A jugar" }); i++)
      await next();
    expect(showing()).toBe("waits");
    expect(document.querySelector("[aria-live]")!.textContent).toBe("Paciencia.");
    const end = screen.getByRole("button", { name: "A jugar" });
    await fireEvent.click(end); // his line, whole
    expect(onDone).not.toHaveBeenCalled();
    await fireEvent.click(end);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("sing the last bluff with the very picture of the truco that was true", () => {
    const [truth, lie] = ["canto", "bluff"].map((id) =>
      shotsOf("equals").find((shot) => shot.id === id)!,
    );
    expect({ ...lie, id: "canto" }).toEqual(truth);
  });

  it("say that the story ends, in the last one", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "equals", onDone });
    for (let i = 0; i < 300 && !screen.queryByRole("button", { name: "Fin" }); i++) await next();
    expect(showing()).toBe("everyone");
    await fireEvent.click(screen.getByRole("button", { name: "Fin" })); // the line, whole
    await fireEvent.click(screen.getByRole("button", { name: "Fin" }));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("stop for a class on the way, which takes an answer before going on", async () => {
    render(Comic, { comic: "road", onDone: vi.fn() });
    for (let i = 0; i < 50 && !screen.queryByRole("group"); i++) await next();
    expect(showing()).toBe("suitcase");
    for (let i = 0; i < 3; i++) await fireEvent.click(document.querySelector("dialog")!);
    expect(screen.getByRole("group").getAttribute("aria-label")).toMatch(/^Ahora es a treinta/);
    await fireEvent.click(screen.getByRole("button", { name: "Con 10 puntos" }));
    expect(document.querySelector("[aria-live]")!.textContent).toMatch(/^No\. Los primeros quince/);
    expect(screen.getByRole("button", { name: /Con 16 puntos/ })).toHaveProperty("disabled", true);
    for (let i = 0; i < 30 && showing() === "suitcase"; i++) {
      const option = document.querySelector<HTMLButtonElement>(".option:enabled");
      if (option) await fireEvent.click(option);
      await next();
    }
    expect(showing()).toBe("reflection");
  });

  it("go on by themselves where nothing is said, and only there", async () => {
    render(Comic, { comic: "opening", onDone: vi.fn() });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(showing()).toBe("arrives");
    for (let i = 0; i < 200 && showing() !== "trembles"; i++) await next();
    await vi.advanceTimersByTimeAsync(4_000);
    expect(showing()).toBe("laughs");
  });

  it("can be skipped", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "opening", onDone });
    await fireEvent.click(screen.getByRole("button", { name: "Saltar" }));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("come up once, one after the other before their league, and only to who is in them", () => {
    expect(comicDue("barrial")).toBe("opening");
    readComic("opening");
    expect(comicDue("barrial")).toBeNull(); // Roca's lesson comes first
    taught();
    expect(comicDue("barrial")).toBe("teacher");
    readComic("teacher");
    expect(comicDue("barrial")).toBeNull();
    expect(comicsOf("barrial")).toEqual(["opening", "teacher"]);
    setStory({ hero: "novato" });
    startLeague("barrial", 1);
    expect(comicDue("barrial")).toBeNull();
    expect(comicDue("provincial")).toBeNull(); // not open yet
    setStory({ hero: "novato", won: ["barrial"] });
    expect(comicDue("provincial")).toBe("road");
    readComic("road");
    expect(comicDue("provincial")).toBeNull();
    setStory({ hero: "novato", won: ["barrial", "provincial"] });
    expect(comicDue("nacional")).toBe("country");
    setStory({ hero: "novato", won: ["barrial", "provincial", "nacional"] });
    expect(comicDue("mundial")).toBe("world");
    // The last one comes after the champion's series, on the same league's page.
    const won = [...TIER_IDS];
    setStory({ hero: "novato", won, read: ["world"] });
    expect(comicDue("mundial")).toBeNull();
    setStory({ hero: "novato", won, read: ["world"], beaten: ["mundial"] });
    expect(comicDue("mundial")).toBe("truth");
    expect(comicDue("barrial")).toBeNull();
    readComic("truth");
    expect(comicDue("mundial")).toBeNull();
    // And the end of the story, once Roca is beaten too.
    setStory({ hero: "novato", won, read: ["world", "truth"], beaten: ["mundial"], final: true });
    expect(comicDue("mundial")).toBe("equals");
    expect(comicDue("nacional")).toBeNull();
    readComic("equals");
    expect(comicDue("mundial")).toBeNull();
    setStory({ hero: "novata" });
    expect(comicsOf("barrial")).toEqual([]);
    expect(parseStory('{"read":["opening","x"]}').read).toEqual(["opening"]);
  });

  it("start with music, whichever is opened", () => {
    for (const comic of COMIC_IDS) expect(shotsOf(comic)[0].music, comic).toBeTruthy();
  });
});
