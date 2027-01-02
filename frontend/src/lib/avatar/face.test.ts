// @vitest-environment node
import { expect, it } from "vitest";
import { patch } from "../../../scripts/face-patch.ts";
import { avatarSrc } from "./avatar";
import { behind } from "./face";

it("puts the neutral face behind a seña, only in the app", () => {
  const sena = avatarSrc("roca", "sena_02");
  expect(behind("roca", sena, true)).toContain("/avatars/roca/base.webp");
  expect(behind("roca", avatarSrc("roca"), true)).toBeUndefined();
  expect(behind("roca", sena, false)).toBeUndefined();
});

it("keeps of a seña what changes, whole, and covers what was there", async () => {
  const SIDE = 384;
  const face = (row: number) => {
    const all = Buffer.alloc(SIDE * SIDE * 4, 255);
    for (let x = 150; x < 200; x++) all.fill(0, (row * SIDE + x) * 4, (row * SIDE + x) * 4 + 3);
    return all;
  };
  const out = await patch(face(200), face(240));
  const at = (x: number, y: number) => [
    ...out.subarray((y * SIDE + x) * 4, (y * SIDE + x) * 4 + 4),
  ];
  expect(at(175, 240)).toEqual([0, 0, 0, 255]); // the new mouth
  expect(at(175, 200)).toEqual([255, 255, 255, 255]); // over the old one
  expect(at(150, 200)).toEqual([255, 255, 255, 255]); // to its very end
  expect(at(20, 20)).toEqual([0, 0, 0, 0]);
});
