/** Every bot family, registered on import. */
import "./random.ts";
import "./threshold.ts";
import "./smart.ts";
import "./oddsbot.ts";
import "./pimc.ts";
import "./rl.ts";
import "./styles.ts";
import "./locks.ts";
import "./sparring.ts";
import "./trap.ts";
import "./caracter.ts";
import "./deep.ts";
import "./beginner.ts";
import "./bandit.ts";
import "./lesson.ts";

export { build, families, type Bot, type BotSpec, type Params } from "./bot.ts";
export { Observation, observe } from "./obs.ts";
export { CARACTERES } from "./caracter.ts";
export { PRESETS, STYLES } from "./threshold.ts";
