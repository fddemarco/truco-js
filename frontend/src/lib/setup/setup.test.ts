import { beforeEach, describe, expect, it } from "vitest";
import { CHARACTERS } from "$lib/avatar/avatar";
import { dicePool } from "$lib/bots/dice";
import { CHAMPION, ROSTER } from "$lib/bots/roster";
import {
  saveTeamBot,
  loadTeamBots,
  TEAM_CHAMPION,
  TEAM_CORES,
  TEAM_LAYERS,
  teamChampion,
  teamKey,
} from "$lib/bots/teams";
import { botCard, botGroups, botSeat, championOf, shortlist, type BotSources } from "./bots";
import { firstSeats, rollBots, withCharacter } from "./seats";
import { DEFAULT_SETUP, formatOf, loadSetup, parseSetup, saveSetup, SIZES } from "./setup";

const src = (size: 2 | 4 | 6, more: Partial<BotSources> = {}): BotSources => ({
  size,
  locale: "es",
  saved: [],
  presets: [{ key: "prolijo", name: "Prolijo" } as never],
  ...more,
});

beforeEach(() => localStorage.clear());

describe("the table's settings", () => {
  it("plays pica-pica with partners unless only redondas is on", () => {
    const formats = SIZES.flatMap((size) =>
      [false, true].map((soloRedondas) => formatOf({ size, soloRedondas })),
    );
    expect(formats).toEqual([
      "pica_pica",
      "pica_pica",
      "parejas_pica_pica",
      "parejas",
      "reglamento",
      "redonda",
    ]);
  });

  it("remembers the last table and drops what it can't read", () => {
    const setup = { ...DEFAULT_SETUP, size: 6 as const, party: "caos" as const, bots: { 6: "x" } };
    saveSetup(setup);
    expect(loadSetup()).toEqual(setup);
    expect(parseSetup("{")).toEqual(DEFAULT_SETUP);
    expect(parseSetup('{"size":5,"mode":"x","party":3,"bots":[1],"soloRedondas":1}')).toEqual(
      DEFAULT_SETUP,
    );
  });
});

