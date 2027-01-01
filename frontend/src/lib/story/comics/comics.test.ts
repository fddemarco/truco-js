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
import { due, withPartido, type League } from "../league";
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
      league = withPartido(league, next, [30, 9]);
    return league;
  },
}));

beforeEach(() => {
  vi.useFakeTimers();
  setStory({ hero: "novato" });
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
    expect(at("window")).toEqual({ music: "/audio/story/lluvia.ogg", rain: true });
    expect(at("warned")).toEqual({ music: "/audio/story/club.ogg", rain: false });
    expect(at("street", "teacher")).toEqual({ music: "/audio/story/maestro.ogg", rain: true });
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
    await fireEvent.click(screen.getByRole("button", { name: "Atrás" }));
    expect(showing()).toBe("arrives");
    expect(written()).toMatch(/^En tu pueblo/); // whole, without waiting
  });

  it("come one picture at a time, and go to Roca's table in the middle of chapter 1", async () => {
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
    const [truth, lie] = ["canto", "bluff"].map((id) =>
      shotsOf("equals").find((shot) => shot.id === id)!,
    );
    expect({ ...lie, id: "canto" }).toEqual(truth);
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
    for (const name of ["telon", "fin"])
      expect(existsSync(`static/audio/story/${name}.ogg`)).toBe(true);
  });

  it("close the curtain on each chapter, and on the whole story in the last one", async () => {
    for (const [comic, words, leave] of [
      ["teacher", "Fin del capítulo 1", "A jugar"],
      ["equals", "Fin", "Volver al mapa"],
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
    await open();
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

  it("tell each region of the Nacional on arriving there, before its rival", async () => {
    const switches = flags as Flags;
    const regions = ["mendoza", "tucuman", "cordoba", "mardel", "ushuaia"] as const;
    const won = ["barrial", "provincial"] as const;
    setStory({ hero: "novato", won: [...won], read: ["country"] });
    expect(comicDue("nacional")).toBeNull(); // the league hasn't started
    startLeague("nacional", 1);
    for (const [i, region] of regions.entries()) {
      expect(comicDue("nacional")).toBe(region);
      readComic(region);
      expect(comicDue("nacional")).toBeNull();
      if (region === "ushuaia") break;
      const first = { id: `${i}`, tier: "nacional", kind: "match", rival: i + 1 } as const;
      for (let n = 0; n < 3; n++) {
        expect(comicDue("nacional")).toBeNull(); // the same rival
        sit(first);
        await finish(first.id, [9, 30]); // losing doesn't stop the trip
      }
    }
    // With trips to wait for, it is seen at their end.
    setStory({ ...story(), read: ["country"] });
    switches.shop = true;
    setStory({ ...story(), waits: { nacional: { from: Date.now(), minutes: 30 } } });
    expect(comicDue("nacional")).toBeNull();
    expect(comicDue("nacional", Date.now() + 31 * 60_000)).toBe("ushuaia");
    switches.shop = false;
    setStory({ hero: "novata", won: [...won] });
    startLeague("nacional", 1);
    expect(comicDue("nacional")).toBeNull();
  });

  it("call each Flor by their flower, as the league's page does", () => {
    for (const locale of ["es", "en"] as const) {
      const texts: Record<string, string> = messages[locale];
      const regions = ["mendoza", "tucuman", "cordoba", "mardel", "ushuaia"];
      for (const [i, { id, flower }] of TIERS.nacional.rivals.entries())
        expect(texts[`truco.comic.${regions[i]}.${id}.1`]).toContain(flower![locale]);
    }
  });

  it("start with music, whichever is opened", () => {
    for (const comic of COMIC_IDS) expect(shotsOf(comic)[0].music, comic).toBeTruthy();
  });
});
