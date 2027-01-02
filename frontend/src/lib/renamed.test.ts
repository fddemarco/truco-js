import { beforeEach, describe, expect, it } from "vitest";
import { ACHIEVEMENTS } from "$lib/achievements/award";
import { parseBook } from "$lib/achievements/book.svelte";
import { CHARACTERS } from "$lib/avatar/avatar";
import { recordKey } from "$lib/ball/game";
import { TEAM_CORES, TEAM_LAYERS } from "$lib/bots/teamCatalog";
import { PICKS } from "$lib/bots/roster";
import { COMMANDS } from "$lib/keys";
import { parseProfile } from "$lib/profile.svelte";
import { loadSetup } from "$lib/setup/setup";
import markers from "$lib/markers.json";
import { LAYOUTS } from "$lib/mahjong/layouts";
import { ITEMS } from "$lib/shop/items";
import { openPurse } from "$lib/shop/purse.svelte";
import { sealed, unsealed } from "$lib/shop/seal";
import { ALL_SONGS } from "$lib/songs";
import { parseStory } from "$lib/story/story.svelte";
import { EVERY_LEVEL } from "$lib/tutorial/levels";
import { renamed, renameStored } from "./renamed";

const put = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
const got = (key: string) => JSON.parse(localStorage.getItem(key) ?? "null");

describe("renamed", () => {
  it("knows an id whole, and piece by piece", () => {
    expect(renamed("roca")).toBe("rock");
    expect(renamed("skin-roca_noel")).toBe("skin-rock_santa");
    expect(renamed("novato_barrial")).toBe("rookie_neighborhood");
    expect(renamed("mentiroso~50")).toBe("bluffer~50");
    expect(renamed("truco.agresivo.oro")).toBe("truco.aggressive.gold");
    expect(renamed("achievement.bolita.racha.madera")).toBe("achievement.ball.streak.wood");
    expect(renamed("/audio/truco/al-mazo.ogg")).toBe("/audio/truco/fold.ogg");
  });

  it("leaves every id of today as it is", () => {
    const today = [
      ...CHARACTERS,
      ...ITEMS.map(({ id }) => id),
      ...COMMANDS,
      ...markers.map(({ key }) => key),
      ...LAYOUTS.map(({ id }) => id),
      ...EVERY_LEVEL.map(({ id }) => id),
      ...PICKS.map(({ key }) => key),
      ...[...TEAM_CORES, ...TEAM_LAYERS].map(({ key }) => key),
      ...ALL_SONGS.map(({ file }) => file),
      ...Object.entries(ACHIEVEMENTS).flatMap(([game, { list }]) =>
        list.flatMap(({ id, levels }) => levels.map(({ material }) => `${game}.${id}.${material}`)),
      ),
      ...["pica_pica", "pairs_pica_pica", "toString"],
    ];
    expect(today.filter((id) => renamed(id) !== id)).toEqual([]);
  });
});

