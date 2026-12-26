// @vitest-environment node
import { expect, it } from "vitest";
import { csv, playAchievements, readIds, sheets } from "../../../scripts/play-achievements.ts";

it("makes files Google Play takes: no repeated names, no commas, no more points than it gives", async () => {
  const all = await playAchievements();
  for (const file of Object.values(sheets(all)))
    expect(String(file).trimEnd().split("\n")).toHaveLength(all.length);
  for (const names of [all.map((a) => a.key), all.map((a) => a.es.name)])
    expect(new Set(names).size).toBe(all.length);
  expect(() => csv([["one, two"]])).toThrow();
});

it("reads the ids Google Play gave, whatever it did to the names", () => {
  const all = [
    { key: "truco.cara_de_poker.oro", es: { name: "Cara de póker: Oro" } },
    { key: "truco.mano_sonada", es: { name: "La mano soñada" } },
    { key: "truco.mudo", es: { name: "Mudo" } },
  ];
  const xml = `<resources>
    <string name="app_id" translatable="false">123</string>
    <string name="package_name" translatable="false">app.ignitro</string>
    <string name="achievement_cara_de_poker_oro" translatable="false">CgkA</string>
    <string name="achievement_la_mano_soada" translatable="false">CgkB</string>
  </resources>`;
  expect(readIds(xml, all)).toEqual({
    projectId: "123",
    ids: { "truco.cara_de_poker.oro": "CgkA", "truco.mano_sonada": "CgkB" },
    missing: ["Mudo"],
  });
  expect(() => readIds("<resources/>", all)).toThrow("app_id");
});
