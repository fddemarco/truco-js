/** How a small game writes its achievements: three levels to each one that counts, and the feats.
 * Plain Node reads it (scripts/play-achievements.ts). */
import type { Achievement, Deed, Level, Material, Text } from "./levels";

const THREE: Material[] = ["wood", "stone", "bronze"];
const levels = (goals: readonly number[]): Level[] =>
  goals.map((goal, i) => ({ material: THREE[i], goal }));

/** The two makers of a game, from its drawings: `text` is a phrase that a number can follow. */
export function makers<G extends string>(glyphs: Record<G, string>) {
  const make = (
    group: Achievement["group"],
    id: G,
    name: Text,
    text: Text,
    its: Level[],
  ): Achievement => ({ id, group, name, text, glyph: glyphs[id], levels: its });
  return {
    counted: (id: G, name: Text, text: Text, goals: [number, number, number]) =>
      make("career", id, name, text, levels(goals)),
    feat: (id: G, name: Text, text: Text) =>
      make("feats", id, name, text, [{ material: null, goal: 1 }]),
  };
}

/** Only the deeds that did something. */
export const done = (...deeds: (Deed | false)[]): Deed[] =>
  deeds.filter(
    (deed): deed is Deed =>
      !!deed && !("add" in deed && !deed.add) && !("reach" in deed && !deed.reach),
  );
