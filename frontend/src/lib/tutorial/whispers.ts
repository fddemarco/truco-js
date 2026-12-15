/**
 * Assisted mode's voice: the champion's move told as an aside, not an order ("Pss... ancho de
 * espadas y un tres, redoblaría la apuesta"). Each kind of move has its own pool of lines, with
 * the hand's cards and tanto filled in; `Whisperer` picks among the lines of a pool it hasn't
 * used lately, so the companion never sounds like a script.
 *
 * Pure: it needs only the move (a sim code) and the seat's state in sim codes.
 */
import type { BotState } from "$lib/api/client";
import * as A from "$lib/bots/sim/actions";
import { NUMBER, RANK, SUIT, SUITS, tanto } from "$lib/bots/sim/cards";
import { cardName } from "$lib/cards";
import type { Suit } from "$lib/cards";

export type Line = { es: string; en: string };
type Slots = { card: Line; cards: Line; tanto: number };
type Template = (s: Slots) => Line;

/** The move's situation: which pool its line comes from. */
export type Situation =
  | "play_best"
  | "play_low"
  | "play_mid"
  | "envido_strong"
  | "envido_fair"
  | "envido_bluff"
  | "envido_quiero"
  | "envido_no_quiero"
  | "truco_strong"
  | "truco_bluff"
  | "raise"
  | "truco_quiero"
  | "truco_no_quiero"
  | "mazo";

const L = (es: string, en: string): Line => ({ es, en });

