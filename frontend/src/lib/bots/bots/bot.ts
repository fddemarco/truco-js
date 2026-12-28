/** The bot interface and the registry the lab and the app build bots from. */

import type { Rng } from "../sim/rng.ts";
import { offered, type Observation } from "./obs.ts";

export type Params = Record<string, number | string | null>;

/** A bot picks one of `obs.legal`. It may keep state within a partido (`reset` starts one). */
export interface Bot {
  readonly name: string;
  act(obs: Observation, rng: Rng): number;
  reset?(): void;
}

/** A bot by family and params: what the lab stores and the app ships (JSON). */
export type BotSpec = { family: string; name?: string; params?: Params };

export type Family = (params: Params) => Bot;

const FAMILIES = new Map<string, Family>();

export function register(family: string, make: Family): void {
  FAMILIES.set(family, make);
}

export function build(spec: BotSpec): Bot {
  const make = FAMILIES.get(spec.family);
  if (!make) throw new Error(`unknown bot family: ${spec.family}`);
  const bot = make(spec.params ?? {});
  // Rules that always answer the same don't look at what they are offered.
  const act = bot.act.bind(bot);
  bot.act = (obs, rng) => offered(obs, act(obs, rng));
  if (!spec.name) return bot;
  return {
    name: spec.name,
    act: (obs, rng) => bot.act(obs, rng),
    reset: bot.reset && (() => bot.reset!()),
  };
}

export function families(): string[] {
  return [...FAMILIES.keys()];
}
