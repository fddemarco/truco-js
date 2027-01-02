import { fireEvent, render, screen } from "@testing-library/svelte";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flags, type Flags } from "$lib/flags";
import messages from "$lib/truco/messages";
import {
  comicDue,
  comicsOf,
  finish,
  parseStory,
  readComic,
  setStory,
  sit,
  startLeague,
  story,
  taught,
} from "../story.svelte";
import { due, withMatch, type League } from "../league";
import { TIER_IDS, TIERS, type Tier } from "../tiers";
import Comic from "./Comic.svelte";
import {
  CHAPTERS,
  COMIC_IDS,
  LAST_CHAPTER,
  musicOf,
  pictureOf,
  shotsOf,
  type ComicId,
} from "./comics";

// The matches between rivals are not what is tested here: whoever comes first wins them.
vi.mock("../field", () => ({
  playField: async (tier: Tier, league: League) => {
    for (let [next] = due(tier, league); next; [next] = due(tier, league))
      league = withMatch(league, next, [30, 9]);
    return league;
  },
}));

beforeEach(() => {
  vi.useFakeTimers();
  setStory({ hero: "rookie" });
});
afterEach(() => vi.useRealTimers());

const next = () => fireEvent.click(screen.getByRole("button", { name: "Seguir" }));
/** Opens the curtain of a chapter and waits until it is out of the way. */
async function open() {
  await next();
  await vi.advanceTimersByTimeAsync(2_800);
}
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
    expect(at("window")).toEqual({ music: "/audio/story/drizzle.ogg", rain: true });
    expect(at("warned")).toEqual({ music: "/audio/story/club.ogg", rain: false });
    expect(at("street", "teacher")).toEqual({ music: "/audio/story/master.ogg", rain: true });
  });

  it("write each line letter by letter: a tap ends it, and the next one goes on", async () => {
    render(Comic, { comic: "opening", onDone: vi.fn() });
    await open();
    const first = "Recién llegás al barrio. Es de noche, llueve y no conocés a nadie.";
    const written = () => {
      const line = document.querySelector(".line")!.cloneNode(true) as Element;
      for (const later of line.querySelectorAll(".unwritten")) later.remove();
      return line.textContent?.trim();
    };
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
    await fireEvent.keyDown(document.querySelector("dialog")!, { key: "ArrowLeft" });
    expect(showing()).toBe("arrives");
    expect(written()).toMatch(/^En tu pueblo/); // whole, without waiting
  });

  it("come one picture at a time, and go to Rock's table in the middle of chapter 1", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "opening", onDone });
    await open();
    for (let i = 0; i < 300 && !screen.queryByRole("button", { name: "A jugar" }); i++)
      await (screen.queryByRole("button", { name: "Seguir" }) ? next() : vi.runAllTimersAsync());
    expect(showing()).toBe(shotsOf("opening").at(-1)!.id);
    const end = screen.getByRole("button", { name: "A jugar" });
    await fireEvent.click(end); // the line, whole
    expect(onDone).not.toHaveBeenCalled();
    await fireEvent.click(end);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("sing the last bluff with the very picture of the truco that was true", () => {
    const [truth, lie] = ["call", "bluff"].map((id) =>
      shotsOf("equals").find((shot) => shot.id === id)!,
    );
    expect({ ...lie, id: "call" }).toEqual(truth);
  });

  it("open each chapter on its title, by itself or at a tap", async () => {
    render(Comic, { comic: "country", onDone: vi.fn() });
    expect(screen.getByText("Capítulo 3")).toBeTruthy();
    expect(screen.getByText("Rumbo al Nacional")).toBeTruthy();
    expect(document.querySelector("[data-shot]")).toBeNull(); // nothing begins behind it
    await vi.advanceTimersByTimeAsync(4_000);
    expect(showing()).toBe(shotsOf("country")[0].id);
    await vi.advanceTimersByTimeAsync(2_800);
    expect(screen.queryByText("Capítulo 3")).toBeNull();
  });

  it("have one opening and one ending for each chapter, in order", () => {
    const all = COMIC_IDS.map((id) => CHAPTERS[id]);
    const ns = [1, 2, 3, 4, 5, LAST_CHAPTER];
    expect(all.filter(({ opens }) => opens !== false).map(({ n }) => n)).toEqual(ns);
    expect(all.filter(({ closes }) => closes !== false).map(({ n }) => n)).toEqual(ns);
    for (const locale of ["es", "en"] as const)
      for (const n of ns)
        expect(
          (messages[locale] as Record<string, string>)[`truco.comic.chapter.${n}`],
        ).toBeTruthy();
    for (const name of ["curtain", "finale"])
      expect(existsSync(`static/audio/story/${name}.ogg`)).toBe(true);
  });

  it("close the curtain on each chapter, and on the whole story in the last one", async () => {
    for (const [comic, words, leave] of [
      ["teacher", "Fin del capítulo 1", "A jugar"],
      ["equals", "Fin", "Volver a la historia"],
    ] as const) {
      const onDone = vi.fn();
      const { unmount } = render(Comic, { comic, onDone });
      if (comic === "equals") await open();
      const closed = () => document.querySelector(".curtain.closes");
      for (let i = 0; i < 300 && !closed(); i++) await next();
      expect(showing()).toBe(shotsOf(comic).at(-1)!.id);
      expect(screen.queryByText(words)).toBeNull();
      await vi.advanceTimersByTimeAsync(4_100);
      expect(screen.getByText(words)).toBeTruthy();
      expect(onDone).not.toHaveBeenCalled();
      await fireEvent.click(screen.getByRole("button", { name: leave }));
      expect(onDone).toHaveBeenCalledOnce();
      unmount();
    }
  });

  it("show the whole ending at a tap, and leave at the next", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "teacher", onDone });
    for (let i = 0; i < 200 && !document.querySelector(".closes"); i++) await next();
    await fireEvent.click(document.querySelector("dialog")!);
    expect(screen.getByText("Fin del capítulo 1")).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
    await fireEvent.click(document.querySelector("dialog")!);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("stop for a class on the way, which takes an answer before going on", async () => {
    render(Comic, { comic: "road", onDone: vi.fn() });
    await open();
    for (let i = 0; i < 50 && !screen.queryByRole("group"); i++) await next();
    expect(showing()).toBe("suitcase");
    for (let i = 0; i < 3; i++) await fireEvent.click(document.querySelector("dialog")!);
    expect(screen.getByRole("group").getAttribute("aria-label")).toMatch(
      /^Una clásica son treinta tantos/,
    );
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
    await open();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(showing()).toBe("arrives");
    for (let i = 0; i < 200 && showing() !== "trembles"; i++) await next();
    await vi.advanceTimersByTimeAsync(4_000);
    expect(showing()).toBe("laughs");
  });

  it("can be skipped with a button that is only there at first, or with Escape", async () => {
    const onDone = vi.fn();
    render(Comic, { comic: "opening", onDone });
    await fireEvent.click(screen.getByRole("button", { name: "Saltar" }));
    expect(onDone).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(7_000);
    expect(screen.getByRole("button", { name: "Saltar" })).toBeTruthy();
    await vi.advanceTimersByTimeAsync(1_500);
    expect(screen.queryByRole("button", { name: "Saltar" })).toBeNull();
    await fireEvent(document.querySelector("dialog")!, new Event("cancel"));
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it("come up once, one after the other before their league, and only to who is in them", () => {
    expect(comicDue("neighborhood")).toBe("opening");
    readComic("opening");
    expect(comicDue("neighborhood")).toBeNull(); // Rock's lesson comes first
    taught();
    expect(comicDue("neighborhood")).toBe("teacher");
    readComic("teacher");
    expect(comicDue("neighborhood")).toBeNull();
    expect(comicsOf("neighborhood")).toEqual(["opening", "teacher"]);
    setStory({ hero: "rookie" });
    startLeague("neighborhood", 1);
    expect(comicDue("neighborhood")).toBeNull();
    expect(comicDue("provincial")).toBeNull(); // not open yet
    setStory({ hero: "rookie", won: ["neighborhood"] });
    expect(comicDue("provincial")).toBe("road");
    readComic("road");
    expect(comicDue("provincial")).toBeNull();
    setStory({ hero: "rookie", won: ["neighborhood", "provincial"] });
    expect(comicDue("national")).toBe("country");
    setStory({ hero: "rookie", won: ["neighborhood", "provincial", "national"] });
    expect(comicDue("world")).toBe("world");
    // The last one comes after the champion's series, on the same league's page.
    const won = [...TIER_IDS];
    setStory({ hero: "rookie", won, read: ["world"] });
    expect(comicDue("world")).toBeNull();
    setStory({ hero: "rookie", won, read: ["world"], beaten: ["world"] });
    expect(comicDue("world")).toBe("truth");
    expect(comicDue("neighborhood")).toBeNull();
    readComic("truth");
    expect(comicDue("world")).toBeNull();
    // And the end of the story, once Rock is beaten too.
    setStory({ hero: "rookie", won, read: ["world", "truth"], beaten: ["world"], final: true });
    expect(comicDue("world")).toBe("equals");
    expect(comicDue("national")).toBeNull();
    readComic("equals");
    expect(comicDue("world")).toBeNull();
    setStory({ hero: "novice" });
    expect(comicsOf("neighborhood")).toEqual([]);
    expect(parseStory('{"read":["opening","x"]}').read).toEqual(["opening"]);
  });

  it("tell each region of the National on arriving there, before its rival", async () => {
    const switches = flags as Flags;
    const regions = ["mendoza", "tucuman", "cordoba", "mardel", "ushuaia"] as const;
    const won = ["neighborhood", "provincial"] as const;
    setStory({ hero: "rookie", won: [...won], read: ["country"] });
    expect(comicDue("national")).toBeNull(); // the league hasn't started
    startLeague("national", 1);
    for (const [i, region] of regions.entries()) {
      expect(comicDue("national")).toBe(region);
      readComic(region);
      expect(comicDue("national")).toBeNull();
      if (region === "ushuaia") break;
      const first = { id: `${i}`, tier: "national", kind: "match", rival: i + 1 } as const;
      for (let n = 0; n < 3; n++) {
        expect(comicDue("national")).toBeNull(); // the same rival
        sit(first);
        await finish(first.id, [9, 30]); // losing doesn't stop the trip
      }
    }
    // With trips to wait for, it is seen at their end.
    setStory({ ...story(), read: ["country"] });
    switches.shop = true;
    setStory({ ...story(), waits: { national: { from: Date.now(), minutes: 30 } } });
    expect(comicDue("national")).toBeNull();
    expect(comicDue("national", Date.now() + 31 * 60_000)).toBe("ushuaia");
    switches.shop = false;
    setStory({ hero: "novice", won: [...won] });
    startLeague("national", 1);
    expect(comicDue("national")).toBeNull();
  });

  it("call each Flor by their flower, as the league's page does", () => {
    for (const locale of ["es", "en"] as const) {
      const texts: Record<string, string> = messages[locale];
      const regions = ["mendoza", "tucuman", "cordoba", "mardel", "ushuaia"];
      for (const [i, { id, flower }] of TIERS.national.rivals.entries())
        expect(texts[`truco.comic.${regions[i]}.${id}.1`]).toContain(flower![locale]);
    }
  });

  it("start with music, whichever is opened", () => {
    for (const comic of COMIC_IDS) expect(shotsOf(comic)[0].music, comic).toBeTruthy();
  });
});
