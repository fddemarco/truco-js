/** Every game's times (`lib/<game>/times.ts`), for /dev and the panel at the table. */
import { byGame } from "$lib/byGame";
import type { GameTimes } from "$lib/times.svelte";

export const GAME_TIMES = byGame(
  import.meta.glob<GameTimes>("./*/times.ts", { eager: true, import: "default" }),
);