const POOLS: Record<Situation, Template[]> = {
  play_best: [
    ({ card }) => L(`Ahora sí... ${card.es}, que se note.`, `Now... ${card.en}, let them feel it.`),
    ({ card }) => L(`Pss... ${card.es}. Para qué esperar.`, `Psst... ${card.en}. Why wait.`),
    ({ card }) => L(`Esta ronda la quiero. ${card.es}.`, `I want this ronda. ${card.en}.`),
    ({ card }) => L(`Mmm... ${card.es} y a otra cosa.`, `Hmm... ${card.en} and move on.`),
    ({ card }) =>
      L(`Yo no me guardaría ${card.es} esta vez.`, `I wouldn't hold back ${card.en} this time.`),
  ],
  play_low: [
    ({ card }) => L(`${cap(card.es)}, sin mostrar nada.`, `${cap(card.en)}, giving nothing away.`),
    ({ card }) =>
      L(`Pss... ${card.es}. Que gaste lo suyo.`, `Psst... ${card.en}. Let them spend theirs.`),
    ({ card }) =>
      L(
        `Mmm... esta se la regalaría. ${cap(card.es)}.`,
        `Hmm... I'd give this one away. ${cap(card.en)}.`,
      ),
    ({ card }) =>
      L(
        `Lo bueno se guarda. ${cap(card.es)}, por ahora.`,
        `Save the good stuff. ${cap(card.en)}, for now.`,
      ),
  ],
  play_mid: [
    ({ card }) =>
      L(`${cap(card.es)}... a ver qué tiene.`, `${cap(card.en)}... let's see what they've got.`),
    ({ card }) => L(`Mmm... ${card.es}, tanteando.`, `Hmm... ${card.en}, testing the water.`),
    ({ card }) =>
      L(`Pss... ${card.es} alcanza, me parece.`, `Psst... ${card.en} should do, I think.`),
    ({ card }) =>
      L(`Ni lo mejor ni lo peor: ${card.es}.`, `Not the best, not the worst: ${card.en}.`),
  ],
  envido_strong: [
    ({ tanto }) =>
      L(`Mmm... ${tanto} de envido es bastante.`, `Hmm... ${tanto} of envido is plenty.`),
    ({ tanto }) => L(`Pss... ${tanto}. Esto se canta.`, `Psst... ${tanto}. That gets sung.`),
    ({ tanto }) => L(`Con ${tanto} no me quedo callado.`, `With ${tanto} I wouldn't stay quiet.`),
    ({ tanto }) =>
      L(`${tanto} de mano... huele a puntos.`, `${tanto} in hand... smells like points.`),
  ],
  envido_fair: [
    ({ tanto }) =>
      L(
        `${tanto}... no es una fortuna, pero da para cantar.`,
        `${tanto}... not a fortune, but enough to sing.`,
      ),
    ({ tanto }) => L(`Mmm, ${tanto} de tanto. Probemos.`, `Hmm, ${tanto} of tanto. Let's try it.`),
    ({ tanto }) => L(`Pss... con ${tanto} yo me animaría.`, `Psst... with ${tanto} I'd go for it.`),
  ],
  envido_bluff: [
    ({ tanto }) =>
      L(
        `${tanto} nomás... pero un envido no se le niega a nadie.`,
        `Only ${tanto}... but nobody turns down an envido.`,
      ),
    () => L(`Pss... cantá como si tuvieras.`, `Psst... sing like you've got it.`),
    ({ tanto }) =>
      L(
        `Mmm... ${tanto} de tanto, pero el que canta asusta.`,
        `Hmm... ${tanto} of tanto, but whoever sings first scares.`,
      ),
  ],
  envido_quiero: [
    ({ tanto }) => L(`${tanto}... sí, esto lo quiero ver.`, `${tanto}... yes, I want to see this.`),
    ({ tanto }) => L(`Pss... con ${tanto}, quiero.`, `Psst... with ${tanto}, quiero.`),
    ({ tanto }) =>
      L(`Mmm... ${tanto}. Que muestre lo suyo.`, `Hmm... ${tanto}. Let them show theirs.`),
  ],
  envido_no_quiero: [
    ({ tanto }) => L(`${tanto}... mejor dejarlo pasar.`, `${tanto}... better let it go.`),
    ({ tanto }) =>
      L(`Mmm, con ${tanto} no da. No quiero.`, `Hmm, ${tanto} won't cut it. No quiero.`),
    () => L(`Pss... ese envido es de ellos.`, `Psst... that envido is theirs.`),
  ],
  truco_strong: [
    ({ cards }) =>
      L(`Pss... ${cards.es}. Truco, tranquilo.`, `Psst... ${cards.en}. Truco, no worries.`),
    ({ cards }) =>
      L(
        `Mmm... con ${cards.es} esto se juega por más.`,
        `Hmm... with ${cards.en} this is worth more.`,
      ),
    ({ cards }) =>
      L(`${cap(cards.es)}... ¿y si cantamos truco?`, `${cap(cards.en)}... how about a truco?`),
    () => L(`Che, esta mano pide truco.`, `Hey, this hand is asking for truco.`),
  ],
  truco_bluff: [
    () => L(`Nada en la mano... ¿y si cantamos truco igual?`, `Nothing in hand... truco anyway?`),
    () => L(`Pss... cara de póker. Truco.`, `Psst... poker face. Truco.`),
    () =>
      L(
        `Mmm... a veces se gana con lo que no se tiene.`,
        `Hmm... sometimes you win with what you don't have.`,
      ),
  ],
  raise: [
    ({ cards }) =>
      L(`Pss... ${cards.es}, redoblaría la apuesta.`, `Psst... ${cards.en}, I'd double the bet.`),
    ({ cards }) => L(`Mmm... con ${cards.es} yo subo.`, `Hmm... with ${cards.en} I'd raise.`),
    () => L(`¿Quieren truco? Que paguen más.`, `They want truco? Make them pay more.`),
    () => L(`Pss... esto da para más.`, `Psst... this is worth more.`),
  ],
  truco_quiero: [
    ({ cards }) => L(`${cap(cards.es)}... sí, lo quiero.`, `${cap(cards.en)}... yes, quiero.`),
    () => L(`Mmm... vamos a ver quién tiene.`, `Hmm... let's see who's got it.`),
    () => L(`Pss... no me asusta. Quiero.`, `Psst... doesn't scare me. Quiero.`),
  ],
  truco_no_quiero: [
    () => L(`Mmm, con esto no da. Que se lo lleve.`, `Hmm, this won't do. Let them take it.`),
    () => L(`Pss... perder poco también es ganar.`, `Psst... losing little is winning too.`),
    () => L(`Esta no es nuestra mano. No quiero.`, `Not our hand. No quiero.`),
  ],
  mazo: [
    () =>
      L(`Pss... a veces el mazo es lo más vivo.`, `Psst... sometimes the mazo is the smart move.`),
    () =>
      L(`Mmm... mejor guardar fuerzas para la próxima.`, `Hmm... better save it for the next one.`),
    () => L(`Esta mano no va a ningún lado. Al mazo.`, `This hand goes nowhere. To the mazo.`),
  ],
};

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const SPECIAL: Record<number, Line> = {
  [14]: L("el ancho de espadas", "the ancho de espadas"),
  [13]: L("el ancho de bastos", "the ancho de bastos"),
  [12]: L("el siete de espadas", "the siete de espadas"),
  [11]: L("el siete de oro", "the siete de oro"),
};

