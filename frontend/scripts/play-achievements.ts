#!/usr/bin/env node
/**
 * The achievements for Google Play Games (docs/android.md), from each game's own `achievements.ts`:
 *
 *   pnpm play-achievements zip              writes play-achievements.zip, for Play Console's
 *                                           "Import achievements": one per level, with its medal
 *   pnpm play-achievements ids <file.xml>   reads what Play Console gives under "Get resources"
 *                                           into src/lib/achievements/play.json
 *
 * The file's format: https://developer.android.com/games/pgs/integrate-achievements
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { zipSync } from "fflate";
import sharp from "sharp";
import { levelKey, MATERIALS, type GameAchievements } from "../src/lib/achievements/levels.ts";
import { medal } from "../src/lib/achievements/medal.ts";
import released from "../src/lib/published.json" with { type: "json" };

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const lib = join(root, "src", "lib");
const IDS = join(lib, "achievements", "play.json");
const ZIP = join(root, "play-achievements.zip");

/** Google Play gives a game 2000 points to share out: 5 to 200 each, in fives. */
const POINTS = { madera: 5, piedra: 5, bronce: 10, plata: 10, oro: 15, diamante: 25 };
const HAZANA_POINTS = 40;
/** Of a game with few achievements (`small`): a level, and a hazaña. */
const SMALL = { level: 5, hazana: 10 };
const MAX_POINTS = 2000;

interface PlayAchievement {
  key: string;
  es: Word;
  en: Word;
  points: number;
  svg: string;
}
interface Word {
  name: string;
  text: string;
}

const games: Record<string, string> = released.games;

/** Every level of the games the app has, as Google Play has it: it knows no levels, so each is one. */
export async function playAchievements(
  isIn = (game: string) => games[game] === "ready",
): Promise<PlayAchievement[]> {
  const all: PlayAchievement[] = [];
  for (const game of readdirSync(lib)) {
    const file = join(lib, game, "achievements.ts");
    if (!existsSync(file) || !isIn(game)) continue;
    const { list, small }: GameAchievements = (await import(pathToFileURL(file).href)).default;
    // Google Play shows them all, so those that the app can't give yet stay out.
    for (const each of list.filter(({ needs }) => !needs || released.features[needs].app))
      for (const level of each.levels) {
        const { material, goal, label } = level;
        const word = (lang: "es" | "en"): Word => ({
          name: each.name[lang] + (material ? `: ${MATERIALS[material][lang]}` : ""),
          text: each.text[lang] + (material ? `: ${label ? label[lang] : goal}` : ""),
        });
        all.push({
          key: levelKey(game, each, level),
          es: word("es"),
          en: word("en"),
          points: small
            ? SMALL[material ? "level" : "hazana"]
            : material
              ? POINTS[material]
              : HAZANA_POINTS,
          svg: medal(material, each.glyph, 512),
        });
      }
  }
  return all;
}

/** Rows of a file of theirs, which has no header and no way to write a comma. */
export function csv(rows: (string | number)[][]): Buffer {
  for (const cell of rows.flat())
    if (/[,"\n]/.test(String(cell))) throw new Error(`Google Play's file can't have this: ${cell}`);
  return Buffer.from(rows.map((row) => row.join(",") + "\n").join(""));
}

export function sheets(all: PlayAchievement[]): Record<string, Buffer> {
  const points = all.reduce((sum, each) => sum + each.points, 0);
  if (points > MAX_POINTS) throw new Error(`${points} points, and Google Play takes ${MAX_POINTS}`);
  const icon = ({ key }: PlayAchievement) => `${key}.png`;
  return {
    "AchievementsMetadata.csv": csv(
      all.map(({ es, points }, i) => [es.name, es.text, "False", "", "Revealed", points, i + 1]),
    ),
    "AchievementsLocalizations.csv": csv(
      all.map(({ es, en }) => [es.name, en.name, en.text, "en-US"]),
    ),
    "AchievementsIconsMappings.csv": csv(all.map((each) => [each.es.name, icon(each)])),
  };
}

/** A name without what its resource name may have lost: marks, capitals and signs. */
const plain = (name: string) =>
  name
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
/** The same, for when letters with a mark are gone altogether. */
const bare = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** What `play.json` has, from the names Play Console makes out of the achievements'. */
export function readIds(xml: string, all: { key: string; es: { name: string } }[]) {
  const found = new Map(
    [...xml.matchAll(/<string\s+name="([^"]+)"[^>]*>\s*([^<\s]+)\s*<\/string>/g)].map(
      ([, name, value]) => [name, value] as const,
    ),
  );
  const projectId = found.get("app_id");
  if (!projectId || !/^\d+$/.test(projectId)) throw new Error("the file has no app_id");
  const byName = new Map(
    [...found]
      .filter(([name]) => name.startsWith("achievement_"))
      .map(([name, id]) => [bare(name.slice("achievement_".length)), id] as const),
  );
  const ids: Record<string, string> = {};
  const missing: string[] = [];
  for (const { key, es } of all) {
    const id = byName.get(plain(es.name)) ?? byName.get(bare(es.name));
    if (id) ids[key] = id;
    else missing.push(es.name);
  }
  return { projectId, ids, missing };
}

async function main([command, file]: string[]) {
  const all = await playAchievements();
  if (command === "zip") {
    const files = sheets(all);
    for (const { key, svg } of all)
      files[`${key}.png`] = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
    writeFileSync(ZIP, zipSync(files));
    console.log(`play-achievements: ${all.length} achievements in ${ZIP}`);
  } else if (command === "ids" && file) {
    const { missing, ...play } = readIds(readFileSync(file, "utf8"), all);
    writeFileSync(IDS, JSON.stringify(play, null, 2) + "\n");
    console.log(`play-achievements: ${Object.keys(play.ids).length} of ${all.length} ids`);
    if (missing.length) {
      console.error(`play-achievements: not in the file: ${missing.join(" · ")}`);
      process.exitCode = 1;
    }
  } else {
    console.error("play-achievements: zip | ids <file.xml>");
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
