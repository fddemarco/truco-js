/**
 * The learning tree: levels in four tiers (basic, intermediate, advanced, champion), each building on
 * the levels in `requires`, listed so every level comes after its prerequisites. Each is a
 * scoped part of the game, made of steps. Text is inline markdown with LaTeX math in `$…$`
 * (displayed: `$$…$$`), rendered by `./markdown`.
 * Lesson text is game content in both languages (like the reglamento pages); answers are
 * checked with `./truco` (cards, rondas, tanto, points), never hard-coded where a rule
 * can compute them. Rule numbers in brackets are the reglamento's.
 */
import type { Format, RuleMode } from "$lib/api/client";
import type { Sena } from "$lib/avatar/avatar";
import type { Locale } from "$lib/i18n.svelte";
import { ADVANCED } from "./advanced";
import { CHAMPION_LEVELS } from "./champion";
import type { EnvidoCall } from "./truco";

export type Text = Record<Locale, string>;
const l = (es: string, en: string): Text => ({ es, en });

/** Who played a card or took a ronda, seen from the learner. */
export type Who = "you" | "partner" | "rival";

/** What a step can show, drawn by `TutorialStat`: a table, or a formula's chart (and its table). */
export type StatKey =
  | "tantoChart"
  | "tantoTable"
  | "cardOdds"
  | "breakEven"
  | "bluff"
  | "singMap"
  | "winRates"
  | "envidoOdds"
  | "score"
  | "equilibrium"
  | "habits"
  | "rivals";

/** The learning tree's tiers: the basics, then strategy and the full table, then theory, then
 * what the strongest bot does with it. */
export type Tier = "basic" | "intermediate" | "advanced" | "champion";
export const TIERS: Tier[] = ["basic", "intermediate", "advanced", "champion"];

export type Step =
  /** Reading: a title, a short text (inline markdown), and optionally cards, a seña or a stat. */
  | { kind: "info"; title: Text; body: Text; cards?: string; sena?: Sena; stat?: StatKey }
  /** Which card or team takes this ronda? (7.2, 7.3, 7.6) */
  | { kind: "ronda"; prompt?: Text; plays: [Who, string][]; explain: Text }
  /** Who takes the mano after these rondas? (7.6) */
  | { kind: "mano"; rondas: (Who | "parda")[]; mano: "you" | "rival"; explain: Text }
  /** What is this hand's tanto? (11.1) */
  | { kind: "tanto"; hand: string; explain?: Text }
  /** How many points does this envido chain give? (Anexo B, 11.9) */
  | {
      kind: "envido";
      chain: EnvidoCall[];
      querido: boolean;
      scores?: [number, number];
      explain: Text;
    }
  /** A situation with options; `cardOptions` offers cards from the hand instead of text. */
  | {
      kind: "choice";
      prompt: Text;
      hand?: string;
      table?: [Who, string][];
      sena?: Sena;
      options?: Text[];
      cardOptions?: string;
      answer: number;
      explain: Text;
    };

export interface Level {
  id: string;
  /** Its branch of the tree; `requires` are the levels it builds on (never locked). */
  tier: Tier;
  requires: string[];
  /** Who plays: one against one or two teams of three. */
  table: "1v1" | "3v3" | "both";
  title: Text;
  summary: Text;
  steps: Step[];
  /** A game against bots to try it out, at the end of the level. With `rival` (a key of
   * `bots/roster.ts`) it is an assisted one against that bot: the champion suggests each move. */
  practice: { format: Format; mode: RuleMode; rival?: string };
}