/** A card by name, with its article: "el ancho de espadas", "el 4 de copas". */
export function cardLine(id: number): Line {
  const special = SPECIAL[RANK[id]];
  if (special) return special;
  const name = cardName(NUMBER[id], SUITS[SUIT[id]] as Suit);
  return L(`el ${name}`, `the ${name}`);
}

/** The cards worth bragging about (a dos or better), best first: "ancho de espadas y un tres". */
export function braggingLine(cards: number[]): Line {
  const good = cards.filter((c) => RANK[c] >= 9).sort((a, b) => RANK[b] - RANK[a]);
  const names = good.slice(0, 2).map((c) => {
    if (SPECIAL[RANK[c]]) {
      const s = SPECIAL[RANK[c]];
      return L(s.es.replace(/^el /, ""), s.en.replace(/^the /, ""));
    }
    return NUMBER[c] === 3 ? L("un tres", "a tres") : L("un dos", "a dos");
  });
  if (!names.length) return L("lo que hay", "what we've got");
  if (names.length === 1) return names[0];
  return L(`${names[0].es} y ${names[1].es}`, `${names[0].en} and ${names[1].en}`);
}

/** The seat's cards not played yet. */
function unplayed(s: BotState): number[] {
  const played = new Set(
    s.moves.filter(([seat, a]) => seat === s.seat && a < 40).map(([, a]) => a),
  );
  return s.hand.filter((c) => !played.has(c));
}

/** The canto being answered, if the move answers one: the last canto in the moves. */
function answering(s: BotState): number | null {
  for (let i = s.moves.length - 1; i >= 0; i--) {
    const a = s.moves[i][1];
    if (a === A.QUIERO || a === A.NO_QUIERO) return null;
    if (A.isEnvido(a) || A.isTruco(a)) return a;
  }
  return null;
}

/** Which pool the move's line comes from. */
export function situation(code: number, s: BotState): Situation {
  const hand = unplayed(s);
  const myTanto = s.hand.length === 3 ? tanto(s.hand[0], s.hand[1], s.hand[2]) : 0;
  const strong = hand.some((c) => RANK[c] >= 10); // a tres or better
  if (A.isPlay(code)) {
    const ranks = hand.map((c) => RANK[c]);
    if (RANK[code] === Math.max(...ranks) && hand.length > 1) return "play_best";
    if (RANK[code] === Math.min(...ranks) && hand.length > 1) return "play_low";
    return "play_mid";
  }
  if (A.isEnvido(code)) {
    if (myTanto >= 30) return "envido_strong";
    if (myTanto >= 26) return "envido_fair";
    return "envido_bluff";
  }
  const sung = answering(s);
  if (code === A.QUIERO || code === A.NO_QUIERO) {
    const envido = sung !== null && A.isEnvido(sung);
    if (code === A.QUIERO) return envido ? "envido_quiero" : "truco_quiero";
    return envido ? "envido_no_quiero" : "truco_no_quiero";
  }
  if (code === A.TRUCO) return strong ? "truco_strong" : "truco_bluff";
  if (code === A.RETRUCO || code === A.VALE_CUATRO) return "raise";
  return "mazo";
}

/** Picks the companion's lines, never one of the last few it said in a pool. */
export class Whisperer {
  private readonly recent = new Map<Situation, number[]>();
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  /** A line for the champion's move `code` in the seat's state `s`. */
  line(code: number, s: BotState): Line {
    const kind = situation(code, s);
    const pool = POOLS[kind];
    const used = this.recent.get(kind) ?? [];
    const fresh = pool.map((_, i) => i).filter((i) => !used.includes(i));
    const pick = fresh[Math.floor(this.random() * fresh.length)];
    // Remember all but one of the pool, so the next pick always has a choice.
    this.recent.set(kind, [...used, pick].slice(-(pool.length - 1)));
    const slots: Slots = {
      card: A.isPlay(code) ? cardLine(code) : L("", ""),
      cards: braggingLine(unplayed(s)),
      tanto: s.hand.length === 3 ? tanto(s.hand[0], s.hand[1], s.hand[2]) : 0,
    };
    return pool[pick](slots);
  }
}
