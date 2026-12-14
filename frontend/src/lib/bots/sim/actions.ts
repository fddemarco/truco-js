/**
 * Actions as small ints: 0-39 play that card (`cards.ts` ids), then the cantos and answers.
 * The same codes as `experiments/golden_games.py`.
 */

export const ENVIDO = 40;
export const REAL_ENVIDO = 41;
export const FALTA_ENVIDO = 42;
export const TRUCO = 43;
export const RETRUCO = 44;
export const VALE_CUATRO = 45;
export const QUIERO = 46;
export const NO_QUIERO = 47;
export const MAZO = 48;
export const ACTIONS = 49;
/** Most legal moves a seat can have at once (3 cards + 3 envidos + truco + mazo...). */
export const MAX_LEGAL = 12;

export function isPlay(action: number): boolean {
  return action < ENVIDO;
}

export function isEnvido(action: number): boolean {
  return action >= ENVIDO && action <= FALTA_ENVIDO;
}

export function isTruco(action: number): boolean {
  return action >= TRUCO && action <= VALE_CUATRO;
}

const NAMES: Record<number, string> = {
  [ENVIDO]: "envido",
  [REAL_ENVIDO]: "real_envido",
  [FALTA_ENVIDO]: "falta_envido",
  [TRUCO]: "truco",
  [RETRUCO]: "retruco",
  [VALE_CUATRO]: "vale_cuatro",
  [QUIERO]: "quiero",
  [NO_QUIERO]: "no_quiero",
  [MAZO]: "me_voy_al_mazo",
};

export function actionName(action: number, card: (id: number) => string): string {
  return isPlay(action) ? card(action) : NAMES[action];
}
