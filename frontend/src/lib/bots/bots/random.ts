/** Uniform random legal moves: the floor of the pool. */
import { register, type Bot } from "./bot.ts";

export const randomBot: Bot = {
  name: "random",
  act: (obs, rng) => obs.legal[rng.int(obs.nLegal)],
};

register("random", () => ({ ...randomBot }));
