import { afterEach, describe, expect, it } from "vitest";
import { GAMES } from "$lib/games";
import { parseProfile } from "$lib/profile.svelte";
import { arcadeGame, CARD_GAMES, gameAt, lookAt, nameTable } from "./look.svelte";

describe("where a theme reaches", () => {
  afterEach(() => nameTable(null));

  it("dresses the pages of every game, its table too", () => {
    for (const { id } of GAMES) expect(lookAt(`/${id}/local`, "neon"), id).toBe("neon");
    nameTable("damas");
    expect(lookAt("/play/abc", "neon")).toBe("neon");
  });

  it("leaves the hub and the settings alone", () => {
    for (const path of ["/", "/settings", "/settings/look", "/lab"])
      expect(lookAt(path, "neon"), path).toBe("classic");
  });

  it("is classic where the arcade look doesn't reach", () => {
    expect(lookAt("/truco", "arcade")).toBe("arcade");
    expect(lookAt("/domino", "arcade")).toBe("classic");
  });
});

describe("where the arcade look reaches", () => {
  afterEach(() => nameTable(null));

  it("dresses every page of a card game, and only while it is chosen", () => {
    for (const path of ["/truco", "/truco/rules/cantos", "/poker/local", "/solitario/play"]) {
      expect(arcadeGame(path, "arcade"), path).toBe(path.split("/")[1]);
      expect(arcadeGame(path, "classic"), path).toBeNull();
    }
  });

  it("leaves the hub, the settings and the other games alone", () => {
    for (const path of ["/", "/settings", "/settings/look", "/naval", "/domino/local", "/lab"]) {
      expect(arcadeGame(path, "arcade"), path).toBeNull();
    }
  });

  it("takes a table's game from its page, since the address doesn't say it", () => {
    expect(gameAt("/play/abc")).toBeNull();
    nameTable("escoba");
    expect(arcadeGame("/play/abc", "arcade")).toBe("escoba");
    nameTable("generala");
    expect(arcadeGame("/play/abc", "arcade")).toBeNull();
  });

  it("knows every game of cards the hub has", () => {
    const cards = GAMES.filter((g) => g.group === "cartas").map((g) => g.id);
    expect(CARD_GAMES.filter((id) => id !== "solitario")).toEqual(cards);
  });

  it("is kept in the profile, classic unless it says otherwise", () => {
    expect(parseProfile(JSON.stringify({ look: "arcade" })).look).toBe("arcade");
    expect(parseProfile(JSON.stringify({ look: "disco" })).look).toBe("classic");
    expect(parseProfile(JSON.stringify({ look: "neon" })).look).toBe("neon");
    expect(parseProfile(null).look).toBe("classic");
  });
});
