import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { goto } from "$app/navigation";
import { envidoFlat, versionOf } from "$lib/setup/variants";
import { createTable } from "$lib/table/create";
import messages from "$lib/truco/messages";
import { cards, envidoPoints, handWinner, rank, tally, trucoPoints } from "$lib/tutorial/truco";
import { classOf, openClasses } from "./classes";
import { COMIC_IDS, shotsOf } from "./comics/comics";
import Practice from "./Practice.svelte";
import { practiceFor, scoringFor } from "./match";
import StoryPage from "./StoryPage.svelte";
import { classDue, parseStory, setStory, story } from "./story.svelte";
import { Talk } from "./talk.svelte";
import { TIER_IDS, TIERS, type TierId } from "./tiers";

vi.mock("$app/navigation", () => ({ goto: vi.fn() }));
vi.mock("$lib/table/create", () => ({ createTable: vi.fn() }));
vi.mock("$lib/local/localTable", async (original) => ({
  ...(await original<object>()),
  warmLocalTable: vi.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  setStory({ hero: "rookie" });
});

const es: Record<string, string> = messages.es;
/** What the right answer of a question says, or its cards. */
function answer(league: TierId, key: string): string {
  const line = classOf(league).find((each) => each.key === key)!;
  const { options, right } = line.quiz!;
  return typeof options === "number" ? es[`${key}.${right}`] : options[right];
}

describe("Rock's classes", () => {
  it("have their words in both languages, and a right answer among the options", () => {
    for (const locale of ["es", "en"] as const) {
      const texts: Record<string, string> = messages[locale];
      for (const { key, quiz } of TIER_IDS.flatMap((id) => classOf(id))) {
        const { options, right } = quiz!;
        const count = typeof options === "number" ? options : options.length;
        expect(right, key).toBeLessThan(count);
        const written = typeof options === "number" ? [...Array(count).keys()] : [];
        for (const each of [key, `${key}.why`, ...written.map((n) => `${key}.${n}`)])
          expect(texts[each], each).toBeTruthy();
      }
    }
  });

  it("answer what the rules say", () => {
    const lesson = (key: string) => answer("neighborhood", `truco.lesson.${key}`);
    const provincial = (n: number) => answer("provincial", `truco.class.provincial.${n}`);
    const national = (n: number) => answer("national", `truco.class.national.${n}`);
    const words = ["Ninguno", "Uno", "Dos", "Tres", "Cuatro", "Cinco"];

    const trio = classOf("neighborhood")[0].quiz!.options as string[];
    const best = Math.max(...trio.map((code) => rank(cards(code)[0])));
    expect(rank(cards(lesson("1.start.1"))[0])).toBe(best);
    expect(handWinner(["tie", 0], 1)).toBe(0); // (7.6)
    expect(lesson("2.start.1")).toBe("El que gana la segunda");
    expect(tally(cards(lesson("3.start.0")))).toBeGreaterThanOrEqual(20);
    expect(tally(cards("4b 3c 2o"))).toBeLessThan(20);
    expect(lesson("5.start.0")).toBe(words[trucoPoints("truco", true)]);
    expect(lesson("6.truco.1")).toBe(words[trucoPoints("truco", false)]);
    expect(provincial(2)).toBe(words[trucoPoints("retruco", true)]);
    expect(new Set(cards(national(0)).map(({ suit }) => suit)).size).toBe(1);

    // What each province changes, as its rival plays it.
    const played = (id: string) =>
      scoringFor(
        "national",
        "match",
        TIERS.national.rivals.find((rival) => rival.id === id)!,
      );
    expect(played("gambler").flor && played("comet").flor).toBe(true);
    expect(played("spark").falta).toBe("match");
    expect(envidoFlat(played("penumbra"))).toBe(true);
    expect(envidoPoints(["envido", "real_envido"], true)).not.toBe(3);
    expect(played("comet").early_fold).toBe(2);
  });

  it("take one answer, and go on only after it", () => {
    const talk = new Talk(classOf("provincial"));
    talk.next();
    expect(talk.lines).toHaveLength(4);
    talk.pick(0);
    talk.pick(1); // no second try
    expect(talk.picked).toBe(0);
    talk.next();
    expect(talk.lines).toHaveLength(3);
    expect(talk.asking).toBe(true);
  });

  it("come with each league, told on its trip or before it", () => {
    expect(openClasses()).toEqual(["neighborhood"]);
    setStory({ hero: "rookie", won: ["neighborhood", "provincial", "national"] });
    expect(openClasses()).toEqual([...TIER_IDS]);
    const told = COMIC_IDS.flatMap(shotsOf).flatMap(({ teaches }) => teaches ?? []);
    expect([...new Set(told)]).toEqual(["provincial", "national", "world"]);
    // The National's is told a question at a time, each in its region.
    const asked = COMIC_IDS.flatMap(shotsOf).flatMap(({ asks }) => asks ?? []);
    expect(asked.toSorted()).toEqual(classOf("national").map((_, n) => n));
    expect(classOf("national", [1]).map(({ key }) => key)).toEqual(["truco.class.national.1"]);
    expect(TIER_IDS.filter(classDue)).toEqual([]);
  });

  it("is had once by itself where no comic is drawn for the player, and stays on the page", async () => {
    setStory({ hero: "novice", won: ["neighborhood", "provincial", "national"] });
    render(StoryPage, { id: "world" });
    expect(screen.getByTestId("class-scene")).toBeTruthy();
    expect(screen.queryByTestId("story-map")).toBeNull();
    await fireEvent(screen.getByTestId("class-scene"), new Event("cancel"));
    expect(screen.getByTestId("story-map")).toBeTruthy();
    expect(parseStory(localStorage.getItem("story")).classes).toEqual(["world"]);
    expect(story().classes).toEqual(["world"]);
    await fireEvent.click(screen.getByRole("button", { name: "Los partidos a treinta" }));
    expect(screen.getByTestId("class-scene")).toBeTruthy();
  });
});

describe("practising for a league", () => {
  it("is played like it, and in any of its versions", () => {
    expect(practiceFor("neighborhood").target).toBe(15);
    expect(practiceFor("provincial").target).toBe(30);
    const { rivals } = TIERS.national;
    const versions = rivals.map((_, n) =>
      versionOf(practiceFor("national", () => n / rivals.length)),
    );
    expect(versions).toEqual(["mendocino", "tucumano", "cordobes", "bonaerense", "rulebook"]);
    // The World draws one for each match.
    const drawn = Array.from({ length: 50 }, (_, n) =>
      versionOf(practiceFor("world", () => n / 50)),
    );
    expect(new Set(drawn)).toEqual(new Set(TIERS.world.versions));
  });

  it("says which one before dealing it, and the story doesn't hear of it", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.7);
    vi.mocked(createTable).mockResolvedValue({ id: "local.p" });
    render(Practice, { id: "national" });
    await fireEvent.click(screen.getByRole("button", { name: /Truco Bonaerense.*A 40/s }));
    const { body } = vi.mocked(createTable).mock.calls[0][0];
    expect(body).toMatchObject({ scoring: { target: 40, flor: true } });
    expect(goto).toHaveBeenCalledWith("/play/local.p");
    expect(story().table).toBeNull();
    vi.restoreAllMocks();
  });
});
