/** Every avatar's victory scene: each is a file here, with its times and its words beside it. */
import type { Character } from "$lib/avatar/avatar";
import type { Scene } from "../types";

const found = import.meta.glob<Scene>("./*.ts", { eager: true, import: "default" });
export const SCENES: Scene[] = Object.values(found).filter((s) => s?.character);

export const sceneOf = (character: Character): Scene | undefined =>
  SCENES.find((s) => s.character === character);
