/** The sim's seeded randomness is the lab's (`@juegos/lab/rng`), so seeds mean the same in
 * every game the lab runs. Kept here so the truco sim and bots import it from one place. */
export { Rng, mix } from "@juegos/lab/rng";
