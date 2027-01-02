// @vitest-environment node
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  avatarPortrait,
  avatarSrc,
  avatarVariants,
  CHARACTERS,
  characterFor,
  clothesOf,
  skinsOf,
  countryOf,
  isCharacter,
  readCharacter,
  variantFor,
  wearerOf,
} from "./avatar";
import { CHARACTER_NAMES } from "./names";
import { SKIN_CHARACTERS } from "./skins";
import { STORY_CHARACTERS } from "./storyCast";

describe("avatarSrc", () => {
  it("shows the base image without a signal", () => {
    expect(avatarSrc("shark")).toBe("/avatars/shark/base.webp");
  });

  it("uses one image per signal", () => {
    expect(avatarSrc("rock", "signal_02")).toBe("/avatars/rock/signal_02.webp");
    expect(avatarSrc("rock", "signal_02", "right_eye")).toBe("/avatars/rock/signal_02.webp");
  });

  it("rejects a spot the gesture is not made on", () => {
    expect(() => variantFor("signal_01", "nose")).toThrow(/signal_01/);
  });
});

describe("avatarPortrait", () => {
  it("is not one of the table variants", () => {
    expect(avatarPortrait("rock")).toBe("/avatars/rock/portrait.webp");
    expect(avatarVariants("rock")).not.toContain(avatarPortrait("rock"));
  });
});

describe("avatarVariants", () => {
  it("lists the base and the eight signals", () => {
    const srcs = avatarVariants("maniac");
    expect(srcs).toHaveLength(9);
    expect(new Set(srcs).size).toBe(9);
    expect(srcs).toContain(avatarSrc("maniac", "signal_12"));
  });
});

describe("clothes", () => {
  it("go with who wears them", () => {
    expect(wearerOf("rookie_neighborhood")).toBe("rookie");
    expect(wearerOf("rock")).toBe("rock");
    expect(clothesOf("shark")).toEqual(["shark_world"]);
    expect(clothesOf("novice")).toHaveLength(4);
    expect(clothesOf("sparkle")).toEqual([]);
  });
  it("don't change where someone is from", () => {
    expect(countryOf("volt_world")).toBe("jp");
    expect(countryOf("sparkle")).toBe("ar");
  });
  it("are characters too, and nothing else is", () => {
    expect(isCharacter("rookie_neighborhood")).toBe(true);
    expect(isCharacter("toString")).toBe(false);
  });
  it("that are gone are read as the ones in their place", () => {
    expect(isCharacter("novice_inicio")).toBe(false);
    expect(readCharacter("novice_inicio")).toBe("novice");
    expect(readCharacter("rookie_neighborhood")).toBe("rookie_neighborhood");
    expect(readCharacter("toString")).toBeNull();
  });
});

describe("the shop's skins", () => {
  it("are three for each avatar everybody has, who keeps their name", () => {
    for (const c of CHARACTERS) {
      expect(skinsOf(c), c).toHaveLength(3);
      for (const skin of skinsOf(c)) {
        expect([CHARACTER_NAMES[skin], countryOf(skin)]).toEqual([
          CHARACTER_NAMES[c],
          countryOf(c),
        ]);
        expect(clothesOf(c)).not.toContain(skin);
      }
    }
    expect(SKIN_CHARACTERS).toHaveLength(3 * CHARACTERS.length);
  });
});

describe("characterFor", () => {
  it("gives each of six seats its own character and wraps around", () => {
    const six = [0, 1, 2, 3, 4, 5].map(characterFor);
    expect(new Set(six).size).toBe(6);
    expect(characterFor(CHARACTERS.length)).toBe(characterFor(0));
  });
});

describe("static art", () => {
  // Tests run from frontend/.
  const file = (url: string) => join(process.cwd(), "static", url);

  it.each([...CHARACTERS, ...STORY_CHARACTERS, ...SKIN_CHARACTERS])(
    "has every image of %s",
    (c) => {
      for (const src of [...avatarVariants(c), avatarPortrait(c)]) {
        expect(existsSync(file(src)), src).toBe(true);
      }
    },
  );
});