export const LEVELS: Level[] = [
  {
    id: "cartas",
    tier: "basic",
    requires: [],
    table: "1v1",
    title: l("Cartas y rondas", "Cards and rondas"),
    summary: l(
      "El mazo, qué carta mata a cuál, las rondas, las pardas y los puntos de una mano.",
      "The deck, which card beats which, rondas, pardas and the points of a mano.",
    ),
    practice: { format: "pica_pica", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("El objetivo", "The goal"),
        body: l(
          "El truco se juega con un **mazo español de 40 cartas** (sin 8 ni 9). Cada **mano** se reparten **3 cartas** por jugador y se juegan hasta **3 rondas**: quien gana dos rondas se lleva la mano. El **partido** es a **30 puntos**. En este nivel jugás 1 contra 1.",
          "Truco is played with a **40-card Spanish deck** (no 8s or 9s). Each **mano** every player gets **3 cards** and up to **3 rondas** are played: whoever wins two rondas takes the mano. The **partido** is played to **30 points**. In this level you play one against one.",
        ),
        cards: "1e 7o 3c",
      },
      {
        kind: "info",
        title: l("Las cuatro bravas", "The four bravas"),
        body: l(
          "No manda el número sino la **jerarquía** (Anexo A). Arriba de todo están las cuatro bravas, en este orden: **1 de espadas** (ancho de espadas), **1 de bastos**, **7 de espadas** y **7 de oros**.",
          "It is not the number that counts but the **hierarchy** (Anexo A). At the very top are the four bravas, in this order: **1 de espadas** (ancho de espadas), **1 de bastos**, **7 de espadas** and **7 de oros**.",
        ),
        cards: "1e 1b 7e 7o",
      },
      {
        kind: "info",
        title: l("El resto, de mayor a menor", "The rest, highest first"),
        body: l(
          "Después vienen todos los **3**, todos los **2**, los **anchos falsos** (1 de oros y de copas), los **12**, **11**, **10**, los **7 falsos** (copas y bastos), los **6**, **5** y **4**. Dos cartas del mismo grupo **empatan**: si son de rivales, la ronda es **parda**. Ojo: un 12 le gana a un 7 de copas.",
          "Then come all the **3s**, all the **2s**, the **anchos falsos** (1 de oros and de copas), the **12s**, **11s**, **10s**, the **7 falsos** (copas and bastos), the **6s**, **5s** and **4s**. Two cards of the same group **tie**: between rivals the ronda is **parda**. Careful: a 12 beats a 7 de copas.",
        ),
        cards: "3o 2c 1o 12b 11e 10o 7c 6e 5b 4o",
      },
      {
        kind: "ronda",
        plays: [
          ["you", "3c"],
          ["rival", "2e"],
        ],
        explain: l(
          "Los 3 están por encima de los 2, sin importar el palo.",
          "3s rank above 2s, whatever the suit.",
        ),
      },
      {
        kind: "ronda",
        plays: [
          ["you", "7c"],
          ["rival", "12o"],
        ],
        explain: l(
          "El 7 de copas es un 7 falso: está debajo de los 10, 11 y 12.",
          "The 7 de copas is a 7 falso: it ranks below the 10s, 11s and 12s.",
        ),
      },
      {
        kind: "ronda",
        plays: [
          ["you", "1o"],
          ["rival", "1c"],
        ],
        explain: l(
          "Los dos anchos falsos están en el mismo grupo: empatan y la ronda es parda.",
          "Both anchos falsos are in the same group: they tie and the ronda is parda.",
        ),
      },
      {
        kind: "ronda",
        plays: [
          ["you", "7o"],
          ["rival", "7e"],
        ],
        explain: l(
          "El 7 de espadas (siete bravo) es la tercera carta; el 7 de oros, la cuarta.",
          "The 7 de espadas (siete bravo) is the third card; the 7 de oros, the fourth.",
        ),
      },
      {
        kind: "ronda",
        plays: [
          ["you", "1b"],
          ["rival", "3e"],
        ],
        explain: l(
          "El ancho de bastos es la segunda carta más alta del mazo.",
          "The ancho de bastos is the second highest card in the deck.",
        ),
      },
      {
        kind: "info",
        title: l("Quién empieza", "Who leads"),
        body: l(
          "El jugador a la derecha del que reparte es **mano**: juega primero (7.1). En 1 contra 1 se turnan para repartir, así que se alternan para ser mano. Quien gana una ronda empieza la siguiente (7.2); después de una **parda**, vuelve a empezar el mano (7.6).",
          "The player to the right of the dealer is **mano**: they play first (7.1). One against one, players take turns to deal, so they alternate being mano. Whoever wins a ronda leads the next one (7.2); after a **parda**, the mano leads again (7.6).",
        ),
      },
      {
        kind: "info",
        title: l("Las pardas", "Pardas"),
        body: l(
          "Una parda no se cuenta como ronda ganada, pero decide desempates (7.6): si la **primera** es parda, gana quien gane la siguiente. Si alguien ganó la primera y después hay parda, gana **el de la primera**. Con una ronda cada uno y la tercera parda, también gana **el de la primera**. Tres pardas: gana el **mano**.",
          "A parda isn't a ronda won, but it breaks ties (7.6): if the **first** is parda, whoever wins the next one takes the mano. If someone won the first and then there is a parda, **the winner of the first** takes it. One ronda each and a parda third: again **the winner of the first**. Three pardas: the **mano** wins.",
        ),
      },
      {
        kind: "mano",
        rondas: ["you", "rival", "rival"],
        mano: "you",
        explain: l("Dos rondas de tres para el rival.", "Two rondas out of three for the rival."),
      },
      {
        kind: "mano",
        rondas: ["parda", "rival"],
        mano: "you",
        explain: l(
          "Parda en primera: decide la segunda, aunque seas mano.",
          "Parda first: the second decides, even if you are mano.",
        ),
      },
      {
        kind: "mano",
        rondas: ["you", "parda"],
        mano: "rival",
        explain: l(
          "Ganaste la primera y la segunda fue parda: la mano es tuya.",
          "You won the first and the second was parda: the mano is yours.",
        ),
      },
      {
        kind: "mano",
        rondas: ["rival", "you", "parda"],
        mano: "you",
        explain: l(
          "Una cada uno y parda en tercera: gana quien ganó la primera, no el mano.",
          "One each and a parda third: the winner of the first takes it, not the mano.",
        ),
      },
      {
        kind: "mano",
        rondas: ["parda", "parda", "parda"],
        mano: "rival",
        explain: l("Tres pardas: gana el mano.", "Three pardas: the mano wins."),
      },
      {
        kind: "info",
        title: l("Los puntos", "Points"),
        body: l(
          "Una mano sin cantos vale **1 punto**. El partido es a 30: de 1 a 15 se está en **malas** y de 16 a 30 en **buenas** (1.4). El tanteador no pasa de 30 (1.5). Los puntos grandes vienen de los **cantos**: el envido y el truco, en los próximos niveles.",
          "A mano without cantos is worth **1 point**. The partido is to 30: from 1 to 15 a team is in **malas**, from 16 to 30 in **buenas** (1.4). The score stops at 30 (1.5). The big points come from the **cantos**: envido and truco, in the next levels.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Nadie cantó nada y ganaste la mano. ¿Cuántos puntos sumás?",
          "Nobody sang anything and you won the mano. How many points do you get?",
        ),
        options: [l("1", "1"), l("2", "2"), l("3", "3")],
        answer: 0,
        explain: l("Mano sin truco: 1 punto (12.2).", "A mano without truco: 1 point (12.2)."),
      },
    ],
  },
  {
    id: "envido",
    tier: "basic",
    requires: ["cartas"],
    table: "1v1",
    title: l("El envido", "Envido"),
    summary: l(
      "Contar el tanto, cantar y responder, cuántos puntos vale cada cadena y la falta envido.",
      "Counting the tanto, singing and answering, what each chain is worth, and falta envido.",
    ),
    practice: { format: "pica_pica", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("Qué es el envido", "What envido is"),
        body: l(
          "Es una apuesta sobre el **tanto** de tu mano, aparte de quién gane las rondas. Se canta solo al principio: desde el reparto hasta que el **último jugador de la primera ronda** tira su carta (11.2).",
          "It is a bet on your hand's **tanto**, separate from who wins the rondas. It can only be sung early: from the deal until the **last player of the first ronda** plays their card (11.2).",
        ),
      },
      {
        kind: "info",
        title: l("Cómo se cuenta", "How to count it"),
        body: l(
          "Del 1 al 7 valen su número y las figuras (10, 11, 12) valen 0. Con **dos cartas del mismo palo**: 20 + la suma. Sin dos del mismo palo: vale la carta más alta. Con tres del mismo palo (no hay flor) se usan las dos mejores. Así el tanto va de 0 a 7 o de 20 a 33 (11.1). Esta mano tiene **33**, el máximo.",
          "1 to 7 are worth their number and the figuras (10, 11, 12) are worth 0. With **two cards of the same suit**: 20 + their sum. Without two of a suit: the highest card counts. With three of a suit (there is no flor) the best two count. So the tanto runs from 0 to 7 or from 20 to 33 (11.1). This hand has **33**, the maximum.",
        ),
        cards: "7e 6e 3b",
      },
      { kind: "tanto", hand: "12o 5o 1c" },
      { kind: "tanto", hand: "11b 10b 4e" },
      { kind: "tanto", hand: "7c 5b 2o" },
      { kind: "tanto", hand: "3o 6o 2o" },
      { kind: "tanto", hand: "12e 11c 10o" },
      { kind: "tanto", hand: "7b 1e 4b" },
      {
        kind: "info",
        title: l("Cantos y respuestas", "Cantos and answers"),
        body: l(
          "Se canta **envido** (2 puntos), **real envido** (3) o **falta envido**. El rival responde **quiero**, **no quiero** o sube. El envido se puede repetir una vez (envido, envido), después real envido y al final falta envido (Anexo B). **No querido** = lo que ya estaba en juego antes del último canto, mínimo 1. **Querido** = la suma de los cantos.",
          "You sing **envido** (2 points), **real envido** (3) or **falta envido**. The rival answers **quiero**, **no quiero** or raises. Envido can be repeated once (envido, envido), then real envido and finally falta envido (Anexo B). **No querido** = what was on the table before the last canto, at least 1. **Querido** = the sum of the cantos.",
        ),
      },
      {
        kind: "envido",
        chain: ["envido"],
        querido: true,
        explain: l("Envido querido: 2.", "Envido querido: 2."),
      },
      {
        kind: "envido",
        chain: ["envido", "real_envido"],
        querido: true,
        explain: l("2 + 3 = 5.", "2 + 3 = 5."),
      },
      {
        kind: "envido",
        chain: ["envido", "envido"],
        querido: false,
        explain: l(
          "No querido: lo que había antes del último envido, 2.",
          "No querido: what there was before the last envido, 2.",
        ),
      },
      {
        kind: "envido",
        chain: ["envido", "envido", "real_envido"],
        querido: true,
        explain: l("2 + 2 + 3 = 7.", "2 + 2 + 3 = 7."),
      },
      {
        kind: "envido",
        chain: ["real_envido", "falta_envido"],
        querido: false,
        explain: l(
          "No quisieron la falta: se cobra el real envido, 3.",
          "The falta wasn't accepted: the real envido is paid, 3.",
        ),
      },
      {
        kind: "info",
        title: l("La falta envido", "Falta envido"),
        body: l(
          "Si los dos están en **malas**, la falta envido querida **define el partido**: el ganador llega a 30. Si alguno está en **buenas**, vale lo que le falta al que **va ganando** para llegar a 30 (11.9).",
          "If both are in **malas**, a querida falta envido **decides the partido**: the winner reaches 30. If either is in **buenas**, it is worth what the **leader** needs to reach 30 (11.9).",
        ),
      },
      {
        kind: "envido",
        chain: ["falta_envido"],
        querido: true,
        scores: [22, 18],
        explain: l(
          "Hay alguien en buenas: vale lo que le falta al que va ganando (22) para 30, o sea 8.",
          "Someone is in buenas: it is worth what the leader (22) needs to reach 30, that is 8.",
        ),
      },
      {
        kind: "envido",
        chain: ["envido", "falta_envido"],
        querido: true,
        scores: [9, 12],
        explain: l(
          "Los dos en malas: la falta define el partido, el ganador (9) suma 21 y llega a 30.",
          "Both in malas: the falta decides the partido, the winner (9) gets 21 and reaches 30.",
        ),
      },
      {
        kind: "info",
        title: l("Declarar", "Declaring"),
        body: l(
          "Querido el envido, declara primero el **mano** y después el otro dice su número o **son buenas**, que reconoce la derrota sin mostrar nada (11.4, 11.5). Si empatan, gana **el que es mano** (11.6). El ganador tiene que poder mostrar las cartas que prueban su número (11.7). En el modo estricto, la app declara por vos con la verdad.",
          "Once the envido is querido, the **mano** declares first, then the other says their number or **son buenas**, which concedes without showing anything (11.4, 11.5). On a tie, **the mano** wins (11.6). The winner must be able to show the cards that prove their number (11.7). In strict mode the app declares for you, truthfully.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "No sos mano. El rival declara 28 y vos también tenés 28. ¿Quién gana el envido?",
          "You are not mano. The rival declares 28 and you have 28 too. Who wins the envido?",
        ),
        options: [
          l("Vos", "You"),
          l("El rival, por ser mano", "The rival, being mano"),
          l("Nadie, se reparte", "Nobody, it is split"),
        ],
        answer: 1,
        explain: l(
          "En un empate de tantos gana el que es mano (11.6).",
          "On equal tantos the mano wins (11.6).",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Sos mano, ya tiraste tu carta de la primera ronda y el rival todavía no. ¿Puede cantar envido?",
          "You are mano, you already played your first-ronda card and the rival hasn't yet. Can they sing envido?",
        ),
        options: [l("Sí", "Yes"), l("No, ya pasó", "No, it's too late")],
        answer: 0,
        explain: l(
          "El envido se puede cantar hasta que el último jugador de la primera ronda tire su carta (11.2).",
          "Envido can be sung until the last player of the first ronda plays their card (11.2).",
        ),
      },
    ],
  },
  {
    id: "truco",
    tier: "basic",
    requires: ["cartas"],
    table: "1v1",
    title: l("El truco", "Truco"),
    summary: l(
      "Truco, retruco y vale cuatro, quién puede subir, irse al mazo y el envido primero.",
      "Truco, retruco and vale cuatro, who may raise, irse al mazo and envido first.",
    ),
    practice: { format: "pica_pica", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("La escalera", "The ladder"),
        body: l(
          "El **truco** es una apuesta sobre quién gana la mano. Se puede cantar en tu turno en cualquier ronda. Sube a **retruco** y a **vale cuatro**, y solo puede subir **el que quiso** el nivel anterior (12.1). Subir como respuesta cuenta como querer el nivel anterior.",
          "**Truco** is a bet on who wins the mano. You can sing it on your turn in any ronda. It goes up to **retruco** and **vale cuatro**, and only **the side that accepted** the previous level may raise (12.1). Raising as an answer counts as accepting the previous level.",
        ),
      },
      {
        kind: "info",
        title: l("Cuánto vale", "What it is worth"),
        body: l(
          "Sin truco: 1. Truco: querido 2, no querido 1. Retruco: querido 3, no querido 2. Vale cuatro: querido 4, no querido 3 (12.2). No querer siempre paga el nivel anterior.",
          "No truco: 1. Truco: querido 2, no querido 1. Retruco: querido 3, no querido 2. Vale cuatro: querido 4, no querido 3 (12.2). Refusing always pays the previous level.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Cantás truco, el rival dice quiero y después gana la mano. ¿Cuántos puntos suma?",
          "You sing truco, the rival says quiero and then wins the mano. How many points do they get?",
        ),
        options: [l("1", "1"), l("2", "2"), l("3", "3")],
        answer: 1,
        explain: l(
          "Truco querido: 2 para quien gana la mano.",
          "Truco querido: 2 for the mano's winner.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Cantaste truco, el rival respondió retruco y vos decís no quiero. ¿Cuántos puntos se lleva?",
          "You sang truco, the rival answered retruco and you say no quiero. How many points do they get?",
        ),
        options: [l("1", "1"), l("2", "2"), l("3", "3")],
        answer: 1,
        explain: l(
          "Al subir, el rival quiso tu truco; no querer el retruco paga el truco querido: 2.",
          "By raising, the rival accepted your truco; refusing the retruco pays the truco querido: 2.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival cantó truco y vos dijiste quiero. ¿Quién puede cantar retruco?",
          "The rival sang truco and you said quiero. Who may sing retruco?",
        ),
        options: [l("Vos", "You"), l("El rival", "The rival"), l("Cualquiera", "Either")],
        answer: 0,
        explain: l(
          "Solo el que quiso puede subir (12.1).",
          "Only the side that accepted may raise (12.1).",
        ),
      },
      {
        kind: "info",
        title: l("El envido está primero", "Envido comes first"),
        body: l(
          "Si te cantan truco mientras todavía se puede cantar envido, podés responder **envido**: se resuelve el envido y después el truco sigue pendiente (11.11). Una vez querido el truco, ya no se puede cantar envido.",
          "If you are sung truco while envido can still be sung, you can answer **envido**: the envido is settled first and the truco stays pending (11.11). Once the truco is querido, envido can no longer be sung.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Tenés 31 de tanto y el rival canta truco en la primera ronda, antes de que juegues. ¿Qué respondés?",
          "You have 31 and the rival sings truco in the first ronda, before you play. What do you answer?",
        ),
        hand: "6b 5b 12o",
        options: [
          l("Envido: está primero", "Envido: it comes first"),
          l("Quiero", "Quiero"),
          l("Me voy al mazo", "Me voy al mazo"),
        ],
        answer: 0,
        explain: l(
          "Con 31 el envido es casi seguro: cantalo primero. Si decís quiero, perdés la chance de cantarlo.",
          "With 31 the envido is almost a sure thing: sing it first. Say quiero and you lose the chance.",
        ),
      },
      {
        kind: "info",
        title: l("Irse al mazo", "Irse al mazo"),
        body: l(
          "Decir **me voy al mazo** abandona la mano: el rival se lleva lo que valga la mano en ese momento (1 sin truco, o el truco querido). Uno contra uno, irse al mazo con un canto pendiente es **no quererlo** (8.5).",
          "Saying **me voy al mazo** leaves the mano: the rival gets what the mano is worth at that moment (1 without truco, or the truco querido). One against one, leaving with a canto pending is **refusing it** (8.5).",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Truco querido. Perdiste la primera ronda y te quedan un 4 y un 5. Te vas al mazo. ¿Cuántos puntos suma el rival?",
          "Truco querido. You lost the first ronda and hold a 4 and a 5. You go to the mazo. How many points does the rival get?",
        ),
        options: [l("1", "1"), l("2", "2"), l("3", "3")],
        answer: 1,
        explain: l(
          "La mano valía 2 (truco querido): eso se lleva. Te ahorra el riesgo de un retruco.",
          "The mano was worth 2 (truco querido): that's what they get. It saves you from a retruco.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival tiró un 2 de copas en la primera ronda. ¿Qué jugás?",
          "The rival played a 2 de copas in the first ronda. What do you play?",
        ),
        hand: "1e 3o 4c",
        table: [["rival", "2c"]],
        cardOptions: "1e 3o 4c",
        answer: 1,
        explain: l(
          "El 3 gana la ronda y guardás el ancho de espadas, que no pierde con nada, para después.",
          "The 3 wins the ronda and you keep the ancho de espadas, which loses to nothing, for later.",
        ),
      },
    ],
  },
  {
    id: "equipos",
    tier: "intermediate",
    requires: ["envido", "truco"],
    table: "3v3",
    title: l("Tres contra tres", "Three against three"),
    summary: l(
      "La mesa de seis, las rondas en equipo, el envido entre seis, las respuestas del equipo y las señas.",
      "The six-player table, team rondas, envido among six, team answers and señas.",
    ),
    practice: { format: "redonda", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("La mesa de seis", "The table of six"),
        body: l(
          "Dos equipos de tres sentados **alternados**: nunca tenés un compañero al lado. Los del mismo número se sientan **enfrentados** (cada uno frente a un rival). Se juega hacia la **derecha**; el **mano** es el de la derecha del que reparte y el **pie** es el último en jugar.",
          "Two teams of three seated **alternately**: you never sit next to a teammate. Players with the same number sit **facing** each other (each across from a rival). Play moves to the **right**; the **mano** is to the dealer's right and the **pie** is the last to play.",
        ),
      },
      {
        kind: "info",
        title: l("Rondas en equipo", "Team rondas"),
        body: l(
          "En cada ronda juegan los seis y la gana el **equipo** de la carta más alta. Si dos compañeros empatan arriba, la ronda es de su equipo (7.3). Si empatan rivales, es **parda**. Una mano redonda se gana igual que de a dos: dos rondas, con las mismas pardas.",
          "In each ronda all six play and the **team** of the highest card takes it. If two teammates tie on top, the ronda is their team's (7.3). If rivals tie, it is **parda**. A mano redonda is won as one against one: two rondas, with the same pardas.",
        ),
      },
      {
        kind: "ronda",
        plays: [
          ["you", "3o"],
          ["rival", "2e"],
          ["partner", "3b"],
          ["rival", "1c"],
          ["partner", "7c"],
          ["rival", "12e"],
        ],
        explain: l(
          "Los dos 3 son de tu equipo: el empate entre compañeros no es parda.",
          "Both 3s are your team's: a tie between teammates isn't parda.",
        ),
      },
      {
        kind: "ronda",
        plays: [
          ["you", "3o"],
          ["rival", "3e"],
          ["partner", "2c"],
          ["rival", "1o"],
          ["partner", "12b"],
          ["rival", "4c"],
        ],
        explain: l(
          "Las cartas más altas son dos 3 de equipos rivales: parda.",
          "The highest cards are two 3s of rival teams: parda.",
        ),
      },
      {
        kind: "ronda",
        plays: [
          ["you", "7o"],
          ["rival", "6e"],
          ["partner", "3c"],
          ["rival", "1b"],
          ["partner", "2o"],
          ["rival", "5b"],
        ],
        explain: l(
          "El ancho de bastos gana todo menos el de espadas.",
          "The ancho de bastos beats everything but the ancho de espadas.",
        ),
      },
      {
        kind: "info",
        title: l("El envido entre seis", "Envido among six"),
        body: l(
          "Cuenta el **mejor tanto de cada equipo**. Querido el envido, se declara desde el mano hacia la derecha; cada uno dice su número si supera al mejor rival dicho o **son buenas**. El son buenas incluye a los compañeros que callaron antes (11.5). Empate: gana el que es mano entre ellos (11.6).",
          "Each **team's best tanto** counts. Once querido, players declare from the mano to the right; each says their number if it beats the best rival one so far, or **son buenas**. Son buenas covers teammates who stayed silent before (11.5). A tie goes to whoever is mano between them (11.6).",
        ),
      },
      {
        kind: "info",
        title: l("Respuestas del equipo", "Team answers"),
        body: l(
          'Cualquier compañero activo puede responder: **quiero / queremos / se quiere** o **no quiero / no queremos / no se quiere**. "Dale", "sí" o "al mazo" **no son respuestas** (10.4) y vale la **primera** expresión válida (10.1). Que uno se vaya al mazo no responde por el equipo; **nos vamos al mazo** retira a los tres y cuenta como no querer (8.4, 8.5).',
          'Any active teammate may answer: **quiero / queremos / se quiere** or **no quiero / no queremos / no se quiere**. "Dale", "sí" or "al mazo" **are not answers** (10.4), and the **first** valid expression counts (10.1). One player leaving doesn\'t answer for the team; **nos vamos al mazo** withdraws all three and counts as refusing (8.4, 8.5).',
        ),
      },
      {
        kind: "choice",
        prompt: l(
          'Les cantan truco. Tu compañero dice "queremos" y enseguida vos decís "no queremos". ¿Qué vale?',
          'Your team is sung truco. Your partner says "queremos" and right after you say "no queremos". What counts?',
        ),
        options: [
          l("Queremos: fue la primera", "Queremos: it came first"),
          l("No queremos: fue la última", "No queremos: it came last"),
          l("Ninguna: se contradicen", "Neither: they contradict"),
        ],
        answer: 0,
        explain: l(
          "Si los compañeros dicen cosas distintas, vale la primera expresión válida (10.1).",
          "If teammates say different things, the first valid expression counts (10.1).",
        ),
      },
      {
        kind: "info",
        title: l("Las señas", "Señas"),
        body: l(
          "Al compañero de enfrente solo se le pasa información con las **señas oficiales** (Anexo C): ancho de espadas (cejas), ancho de bastos (guiño), siete bravo y siete de oros (comisura), un 3 (morder el labio), un 2 (beso), ancho falso (boca abierta) y envido bueno (nariz). Los rivales también las ven, y una seña puede ser **falsa**. En modo estricto, tu compañero la nota con cierta probabilidad y un rival la puede descubrir.",
          "Information goes to the partner across only through the **official señas** (Anexo C): ancho de espadas (eyebrows), ancho de bastos (wink), siete bravo and siete de oros (corner of the lips), a 3 (bite the lip), a 2 (kiss), an ancho falso (open mouth) and good envido (nose). Rivals see them too, and a seña may be **false**. In strict mode your partner notices it with some probability, and a rival may catch it.",
        ),
        sena: "sena_01",
      },
      {
        kind: "choice",
        prompt: l(
          "Tu compañero te hace esta seña. ¿Qué carta dice tener?",
          "Your partner makes this seña. What card do they say they have?",
        ),
        sena: "sena_02",
        options: [
          l("Ancho de espadas", "Ancho de espadas"),
          l("Ancho de bastos", "Ancho de bastos"),
          l("Un 3", "A 3"),
        ],
        answer: 1,
        explain: l(
          "El guiño del ojo derecho es el ancho de bastos.",
          "A right-eye wink is the ancho de bastos.",
        ),
      },
      {
        kind: "choice",
        prompt: l("¿Y esta?", "And this one?"),
        sena: "sena_05",
        options: [l("Un 2", "A 2"), l("Un 3", "A 3"), l("Envido bueno", "Good envido")],
        answer: 1,
        explain: l("Morder suave el labio inferior: un 3.", "Gently biting the lower lip: a 3."),
      },
      {
        kind: "choice",
        prompt: l("¿Hay seña para el 7 de copas?", "Is there a seña for the 7 de copas?"),
        options: [l("Sí", "Yes"), l("No", "No")],
        answer: 1,
        explain: l(
          'Los 7 falsos, 4, 5, 6 y las figuras no tienen seña, y no hay seña para "no tengo nada" (C.3).',
          'The 7 falsos, 4s, 5s, 6s and figuras have no seña, and there is none for "I have nothing" (C.3).',
        ),
      },
    ],
  },
  {
    id: "reglamento",
    tier: "intermediate",
    requires: ["equipos"],
    table: "3v3",
    title: l("Redondas y pica-pica", "Redondas and pica-pica"),
    summary: l(
      "El formato del reglamento: cuándo empieza el pica-pica, los duelos y la interferencia.",
      "The reglamento format: when pica-pica starts, the duelos and interference.",
    ),
    practice: { format: "reglamento", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("Alternancia", "Alternation"),
        body: l(
          "El partido empieza con **manos redondas**. En la mano siguiente a que un equipo llegue a **5**, empieza la alternancia: redonda, pica-pica, redonda... Desde que un equipo llega a **25**, todas son redondas (15.1).",
          "The partido starts with **manos redondas**. From the mano after a team reaches **5**, manos alternate: redonda, pica-pica, redonda... Once a team reaches **25**, every mano is redonda (15.1).",
        ),
      },
      {
        kind: "info",
        title: l("La mano de pica-pica", "The pica-pica mano"),
        body: l(
          "Se reparte igual, 3 cartas a cada uno, y se juegan **tres duelos de 1 contra 1** entre los del mismo número (15.2). El primero es el del jugador a la derecha del mazo contra su rival de enfrente (15.4). Cada duelo se cuenta como una mano, con su envido y su truco; la **falta envido vale 6** (15.8).",
          "The deal is the same, 3 cards each, and **three 1-v-1 duelos** are played between players with the same number (15.2). The first is the player to the right of the mazo against the rival across (15.4). Each duelo counts like a mano, with its envido and truco; **falta envido is worth 6** (15.8).",
        ),
      },
      {
        kind: "info",
        title: l("Interferencia", "Interference"),
        body: l(
          'Mientras se juega un duelo, los demás **no pueden** hacer señas, aconsejar, declarar ni responder. Si un equipo interfiere, **todos los puntos en juego en ese duelo** son del rival, además de una advertencia disciplinaria (15.6). Entre duelos se permite el aliento general ("dale", "tranquilo").',
          'While a duelo is played, the others **may not** make señas, advise, declare or answer. If a team interferes, **all the points at stake in that duelo** go to the rival, plus a disciplinary warning (15.6). Between duelos, general encouragement is allowed ("dale", "tranquilo").',
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Van 4 a 3 y tu equipo gana una mano redonda con truco querido. ¿Qué mano viene?",
          "It's 4 to 3 and your team wins a mano redonda with truco querido. What mano comes next?",
        ),
        options: [l("Redonda", "Redonda"), l("Pica-pica", "Pica-pica")],
        answer: 1,
        explain: l(
          "Llegaron a 6, pasando los 5: la siguiente es pica-pica.",
          "You reached 6, past 5: the next one is pica-pica.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Termina una mano de pica-pica y van 26 a 20. ¿Qué mano viene?",
          "A pica-pica mano ends at 26 to 20. What mano comes next?",
        ),
        options: [l("Redonda", "Redonda"), l("Pica-pica", "Pica-pica")],
        answer: 0,
        explain: l("Desde 25, todas las manos son redondas.", "From 25 on, every mano is redonda."),
      },
      {
        kind: "choice",
        prompt: l(
          "En un duelo de pica-pica se quiere una falta envido con el partido 10 a 12. ¿Cuánto vale?",
          "In a pica-pica duelo a falta envido is accepted with the partido at 10 to 12. What is it worth?",
        ),
        options: [l("6", "6"), l("18", "18"), l("20", "20")],
        answer: 0,
        explain: l(
          "En pica-pica la falta envido vale 6 (15.8).",
          "In pica-pica falta envido is worth 6 (15.8).",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Mientras tu compañero juega su duelo, le hacés la seña del ancho de espadas. ¿Qué pasa?",
          "While your partner plays their duelo, you make them the ancho de espadas seña. What happens?",
        ),
        options: [
          l("Nada, las señas son libres", "Nothing, señas are free"),
          l(
            "El rival se lleva los puntos del duelo y tu equipo recibe una advertencia",
            "The rival gets the duelo's points and your team gets a warning",
          ),
          l("Se repite el duelo", "The duelo is replayed"),
        ],
        answer: 1,
        explain: l(
          "Es interferencia: puntos del duelo para el rival y advertencia disciplinaria (15.6).",
          "That's interference: the duelo's points to the rival and a disciplinary warning (15.6).",
        ),
      },
    ],
  },
  {
    id: "estrategia",
    tier: "intermediate",
    requires: ["envido", "truco"],
    table: "both",
    title: l("Estrategia y estadísticas", "Strategy and statistics"),
    summary: l(
      "Cuánto tanto es mucho, qué tan seguido salen las bravas, cuándo conviene querer, farolear y subir, y cómo jugar las cartas.",
      "How much tanto is a lot, how often the bravas show up, when to accept, bluff and raise, and how to play your cards.",
    ),
    practice: { format: "pica_pica", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("Cuánto tanto sale", "How much tanto comes up"),
        body: l(
          "Cada barra es la chance de tener **al menos** ese tanto, contada sobre las 9.880 manos posibles. Seis de cada diez manos llegan a 20 (dos cartas del mismo palo); las demás quedan entre 0 y 7, por eso no hay barras de 8 a 19.",
          "Each bar is the chance of having **at least** that tanto, counted over all 9,880 possible hands. Six hands in ten reach 20 (two cards of a suit); the rest score 0 to 7, which is why there are no bars from 8 to 19.",
        ),
        stat: "tantoChart",
      },
      {
        kind: "info",
        title: l("¿Mi tanto es bueno?", "Is my tanto good?"),
        body: l(
          "La chance de que **una** mano al azar tenga al menos ese tanto, y la de que la tengan entre **3** rivales (aproximada, como si las manos fueran independientes). Ojo: quien canta suele tener tanto, así que contra un canto la cuenta es peor.",
          "The chance that **one** random hand has at least that tanto, and that any of **3** rivals does (approximate, as if hands were independent). Careful: whoever sings usually has tanto, so against a canto the odds are worse.",
        ),
        stat: "tantoTable",
      },
      {
        kind: "info",
        title: l("Las cartas que importan", "The cards that matter"),
        body: l(
          "Exacto, contando sobre el mazo de 40 cartas. Que te toque una carta **a vos** es poco probable (7,5 %), pero en 3 contra 3 se reparten 18 cartas: casi la mitad de las manos alguien tiene el ancho de espadas.",
          "Exact, counted over the 40-card deck. Being dealt a given card **yourself** is unlikely (7.5%), but 3 against 3 deals 18 cards: in almost half the manos someone holds the ancho de espadas.",
        ),
        stat: "cardOdds",
      },
      {
        kind: "info",
        title: l("¿Quiero o no quiero?", "Quiero or no quiero?"),
        body: l(
          "Querido ganás o perdés lo mismo, $Q$; no querido perdés seguro $N$ (lo de antes). Si tu chance de ganar es $p$, querer vale $pQ - (1-p)Q$, así que conviene cuando $$p > \\frac{Q - N}{2Q}.$$",
          "Querido you win or lose the same amount, $Q$; no querido you surely lose $N$ (the level before). If your chance of winning is $p$, accepting is worth $pQ - (1-p)Q$, so it pays when $$p > \\frac{Q - N}{2Q}.$$",
        ),
        stat: "breakEven",
      },
      {
        kind: "choice",
        prompt: l(
          "Te cantan real envido (querido 3, no querido 1). ¿Desde qué chance de ganar conviene querer?",
          "You are sung real envido (querido 3, no querido 1). From what chance of winning should you accept?",
        ),
        options: [l("25 %", "25%"), l("33 %", "33%"), l("50 %", "50%")],
        answer: 1,
        explain: l(
          "$\\frac{3 - 1}{2 \\cdot 3} = \\frac{1}{3}$.",
          "$\\frac{3 - 1}{2 \\cdot 3} = \\frac{1}{3}$.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Te cantan vale cuatro. ¿Desde qué chance de ganar conviene querer?",
          "You are sung vale cuatro. From what chance of winning should you accept?",
        ),
        options: [l("12,5 %", "12.5%"), l("25 %", "25%"), l("50 %", "50%")],
        answer: 0,
        explain: l(
          "$\\frac{4 - 3}{2 \\cdot 4} = \\frac{1}{8}$: no querer ya cuesta 3, así que casi siempre conviene querer.",
          "$\\frac{4 - 3}{2 \\cdot 4} = \\frac{1}{8}$: refusing already costs 3, so accepting almost always pays.",
        ),
      },
      {
        kind: "info",
        title: l("La primera ronda vale doble", "The first ronda counts double"),
        body: l(
          "Quien gana la primera ronda gana la mano con una parda después, y también si la tercera es parda (7.6). Y si la primera es parda, decide la segunda: **parda, la mejor**, tirá tu carta más alta.",
          "Whoever wins the first ronda also takes the mano with a later parda, and if the third is parda (7.6). And if the first is parda the second decides: **parda, la mejor**, play your highest card.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "La primera ronda fue parda. Empezás la segunda. ¿Qué tirás?",
          "The first ronda was parda. You lead the second. What do you play?",
        ),
        hand: "1e 5b",
        cardOptions: "1e 5b",
        answer: 0,
        explain: l(
          "Después de una parda, quien gana la segunda gana la mano: el ancho de espadas no pierde.",
          "After a parda, whoever wins the second takes the mano: the ancho de espadas can't lose.",
        ),
      },
      {
        kind: "info",
        title: l("Jugar de pie", "Playing as pie"),
        body: l(
          "Si jugás después que el rival, ya ves su carta: ganá con la **más barata que gane** y guardá las buenas; si no podés ganar, tirá la peor. Siendo mano, una carta media tantea sin regalar la mejor.",
          "When you play after the rival, you can see their card: win with the **cheapest card that wins** and keep the good ones; if you can't win, throw your worst. As mano, a middle card probes without giving away your best.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival tiró un 11 de bastos. ¿Qué tirás?",
          "The rival played an 11 de bastos. What do you play?",
        ),
        hand: "3e 2o 6c",
        table: [["rival", "11b"]],
        cardOptions: "3e 2o 6c",
        answer: 1,
        explain: l(
          "El 2 ya le gana al 11 y guardás el 3, que es más alto.",
          "The 2 already beats the 11 and you keep the 3, which is higher.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival tiró el 7 de oros. ¿Qué tirás?",
          "The rival played the 7 de oros. What do you play?",
        ),
        hand: "1b 3e 4c",
        table: [["rival", "7o"]],
        cardOptions: "1b 3e 4c",
        answer: 0,
        explain: l(
          "Solo el ancho de bastos le gana al 7 de oros; un 3 no alcanza.",
          "Only the ancho de bastos beats the 7 de oros; a 3 isn't enough.",
        ),
      },
      {
        kind: "info",
        title: l("Lo que dicen las partidas simuladas", "What simulated games say"),
        body: l(
          "Chance de ganar el envido según el tanto, de las tablas que la app calcula jugando millones de manos con el motor.",
          "Chance of winning the envido by tanto, from the tables the app computes by playing millions of manos with the engine.",
        ),
        stat: "winRates",
      },
      {
        kind: "info",
        title: l("El farol", "Bluffing"),
        body: l(
          "Cantar con una mano que no gana para que el rival no quiera. Callado perdés lo que vale la mano; si cantás, ganás si no quiere y perdés más si quiere. Con $B$ lo que valía la mano antes, callado perdés $B$; cantando ganás $N$ si no quiere (chance $f$) y perdés $Q$ si quiere. Conviene cuando $fN - (1-f)Q > -B$, es decir $$f > \\frac{Q - B}{Q + N}.$$",
          "Singing with a hand that can't win so the rival refuses. Staying quiet you lose what the mano is worth; singing, you win if they refuse and lose more if they accept. With $B$ what the mano was worth before, staying quiet loses $B$; singing wins $N$ if they refuse (chance $f$) and loses $Q$ if they accept. It pays when $fN - (1-f)Q > -B$, that is $$f > \\frac{Q - B}{Q + N}.$$",
        ),
        stat: "bluff",
      },
      {
        kind: "choice",
        prompt: l(
          'Truco querido y tu mano ya no gana. ¿Desde qué frecuencia de "no quiero" conviene cantar retruco de farol?',
          'Truco querido and your hand can\'t win anymore. From what rate of "no quiero" does a bluffed retruco pay?',
        ),
        options: [l("20 %", "20%"), l("33 %", "33%"), l("50 %", "50%")],
        answer: 0,
        explain: l(
          "Callado perdés $B = 2$; con retruco ganás $N = 2$ o perdés $Q = 3$: $\\frac{3 - 2}{3 + 2} = \\frac{1}{5}$.",
          "Quiet you lose $B = 2$; with retruco you win $N = 2$ or lose $Q = 3$: $\\frac{3 - 2}{3 + 2} = \\frac{1}{5}$.",
        ),
      },
      {
        kind: "info",
        title: l("Las dos cuentas en un mapa", "Both sums on one map"),
        body: l(
          "Casi nunca es farol puro ni mano segura: cantás con **algo** de chance contra un rival que **a veces** no quiere. Sumando las dos cuentas, cantar vale $fN + (1 - f)(2p - 1)Q$ y callar $(2p - 1)B$. El borde de abajo del mapa ($p = 0$) es el farol; el izquierdo ($f = 0$) es cantar contra uno que siempre quiere, que recién conviene desde 50 %. En el medio se ayudan: cuanto más seguido no quiere, menos mano hace falta. Tomá $p$ como tu chance **cuando quiere**, que suele ser menor que contra una mano cualquiera.",
          "It is seldom a pure bluff or a sure hand: you sing with **some** chance against a rival who **sometimes** refuses. Adding both sums, singing is worth $fN + (1 - f)(2p - 1)Q$ and staying quiet $(2p - 1)B$. The map's bottom edge ($p = 0$) is the bluff; the left one ($f = 0$) is singing to someone who always accepts, which only pays from 50%. In between they help each other: the more often they refuse, the less hand you need. Take $p$ as your chance **when they accept**, usually lower than against any hand.",
        ),
        stat: "singMap",
      },
      {
        kind: "choice",
        prompt: l(
          "El rival no quiere el truco 1 de cada 4 veces. ¿Desde qué chance de ganar conviene cantarlo?",
          "The rival refuses the truco 1 time in 4. From what chance of winning does singing it pay?",
        ),
        options: [l("10 %", "10%"), l("25 %", "25%"), l("50 %", "50%")],
        answer: 1,
        explain: l(
          "Con $f = \\frac{1}{4}$ y $p = \\frac{1}{4}$, cantar vale $\\frac{1}{4} - \\frac{3}{4} \\cdot \\frac{1}{2} \\cdot 2 = -\\frac{1}{2}$, lo mismo que callar. Si nunca se achicara haría falta 50 %; si se achicara más de 1 de cada 3, nada.",
          "With $f = \\frac{1}{4}$ and $p = \\frac{1}{4}$, singing is worth $\\frac{1}{4} - \\frac{3}{4} \\cdot \\frac{1}{2} \\cdot 2 = -\\frac{1}{2}$, the same as staying quiet. If they never backed down you would need 50%; if they did more than 1 time in 3, nothing.",
        ),
      },
      {
        kind: "info",
        title: l("Doblar la apuesta", "Raising the stakes"),
        body: l(
          "Con una mano segura, **subí**: envido-envido, real envido, retruco, vale cuatro. Subir como respuesta ya quiere lo anterior. La **falta envido** es el arma del que va perdiendo: con los dos en malas, define el partido de un saque.",
          "With a sure hand, **raise**: envido-envido, real envido, retruco, vale cuatro. Raising as an answer already accepts the previous level. **Falta envido** is the weapon of the side that is behind: with both in malas, it decides the partido at once.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Van 3 a 14, los dos en malas. Sos mano, tenés 33 y te cantan envido. ¿Qué respondés?",
          "It's 3 to 14, both in malas. You are mano, you have 33 and you are sung envido. What do you answer?",
        ),
        hand: "7e 6e 4o",
        options: [
          l("Quiero", "Quiero"),
          l("Real envido", "Real envido"),
          l("Falta envido", "Falta envido"),
        ],
        answer: 2,
        explain: l(
          "33 siendo mano no pierde nunca: si quieren la falta, ganás el partido; si no, sumás 2.",
          "33 as mano can't lose: if they accept the falta you win the partido; if not, you get 2.",
        ),
      },
    ],
  },
  {
    id: "interactivo",
    tier: "intermediate",
    requires: ["equipos"],
    table: "both",
    title: l("La mesa interactiva", "The interactive table"),
    summary: l(
      "Mentir en el envido, señas falsas, cantos fuera de turno, cantos irregulares y sanciones.",
      "Lying about your tanto, false señas, out-of-turn and irregular cantos, and sanctions.",
    ),
    practice: { format: "redonda", mode: "interactive" },
    steps: [
      {
        kind: "info",
        title: l(
          "Mentir en el envido (modo interactivo)",
          "Lying about your tanto (interactive mode)",
        ),
        body: l(
          "En modo interactivo declarás tu tanto vos. Podés mentir, pero si **ganás** con un número que no podés mostrar y el rival reclama antes del corte, se lleva **todos los puntos en juego de la mano** (11.7). Quien pierde no está obligado a mostrar (11.8). Decir **son buenas** esconde tu tanto del todo.",
          "In interactive mode you declare your own tanto. You may lie, but if you **win** with a number you can't show and the rival claims before the cut, they get **all the points at stake in the mano** (11.7). The loser need not show their cards (11.8). Saying **son buenas** hides your tanto completely.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ganaste el envido declarando 33, pero no tenés 33. El rival reclama antes del corte. ¿Qué pasa?",
          "You won the envido declaring 33, but you don't have 33. The rival claims before the cut. What happens?",
        ),
        options: [
          l("Se anula el envido", "The envido is annulled"),
          l(
            "El rival se lleva todos los puntos de la mano",
            "The rival gets all the points of the mano",
          ),
          l("Nada: ya se cortó", "Nothing: the cut happened"),
        ],
        answer: 1,
        explain: l(
          "Reclamo a tiempo y no se puede probar: todos los puntos en juego para el rival (11.7).",
          "A timely claim and no proof: all the points at stake go to the rival (11.7).",
        ),
      },
      {
        kind: "info",
        title: l("Señas falsas y códigos", "False señas and codes"),
        body: l(
          "Una seña oficial puede ser **verdadera o falsa** (C.1): mentirle al rival que te mira es parte del juego, y la charla, la chicana y la picardía están permitidas (14.2). Lo que no: gestos inventados, palabras clave o códigos acordados (14.3), que llevan a una advertencia disciplinaria.",
          "An official seña may be **true or false** (C.1): fooling the rival who watches you is part of the game, and talk, chicana and picardía are allowed (14.2). What isn't: invented gestures, keywords or agreed codes (14.3), which lead to a disciplinary warning.",
        ),
        sena: "sena_12",
      },
      {
        kind: "info",
        title: l("La mesa real (modo interactivo)", "The real table (interactive mode)"),
        body: l(
          "En modo interactivo la mesa es libre y el motor arbitra. Cualquiera puede cantar **fuera de turno**, pero si el que está en turno tira su carta sin respuesta, el canto **caduca** (13.4, 13.5). Un canto **irregular** (un retruco de quien no quiso el truco) **vale** si el rival responde o sigue jugando sin **objetar** a tiempo (12.3, 12.4). Un canto accidental se puede perdonar de común acuerdo (10.3).",
          "In interactive mode the table is free and the engine referees. Anyone may sing **out of turn**, but if the player in turn plays their card with no answer, the canto **lapses** (13.4, 13.5). An **irregular** canto (a retruco from the side that didn't accept the truco) **stands** if the rival answers or keeps playing without **objecting** in time (12.3, 12.4). An accidental canto can be pardoned by agreement (10.3).",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Vos quisiste el truco, pero el rival canta retruco igual. Seguís jugando sin objetar. ¿Qué pasa?",
          "You accepted the truco, but the rival sings retruco anyway. You keep playing without objecting. What happens?",
        ),
        options: [
          l("El retruco vale", "The retruco stands"),
          l("No vale: no le tocaba", "It doesn't count: it wasn't their turn to raise"),
          l("El rival recibe una sanción", "The rival is sanctioned"),
        ],
        answer: 0,
        explain: l(
          "Un canto irregular no objetado a tiempo queda validado (12.3).",
          "An irregular canto not objected to in time stands (12.3).",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Cantás envido fuera de turno. El rival no contesta y el jugador en turno tira su carta. ¿Qué pasa con tu envido?",
          "You sing envido out of turn. The rival doesn't answer and the player in turn plays their card. What happens to your envido?",
        ),
        options: [
          l("Caduca", "It lapses"),
          l("Queda pendiente", "It stays pending"),
          l("Cuenta como no querido", "It counts as no querido"),
        ],
        answer: 0,
        explain: l(
          "Los cantos fuera de turno sin responder caducan cuando el que está en turno juega (13.5).",
          "Unanswered out-of-turn cantos lapse when the player in turn plays (13.5).",
        ),
      },
      {
        kind: "info",
        title: l("Sanciones", "Sanctions"),
        body: l(
          "**Advertencia verbal** para faltas leves: no cambia el tanteador. **Advertencia disciplinaria**: cuenta contra el equipo, y la **segunda del partido lo pierde** (19.2). Las faltas graves (carteo, colusión, arreglos) pueden llevar a la **descalificación** directa (19.4). En la app el reparto es automático, así que no hay carteo; el motor sanciona la interferencia en pica-pica y juzga los reclamos.",
          "**Verbal warning** for minor offences: the score doesn't change. **Disciplinary warning**: counts against the team, and the **second in a partido loses it** (19.2). Serious offences (carteo, collusion, fixing) may mean direct **disqualification** (19.4). In the app the deal is automatic, so there is no carteo; the engine sanctions interference in pica-pica and judges claims.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Tu equipo ya tiene una advertencia disciplinaria y tu compañero interfiere en un duelo de pica-pica. ¿Resultado?",
          "Your team already has a disciplinary warning and your partner interferes in a pica-pica duelo. Result?",
        ),
        options: [
          l("Otra advertencia, nada más", "Another warning, nothing else"),
          l("Pierden el partido por sanción", "You lose the partido by sanction"),
          l("Se repite el duelo", "The duelo is replayed"),
        ],
        answer: 1,
        explain: l(
          "Segunda advertencia disciplinaria del partido: el equipo lo pierde (19.2).",
          "Second disciplinary warning of the partido: the team loses it (19.2).",
        ),
      },
    ],
  },
  ...ADVANCED,
  ...CHAMPION_LEVELS,
];

export function levelById(id: string): Level | undefined {
  return LEVELS.find((level) => level.id === id);
}
