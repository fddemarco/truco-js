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
  CHARACTER_NAMES,
  skinsOf,
  countryOf,
  isCharacter,
  readCharacter,
  variantFor,
  wearerOf,
} from "./avatar";
import { SKIN_CHARACTERS } from "./skins";
import { STORY_CHARACTERS } from "./storyCast";

describe("avatarSrc", () => {
  it("shows the base image without a seña", () => {
    expect(avatarSrc("tiburon")).toBe("/avatars/tiburon/base.webp");
  });

  it("uses one image per seña", () => {
    expect(avatarSrc("roca", "sena_02")).toBe("/avatars/roca/sena_02.webp");
    expect(avatarSrc("roca", "sena_02", "ojo_derecho")).toBe("/avatars/roca/sena_02.webp");
  });

  it("rejects a spot the gesture is not made on", () => {
    expect(() => variantFor("sena_01", "nariz")).toThrow(/sena_01/);
  });
});

describe("avatarPortrait", () => {
  it("is not one of the table variants", () => {
    expect(avatarPortrait("roca")).toBe("/avatars/roca/portrait.webp");
    expect(avatarVariants("roca")).not.toContain(avatarPortrait("roca"));
  });
});

describe("avatarVariants", () => {
  it("lists the base and the eight señas", () => {
    const srcs = avatarVariants("maniaca");
    expect(srcs).toHaveLength(9);
    expect(new Set(srcs).size).toBe(9);
    expect(srcs).toContain(avatarSrc("maniaca", "sena_12"));
  });
});

describe("clothes", () => {
  it("go with who wears them", () => {
    expect(wearerOf("novato_barrial")).toBe("novato");
    expect(wearerOf("roca")).toBe("roca");
    expect(clothesOf("tiburon")).toEqual(["tiburon_mundial"]);
    expect(clothesOf("novata")).toHaveLength(4);
    expect(clothesOf("chispita")).toEqual([]);
  });
  it("don't change where someone is from", () => {
    expect(countryOf("voltio_mundial")).toBe("jp");
    expect(countryOf("chispita")).toBe("ar");
  });
  it("are characters too, and nothing else is", () => {
    expect(isCharacter("novato_barrial")).toBe(true);
    expect(isCharacter("toString")).toBe(false);
  });
  it("that are gone are read as the ones in their place", () => {
    expect(isCharacter("novata_inicio")).toBe(false);
    expect(readCharacter("novata_inicio")).toBe("novata");
    expect(readCharacter("novato_barrial")).toBe("novato_barrial");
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
