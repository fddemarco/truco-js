/** In place of $lib/room/room.svelte where there are no online games (scripts/left-out.ts). */
import type * as Real from "$lib/room/room.svelte";

export const createRoom: typeof Real.createRoom = async () => ({ error: "" });
export const enterGame: typeof Real.enterGame = async () => {};
