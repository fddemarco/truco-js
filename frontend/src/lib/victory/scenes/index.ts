/** Every avatar's victory scene: each is a file here, with its times and its words beside it. */
import { wearerOf, type Character } from "$lib/avatar/avatar";
import type { Scene } from "../types";

const found = import.meta.glob<Scene>("./*.ts", { eager: true, import: "default" });
export const SCENES: Scene[] = Object.values(found).filter((s) => s?.character);

/** An outfit (`rookie_neighborhood`) has the scene of who wears it. */
export const sceneOf = (character: Character): Scene | undefined =>
  SCENES.find((s) => s.character === wearerOf(character));
