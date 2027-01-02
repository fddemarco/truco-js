/**
 * How long each thing is shown at truco's table ($lib/times), used by $lib/animation. A call's
 * follows the player's own setting for the calls, and the others the animations' speed.
 */
import type { GameTimes } from "$lib/times.svelte";

export default {
  truco: {
    what: "Truco, retruco and vale cuatro",
    ms: 550,
    kinds: ["truco", "retruco", "vale_cuatro"],
  },
  envido: {
    what: "Envido, real envido and falta envido",
    ms: 550,
    kinds: ["envido", "real_envido", "falta_envido"],
  },
  flor: {
    what: "Flor and contraflor",
    ms: 550,
    kinds: ["flor", "contraflor", "contraflor_al_resto"],
  },
  answer: { what: "Quiero and no quiero", ms: 550, kinds: ["quiero", "no_quiero"] },
  tally: { what: "A tally said, and son buenas", ms: 550, kinds: ["declare", "son_buenas"] },
  claim: {
    what: "A claim and its answer",
    ms: 550,
    kinds: ["claim", "challenge", "apologize", "accept_apology"],
  },
  card: { what: "A card played", ms: 700, kinds: ["play"], paced: true },
  deck: {
    what: "Someone folds",
    ms: 700,
    kinds: ["fold", "team_fold", "cover", "show"],
    paced: true,
  },
  thinks: { what: "A bot thinks, at least", ms: 450, kinds: [], paced: true },
  hesitates: { what: "How much longer a bot may take", ms: 900, kinds: [], paced: true },
  round: { what: "Who won the round", ms: 1600, paced: true },
  envidoResolved: {
    what: "Who won the envido or the flor",
    ms: 1600,
    kinds: ["envido_resolved", "flor_resolved"],
    paced: true,
  },
  numbers: { what: "Between one tally and the next", ms: 300, kinds: [], paced: true },
  handEnd: { what: "The end of the hand", ms: 1600, kinds: ["hand_end"], paced: true },
  deal: { what: "The deal", ms: 2400, paced: true },
  result: { what: "The end of the match", ms: 1600, paced: true },
} satisfies GameTimes;