describe("renameStored", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the matchsticks and what was bought, under a seal that is believed", () => {
    const old = {
      fosforos: 1234,
      bought: ["skin-tiburon_buzo", "back-ojos"],
      using: { "skin:tiburon": "skin-tiburon_buzo" },
      gifts: ["achievement.truco.agresivo.oro"],
    };
    localStorage.setItem("purse", sealed(JSON.stringify(old)));
    renameStored();
    expect(openPurse(localStorage.getItem("purse"), false)).toMatchObject({
      matchsticks: 1234,
      bought: ["skin-shark_diver", "back-eyes"],
      using: { "skin:shark": "skin-shark_diver" },
      gifts: ["achievement.truco.aggressive.gold"],
    });
  });

  it("doesn't put a seal on a purse whose own is broken", () => {
    const forged = `00.${JSON.stringify({ fosforos: 99999 })}`;
    localStorage.setItem("purse", forged);
    renameStored();
    expect(localStorage.getItem("purse")).toBe(forged);
    expect(openPurse(forged, false).matchsticks).not.toBe(99999);
  });

  it("keeps the achievements, and the profile without touching what the player wrote", () => {
    localStorage.setItem("achievements", sealed(JSON.stringify({ counts: { "truco.mudo": 2 } })));
    put("profile", {
      name: "roca",
      character: "cabulera_gato",
      look: "cancha",
      customKeys: { me_voy_al_mazo: "KeyP", sena_05: "KeyO" },
      timing: { animations: 1, cantoMs: 900, senaMs: 300 },
      scoring: { target: 30, falta: "puntero", early_mazo: 2, pica_pica: "diferencia" },
    });
    renameStored();
    expect(parseBook(unsealed(localStorage.getItem("achievements")!)).counts).toEqual({
      "truco.silent": 2,
    });
    expect(parseProfile(localStorage.getItem("profile"))).toMatchObject({
      name: "roca",
      character: "mystic_cat",
      look: "pitch",
      customKeys: { fold: "KeyP", signal_05: "KeyO" },
      timing: { animations: 1, callMs: 900, signalMs: 300 },
      scoring: { falta: "leader", early_fold: 2, pica_pica: "difference" },
    });
  });

  it("keeps the story, and lets go of its match with the games of this device", () => {
    put("story", {
      hero: "novato",
      won: ["barrial"],
      bested: ["chispita", "cantera"],
      table: { id: "local.abc", tier: "barrial", kind: "match", rival: 1 },
      lesson: "local.def",
    });
    put("localgame:local.abc", { at: 1, data: "x" });
    put("game:local.abc", { seats: {}, at: 1 });
    put("game:online", { seats: { 0: "token" }, at: 1 });
    renameStored();
    expect(parseStory(localStorage.getItem("story"))).toMatchObject({
      hero: "rookie",
      won: ["neighborhood"],
      bested: ["sparkle", "quarry"],
      table: null,
      lesson: null,
    });
    expect(localStorage.getItem("localgame:local.abc")).toBeNull();
    expect(localStorage.getItem("game:local.abc")).toBeNull();
    expect(got("game:online")).toEqual({ seats: { 0: "token" }, at: 1 });
  });

  it("moves what each game keeps to its new name", () => {
    const way = { cups: 3, speed: "fast", length: "medium", double: true, party: true } as const;
    put("learn:damas", { "mover-y-comer": { stars: 3 } });
    put("learn:generala", { juegos: { stars: 2 } });
    put("setup:damas", { options: { game: "damas", comer: "soplar" }, bots: { all: "dificil" } });
    put("solo:solitario:records", { "1": { played: 4, won: 1 } });
    put("solo:bolita:records", { "3-rapida-media-dos-fiesta": 7 });
    put("solo:mahjong:options", { layout: "tortuga", assisted: false });
    put("tableSetup", { size: 4, soloRedondas: true, bots: { 2: "mentiroso" } });
    renameStored();
    expect(got("learn:checkers")).toEqual({ "move-and-capture": { stars: 3 } });
    expect(got("learn:generala")).toEqual({ boxes: { stars: 2 } });
    expect(got("setup:checkers")).toEqual({
      options: { game: "checkers", capture: "huff" },
      bots: { all: "hard" },
    });
    expect(got("solo:solitaire:records")).toEqual({ "1": { played: 4, won: 1 } });
    expect(got("solo:ball:records")).toEqual({ [recordKey(way)]: 7 });
    expect(got("solo:mahjong:options")).toEqual({ layout: "turtle", assisted: false });
    expect(loadSetup()).toMatchObject({ soloFullTables: true, bots: { 2: "bluffer" } });
    expect(localStorage.getItem("learn:damas")).toBeNull();
  });

  it("happens once", () => {
    renameStored();
    put("profile", { look: "cancha" });
    renameStored();
    expect(got("profile")).toEqual({ look: "cancha" });
  });
});
