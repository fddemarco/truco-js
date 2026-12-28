// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { Pack } from "./packs";

// WhatsApp refuses a whole pack for one sticker out of its limits, and only says so on the phone.
const DIR = "static/stickers";
const packs: Pack[] = JSON.parse(readFileSync(join(DIR, "packs.json"), "utf8"));
const KB = 1024;

describe.each(packs)("the pack $id", (pack) => {
  it("has the files it says, and no others", () => {
    const files = readdirSync(join(DIR, pack.id)).sort();
    expect(files).toEqual([...pack.stickers.map((s) => s.file), "tray.png"].sort());
    expect(files).toEqual(expect.arrayContaining(pack.shown));
    expect(pack.stickers.length).toBeGreaterThanOrEqual(3);
    expect(pack.stickers.length).toBeLessThanOrEqual(30);
  });

  it("is within WhatsApp's limits", async () => {
    for (const { file, emojis, text } of pack.stickers) {
      const path = join(DIR, pack.id, file);
      const {
        width,
        pageHeight,
        height,
        format,
        pages = 1,
        delay,
      } = await sharp(path, {
        animated: true,
      }).metadata();
      expect([format, width, pageHeight ?? height], file).toEqual(["webp", 512, 512]);
      expect(statSync(path).size, file).toBeLessThanOrEqual((pack.animated ? 500 : 100) * KB);
      expect(pages > 1, file).toBe(pack.animated);
      if (delay) expect(Math.min(...delay), file).toBeGreaterThanOrEqual(8);
      expect(emojis.length, file).toBeGreaterThanOrEqual(1);
      expect(emojis.length, file).toBeLessThanOrEqual(3);
      expect(text.length, file).toBeLessThanOrEqual(pack.animated ? 255 : 125);
    }
    const tray = join(DIR, pack.id, "tray.png");
    const { width, height } = await sharp(tray).metadata();
    expect([width, height]).toEqual([96, 96]);
    expect(statSync(tray).size).toBeLessThanOrEqual(50 * KB);
  });
});