describe("the bots a table offers", () => {
  it("has a champion for each size, first in its short list", () => {
    expect(championOf(2)).toBe(`rated:${CHAMPION.key}`);
    for (const size of [4, 6] as const) expect(championOf(size)).toBe(teamChampion());
    for (const size of SIZES) {
      const list = shortlist(src(size));
      expect(list).toHaveLength(6);
      expect(list[0].value).toBe(championOf(size));
      const elos = list.map((b) => b.elo!);
      expect(elos).toEqual([...elos].sort((a, b) => b - a));
    }
  });

  it("offers every level of the champion, and with partners one bot of each other style", () => {
    const levels = ROSTER.filter((b) => b.title).map((b) => `rated:${b.key}`);
    const values = shortlist(src(2)).map((b) => b.value);
    expect(values).toEqual(expect.arrayContaining(levels));
    for (const size of [4, 6] as const) {
      const list = shortlist(src(size));
      const [champions, styles] = [true, false].map((of) =>
        list.filter((b) => b.value.startsWith(teamChampion()) === of),
      );
      expect(new Set(champions.map((b) => b.name)).size).toBe(TEAM_CHAMPION.levels.length);
      expect(new Set(styles.map((b) => b.name)).size).toBe(styles.length);
    }
  });

  it("only seats a bot where it can play", () => {
    expect(botCard(championOf(2), src(4))).toBeNull();
    expect(botCard(championOf(4), src(2))).toBeNull();
    for (const bad of ["rated:none", "team:none@live", "team:x", "teamsaved:gone", "preset:none"])
      for (const size of SIZES) expect(botCard(bad, src(size))).toBeNull();
    // A choice that is gone plays as the champion.
    expect(botSeat("teamsaved:gone", src(4))).toMatchObject({
      kind: "client_bot",
      client_bot: championOf(4),
    });
  });

  it("sends each kind of bot as the server knows it", () => {
    expect(botSeat("preset:prolijo", src(2))).toMatchObject({ kind: "bot", bot_preset: "prolijo" });
    // Whoever plays their whole team meets the champion that sees its own team's cards too.
    const whole = { ...src(4), wholeTeam: true };
    expect(botSeat("team:champion~10", whole).client_bot).toBe("team:shared~10");
    expect(botSeat("team:sheriff@live", whole).client_bot).toBe("team:sheriff@live");
    expect(botSeat(championOf(2), src(2))).toMatchObject({
      client_bot: CHAMPION.key,
      marker: CHAMPION.marker,
    });
    const mine = saveTeamBot({ name: "Mío", core: "prolijo", layer: "socio", marker: "ojo" });
    const saved = src(4, { saved: loadTeamBots() });
    expect(botSeat(`teamsaved:${mine.id}`, saved)).toMatchObject({
      client_bot: "team:prolijo@socio",
      marker: "ojo",
    });
    expect(botGroups(saved, "")[1].bots[0]).toMatchObject({ name: "Mío" });
  });

  it("gives the world champion a group of its own, the first one", () => {
    for (const size of SIZES) {
      const [first, ...rest] = botGroups(src(size), championOf(size));
      expect(first.bots.map((b) => b.value)).toEqual([championOf(size)]);
      expect(rest.flatMap((g) => g.bots.map((b) => b.value))).not.toContain(championOf(size));
    }
  });

  it("puts the champions first in every group, and each from the strongest", () => {
    for (const size of SIZES)
      for (const group of botGroups(src(size), championOf(size)).filter(
        (g) => g.tone !== "plain",
      )) {
        const named = group.bots.map((b) => /^Campeón/.test(b.name));
        expect(named).toEqual([...named].sort((a, b) => Number(b) - Number(a)));
        for (const champions of [true, false]) {
          const elos = group.bots.filter((_, i) => named[i] === champions).map((b) => b.elo!);
          expect(elos).toEqual([...elos].sort((a, b) => b - a));
        }
      }
  });

  it("gives no two rule bots the same name, in either language", () => {
    for (const locale of ["es", "en"] as const) {
      const names = TEAM_CORES.flatMap((c) =>
        TEAM_LAYERS.map((l) => botCard(teamKey(c.key, l.key), { ...src(4), locale })!.name),
      );
      expect(new Set(names).size).toBe(names.length);
    }
    expect(botCard("team:sheriff@liar", src(4))!.name).toBe("Sheriff mentiroso");
  });

  it("lists every bot by Elo in groups, the chosen one included", () => {
    const chosen = "team:cauteloso@mute";
    const all = botGroups(src(4), chosen).flatMap((g) => g.bots.map((b) => b.value));
    expect(all).toContain(chosen);
    expect(all).toContain("preset:prolijo");
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("the places", () => {
  const seats = firstSeats({ name: "Franco", character: "sombra" });
  const faces = (s: typeof seats) => new Set(s.map((x) => x.character)).size;

  it("start with this player and bots of different characters", () => {
    expect(seats.map((s) => s.kind)).toEqual(["human", ...Array(5).fill("bot")]);
    expect(seats[0].character).toBe("sombra");
    expect(faces(seats)).toBe(6);
  });

  it("the dice change bots and characters, not people", () => {
    const shared = seats.map((s, i) => (i === 3 ? { ...s, kind: "human" as const } : s));
    for (let n = 0; n < 20; n++) {
      const rolled = rollBots(shared, 6, dicePool("team"), true);
      expect(rolled[0]).toEqual(shared[0]);
      expect(rolled[3]).toEqual(shared[3]);
      expect(faces(rolled)).toBe(6);
      expect(rolled[1].bot).toMatch(/^team:/);
      expect(rolled[1].bot).toBe(rolled[5].bot); // partners share it
    }
    expect(rollBots(seats, 2, dicePool("rated"), false)[1].bot).toMatch(/^rated:/);
    expect(rollBots(seats, 2, dicePool("rated"), false)[2].bot).toBeNull();
  });

  it("swap characters instead of repeating them", () => {
    const taken = withCharacter(seats, 1, "sombra");
    expect(taken[1].character).toBe("sombra");
    expect(taken[0].character).toBe(seats[1].character);
    const free = CHARACTERS.find((c) => !seats.some((s) => s.character === c))!;
    expect(faces(withCharacter(seats, 1, free))).toBe(6);
  });
});
