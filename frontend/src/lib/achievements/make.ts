/** How a small game writes its achievements: three levels to each one that counts, and the hazañas.
 * Plain Node reads it (scripts/play-achievements.ts). */
import type { Achievement, Deed, Level, Material, Text } from "./levels";

const THREE: Material[] = ["madera", "piedra", "bronce"];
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
      make("trayectoria", id, name, text, levels(goals)),
    hazana: (id: G, name: Text, text: Text) =>
      make("hazanas", id, name, text, [{ material: null, goal: 1 }]),
  };
}

/** Only the deeds that did something. */
export const done = (...deeds: (Deed | false)[]): Deed[] =>
  deeds.filter(
    (deed): deed is Deed =>
      !!deed && !("add" in deed && !deed.add) && !("reach" in deed && !deed.reach),
  );
