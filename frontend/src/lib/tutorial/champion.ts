/**
 * The champion's tier of the learning tree: what the strongest bot (`CHAMPION` in
 * `bots/roster.ts`) does to beat the others, one against one in strict mode. What it does and
 * what each habit is worth come from the lab (`./habits`); the reasons are ours, checked with
 * the formulas of the earlier levels. `champion.test.ts` plays the bot itself in the position of
 * every question and checks that it makes the move the lesson gives as right.
 */
import { HABITS } from "./habits";
import type { Level, Text } from "./levels";

const l = (es: string, en: string): Text => ({ es, en });

/** A share as each language writes it, inside the text: 94 %, 94%. */
const es = (share: number) => `${Math.round(share * 100)} %`;
const en = (share: number) => `${Math.round(share * 100)}%`;
/** Partidos of a hundred lost without a habit, against the table's bots or the stronger ones. */
const lost = (habit: string, group: "table" | "strong" = "table") => {
  const text = Math.abs(HABITS.worth[habit][group][0]).toFixed(1);
  return { es: text.replace(".", ","), en: text };
};
const { rates, rivals, wins } = HABITS;
const partidos = HABITS.partidos.toLocaleString("en");
const total = { es: partidos.replaceAll(",", "."), en: partidos };

export const CHAMPION_LEVELS: Level[] = [
  {
    id: "campeon-cartas",
    tier: "champion",
    requires: ["estrategia"],
    table: "1v1",
    title: l("Qué carta juega el campeón", "Which card the champion plays"),
    summary: l(
      "Con qué abrir, cómo contestar y cuándo tender una carnada, según lo que hace el bot más fuerte.",
      "What to open with, how to answer and when to set a bait, from what the strongest bot does.",
    ),
    practice: { format: "pica_pica", mode: "strict", rival: "zorro" },
    steps: [
      {
        kind: "info",
        title: l("De dónde sale su ventaja", "Where its edge comes from"),
        body: l(
          `El campeón es una red neuronal que aprendió jugando contra otros bots. Uno contra uno les gana el **${Math.round(wins.table)} %** de los partidos a los de la mesa. Para saber por qué, miramos ${total.es} partidos, anotamos sus costumbres y se las sacamos **de a una**: cada barra es lo que pierde sin ella. No hay una jugada mágica: gana sumando decisiones chicas. Las costumbres están medidas; los porqués son nuestra lectura.`,
          `The champion is a neural network that learned by playing other bots. One against one it wins **${Math.round(wins.table)}%** of partidos against the table's bots. To find out why, we watched ${total.en} partidos, wrote down its habits and took them away **one at a time**: each bar is what it loses without that one. There is no magic move: it wins by adding up small decisions. The habits are measured; the reasons are our reading.`,
        ),
        stat: "habits",
      },
      {
        kind: "info",
        title: l("Abrir con una brava: guardala", "Opening with a brava: keep it"),
        body: l(
          `Si es mano y tiene una brava, el **${es(rates.hidesBrava.share)}** de las veces abre con otra carta, en general la más baja. Abrir con la brava gana una ronda, pero le avisa al rival: después no te quiere el truco. Guardada, sirve para ganar una ronda más tarde, cuando hay más puntos en juego. Abrir siempre con la más alta le cuesta ${lost("leadHigh").es} partidos de cada 100.`,
          `When it is mano with a brava, **${en(rates.hidesBrava.share)}** of the time it opens with another card, usually its lowest. Opening with the brava wins a ronda but warns the rival, who then refuses your truco. Kept back, it wins a ronda later, when more points are at stake. Always opening with the highest card costs it ${lost("leadHigh").en} partidos out of 100.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Sos mano y nadie cantó nada. ¿Con qué abre el campeón?",
          "You are mano and nobody has sung. What does the champion open with?",
        ),
        hand: "1e 12b 5o",
        cardOptions: "1e 12b 5o",
        answer: 2,
        explain: l(
          "Con el 5: el ancho gana cualquier ronda, así que no hay apuro en mostrarlo. Si el rival gasta una buena carta en ganarle al 5, mejor.",
          "The 5: the ancho wins any ronda, so there is no hurry to show it. If the rival spends a good card to beat the 5, all the better.",
        ),
      },
      {
        kind: "info",
        title: l("Abrir sin bravas: pegá primero", "Opening with no brava: strike first"),
        body: l(
          `Con **una sola carta buena** y dos bajas, sale con la buena el ${es(rates.leadsOnlyCard.share)} de las veces: es la única ronda que puede ganar, y la primera vale doble. Pero con un 2 o un 3 y dos **figuras**, sale con una figura el ${es(rates.leadsMiddle.share)} de las veces: tantea con la del medio y se guarda la mejor. Abrir siempre con la más baja le cuesta ${lost("leadLow").es} partidos de cada 100, y ${lost("leadLow", "strong").es} contra bots más fuertes.`,
          `With **a single good card** and two low ones, it leads the good one ${en(rates.leadsOnlyCard.share)} of the time: that is the only ronda it can win, and the first counts double. But with a 2 or a 3 and two **face cards**, it leads a face card ${en(rates.leadsMiddle.share)} of the time: it probes with the middle one and keeps the best. Always opening with the lowest card costs it ${lost("leadLow").en} partidos out of 100, and ${lost("leadLow", "strong").en} against stronger bots.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Sos mano y nadie cantó nada. ¿Con qué abre el campeón?",
          "You are mano and nobody has sung. What does the champion open with?",
        ),
        hand: "3e 12b 11o",
        cardOptions: "3e 12b 11o",
        answer: 1,
        explain: l(
          "Con el 12: pelea la ronda contra las cartas comunes y el 3 queda para la segunda. Con dos cartas bajas al lado del 3, en cambio, saldría con el 3.",
          "The 12: it contests the ronda against ordinary cards and the 3 is left for the second. With two low cards beside the 3, it would lead the 3 instead.",
        ),
      },
      {
        kind: "info",
        title: l("Contestar: la más barata que gana", "Answering: the cheapest that wins"),
        body: l(
          `De pie, si puede ganar la primera la gana, con la **más barata que alcance** (${es(rates.cheapestWinner.share)}), aunque sea el ancho de espadas. La excepción es **empardar**: si tiene una brava y otra carta iguala la del rival, emparda el ${es(rates.tiesWithBrava.share)} de las veces. Después de una parda decide la segunda ronda, y ahí la brava manda.`,
          `As pie, if it can win the first ronda it does, with the **cheapest card that is enough** (${en(rates.cheapestWinner.share)}), even if that is the ancho de espadas. The exception is a **parda**: with a brava in hand and another card that ties the rival's, it ties ${en(rates.tiesWithBrava.share)} of the time. After a parda the second ronda decides, and there the brava rules.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival abrió con un 12. ¿Qué juega el campeón?",
          "The rival opened with a 12. What does the champion play?",
        ),
        hand: "1e 11c 4b",
        table: [["rival", "12o"]],
        cardOptions: "1e 11c 4b",
        answer: 0,
        explain: l(
          "El ancho: es la única que le gana al 12, y regalar la primera con esta mano es quedar obligado a ganar las otras dos.",
          "The ancho: only it beats the 12, and giving away the first ronda with this hand means having to win the other two.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival abrió con un 3. ¿Qué juega el campeón?",
          "The rival opened with a 3. What does the champion play?",
        ),
        hand: "7e 3c 5o",
        table: [["rival", "3o"]],
        cardOptions: "7e 3c 5o",
        answer: 1,
        explain: l(
          "El 3, para empardar: la segunda ronda define la mano y le queda el 7 de espadas, que solo pierde contra los dos anchos bravos.",
          "The 3, to tie: the second ronda decides the mano and it still has the 7 de espadas, which only loses to the two brava anchos.",
        ),
      },
      {
        kind: "info",
        title: l("Ganaste la primera: ¿carnada o truco?", "You won the first: bait or truco?"),
        body: l(
          `Le quedan una brava y otra carta. Si la otra es **baja**, la juega callado el ${es(rates.baits.share)} de las veces: el rival gana esa ronda, se entusiasma, y el truco llega en la tercera con la brava. Si la otra también es **buena**, canta truco ya (${es(rates.singsTwoGood.share)}): con dos cartas fuertes no necesita esconderse. Salir siempre con la más alta le cuesta ${lost("secondHigh").es} partidos de cada 100.`,
          `It has a brava and another card left. If the other is **low**, it plays it quietly ${en(rates.baits.share)} of the time: the rival wins that ronda, gets keen, and the truco comes in the third with the brava. If the other is **good** too, it sings truco at once (${en(rates.singsTwoGood.share)}): with two strong cards there is no need to hide. Always leading the higher card costs it ${lost("secondHigh").en} partidos out of 100.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ganaste la primera ronda con un 3. ¿Qué hace el campeón?",
          "You won the first ronda with a 3. What does the champion do?",
        ),
        hand: "1e 4b",
        options: [
          l("Tira el 4, callado", "Plays the 4, quietly"),
          l("Tira el ancho", "Plays the ancho"),
          l("Canta truco", "Sings truco"),
        ],
        answer: 0,
        explain: l(
          "La mano ya está ganada: con la primera adentro, el ancho gana la ronda que falta. Lo único por decidir es cuántos puntos vale, y con el 4 el rival gana la segunda y llega con ganas de querer.",
          "The mano is already won: with the first ronda in, the ancho takes the one that is missing. All that is left to decide is how many points it is worth, and with the 4 the rival wins the second and arrives keen to accept.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ganaste la primera ronda con un 12. ¿Qué hace el campeón?",
          "You won the first ronda with a 12. What does the champion do?",
        ),
        hand: "1b 3o",
        options: [
          l("Tira el 3, callado", "Plays the 3, quietly"),
          l("Tira el ancho", "Plays the ancho"),
          l("Canta truco", "Sings truco"),
        ],
        answer: 2,
        explain: l(
          "Con dos cartas buenas canta ya. El 3 no sirve de carnada: es fácil que gane la ronda y termine la mano en 1 punto.",
          "With two good cards it sings at once. The 3 is no bait: it could easily win the ronda and end the mano at 1 point.",
        ),
      },
    ],
  },
  {
    id: "campeon-cantos",
    tier: "champion",
    requires: ["campeon-cartas"],
    table: "1v1",
    title: l("Cuándo canta, paga o se va", "When it sings, accepts or leaves"),
    summary: l(
      "El farol de la última ronda, irse al mazo a tiempo, el envido como respuesta al truco y qué trucos querer.",
      "The last-ronda bluff, going to the mazo in time, envido as an answer to truco and which trucos to accept.",
    ),
    practice: { format: "pica_pica", mode: "strict", rival: "sheriff" },
    steps: [
      {
        kind: "info",
        title: l("La última ronda perdida: cantá", "A lost last ronda: sing"),
        body: l(
          `Tercera ronda, el rival ya jugó y su carta le gana a la tuya. Callado perdés 1 seguro. Es el farol puro del mapa, el **borde de abajo**: conviene si el rival no quiere más de $f^* = \\frac{1}{3}$ de las veces. El campeón lo canta el **${es(rates.lastBluff.share)}** de las veces, porque casi todos los bots se achican mucho más que eso. Sin este farol pierde ${lost("lastBluff").es} partidos de cada 100; sin ningún farol con cartas bajas, ${lost("bluff").es}: es la costumbre que más le rinde.`,
          `Third ronda, the rival has played and their card beats yours. Quiet, you lose 1 for sure. It is the map's pure bluff, the **bottom edge**: it pays if the rival refuses more than $f^* = \\frac{1}{3}$ of the time. The champion sings it **${en(rates.lastBluff.share)}** of the time, because almost every bot backs down far more than that. Without this bluff it loses ${lost("lastBluff").en} partidos out of 100; without any bluff on low cards, ${lost("bluff").en}: the habit it earns most from.`,
        ),
        stat: "singMap",
      },
      {
        kind: "choice",
        prompt: l(
          "Van una ronda cada uno y nadie cantó truco. En la tercera el rival tiró un 12. ¿Qué hace el campeón?",
          "One ronda each and nobody has sung truco. In the third the rival played a 12. What does the champion do?",
        ),
        hand: "5b",
        table: [["rival", "12c"]],
        options: [
          l("Tira el 5 y pierde 1", "Plays the 5 and loses 1"),
          l("Se va al mazo", "Goes to the mazo"),
          l("Canta truco", "Sings truco"),
        ],
        answer: 2,
        explain: l(
          "Canta truco: el rival tiene que decidir con un 12, que no es gran cosa. Si se achica, ganás 1 en vez de perderlo; si quiere, perdés 2 en vez de 1.",
          "It sings truco: the rival has to decide with a 12, which isn't much. If they back down you win 1 instead of losing it; if they accept, you lose 2 instead of 1.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Un rival quiso 8 de los últimos 10 trucos de este tipo. ¿Le cantás ese farol?",
          "A rival accepted 8 of the last 10 trucos of this kind. Do you try that bluff on them?",
        ),
        options: [
          l("Sí, siempre conviene", "Yes, it always pays"),
          l("No: se achica muy poco", "No: they seldom back down"),
        ],
        answer: 1,
        explain: l(
          `No quiere el 20 % de las veces, menos que $\\frac{1}{3}$: el farol vale $0{,}2 \\cdot 1 - 0{,}8 \\cdot 2 = -1{,}4$, peor que perder 1 callado. Acá podés jugar **mejor que el campeón**: al Calculador, que no quiere solo el ${es(rivals["odds2-pool-1"].refuses.share)}, le canta igual.`,
          `They refuse 20% of the time, less than $\\frac{1}{3}$: the bluff is worth $0.2 \\cdot 1 - 0.8 \\cdot 2 = -1.4$, worse than quietly losing 1. Here you can play **better than the champion**: it still bluffs the Calculator, who refuses only ${en(rivals["odds2-pool-1"].refuses.share)} of the time.`,
        ),
      },
      {
        kind: "info",
        title: l("Irse al mazo es una jugada", "Going to the mazo is a move"),
        body: l(
          `Siendo mano, con menos de 20 de tanto y nada más que cartas bajas, el campeón se va al mazo **sin jugar** el ${es(rates.foldsWeak.share)} de las veces. Pierde 1 punto. Si se queda, el rival puede cantarle envido y truco: no quererlos cuesta 1 y 1. Vale poco (${lost("mazo").es} partidos de cada 100), pero es gratis de aprender.`,
          `As mano, with a tanto under 20 and nothing but low cards, the champion goes to the mazo **without playing** ${en(rates.foldsWeak.share)} of the time. It loses 1 point. If it stays, the rival can sing envido and truco: refusing them costs 1 and 1. It isn't worth much (${lost("mazo").en} partidos out of 100), but it is free to learn.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Sos mano y nadie cantó nada. ¿Qué hace el campeón con esta mano?",
          "You are mano and nobody has sung. What does the champion do with this hand?",
        ),
        hand: "11e 5b 4o",
        options: [
          l("Tira el 11", "Plays the 11"),
          l("Se va al mazo", "Goes to the mazo"),
          l("Canta truco", "Sings truco"),
        ],
        answer: 1,
        explain: l(
          "Tiene 5 de tanto y un 11 como mejor carta: entrega 1 punto y se ahorra el envido y el truco del rival.",
          "It has a tanto of 5 and an 11 as its best card: it gives up 1 point and spares itself the rival's envido and truco.",
        ),
      },
      {
        kind: "info",
        title: l("Te cantan truco: primero el envido", "They sing truco: envido first"),
        body: l(
          `Si el envido sigue abierto, se puede contestar un truco con envido: **el envido está primero**. Con 24 o más de tanto, el campeón lo canta el ${es(rates.envidoFirstHigh.share)} de las veces; con menos de 20, también el ${es(rates.envidoFirstLow.share)}, de farol, porque quien cantó truco suele estar pensando en las cartas y no en el tanto. Contra los bots de la mesa vale ${lost("envidoFirst").es} partidos de cada 100.`,
          `If the envido is still open, you can answer a truco with envido: **the envido comes first**. With a tanto of 24 or more the champion sings it ${en(rates.envidoFirstHigh.share)} of the time; under 20, still ${en(rates.envidoFirstLow.share)}, as a bluff, because whoever sang truco is usually thinking of their cards, not their tanto. Against the table's bots it is worth ${lost("envidoFirst").en} partidos out of 100.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Van 12 a 9. El rival es mano y arranca cantando truco. ¿Qué contesta el campeón?",
          "It's 12 to 9. The rival is mano and starts by singing truco. What does the champion answer?",
        ),
        hand: "7c 4c 11e",
        options: [l("Quiero", "Quiero"), l("No quiero", "No quiero"), l("Envido", "Envido")],
        answer: 2,
        explain: l(
          "Envido con 31. El truco queda en espera y lo contesta después: aunque no lo quiera, ya jugó por los puntos donde es fuerte.",
          "Envido with 31. The truco waits and gets its answer later: even if it refuses, it has already played for the points where it is strong.",
        ),
      },
      {
        kind: "info",
        title: l("¿Qué trucos quiere?", "Which trucos does it accept?"),
        body: l(
          `Hace falta 25 % de chance, y la chance es contra **alguien que cantó**. El campeón quiere con dos cartas que peleen (un 3 y una figura alcanzan) y suele no querer con una sola y dos bajas. Los dos extremos son caros: querer solo con bravas le cuesta ${lost("pay").es} partidos de cada 100, y querer todo, ${lost("fold").es}.`,
          `It takes a 25% chance, and that is against **someone who sang**. The champion accepts with two cards that can fight (a 3 and a face card are enough) and usually refuses with only one and two low ones. Both extremes are expensive: accepting only with bravas costs it ${lost("pay").en} partidos out of 100, and accepting everything, ${lost("fold").en}.`,
        ),
        stat: "breakEven",
      },
      {
        kind: "choice",
        prompt: l(
          "Recién empieza el partido. Ya pasó el envido (no lo quisiste) y el rival, que es mano, canta truco. ¿Con cuál de estas manos quiere el campeón?",
          "The partido has just started. The envido is over (you refused it) and the rival, who is mano, sings truco. With which of these hands does the champion accept?",
        ),
        options: [
          l("3 de oros, 5 de bastos, 4 de copas", "3 de oros, 5 de bastos, 4 de copas"),
          l("3 de oros, 12 de bastos, 4 de copas", "3 de oros, 12 de bastos, 4 de copas"),
          l("Con las dos", "With both"),
        ],
        answer: 1,
        explain: l(
          "El 12 hace la diferencia: hay que ganar dos rondas, y con un 3 solo casi nunca se llega. Todavía no sabe nada de este rival; en el próximo nivel, eso cambia la respuesta.",
          "The 12 makes the difference: you have to win two rondas, and a lone 3 seldom gets there. It doesn't know this rival yet; in the next level, that changes the answer.",
        ),
      },
      {
        kind: "info",
        title: l("El envido según el lugar", "The envido, by seat"),
        body: l(
          `De **pie** con 27 o más y nada cantado, sube directo a **real envido** el ${es(rates.realAsPie.share)} de las veces: el rival ya pasó, y no querer cuesta lo mismo, 1. De **mano** con 31 o más, se calla el ${es(rates.waitsAsMano.share)} de las veces: espera a que cante el rival para subirle. Probá en el gráfico cuánto tanto hace falta en cada lugar.`,
          `As **pie** with 27 or more and nothing sung, it goes straight to **real envido** ${en(rates.realAsPie.share)} of the time: the rival has already passed, and refusing costs the same, 1. As **mano** with 31 or more, it keeps quiet ${en(rates.waitsAsMano.share)} of the time: it waits for the rival to sing, to raise them. Try on the chart how much tanto each seat needs.`,
        ),
        stat: "envidoOdds",
      },
      {
        kind: "choice",
        prompt: l(
          "Recién empieza el partido. El rival abrió con un 10 sin cantar. ¿Qué canta el campeón?",
          "The partido has just started. The rival opened with a 10 and sang nothing. What does the champion sing?",
        ),
        hand: "6b 1b 12c",
        table: [["rival", "10e"]],
        options: [
          l("Nada, juega", "Nothing, it plays"),
          l("Envido", "Envido"),
          l("Real envido", "Real envido"),
        ],
        answer: 2,
        explain: l(
          "Real envido con 27: el rival no cantó, así que es menos probable que tenga mucho. Si quiere, son 3 puntos en vez de 2; si no, 1 igual.",
          "Real envido with 27: the rival didn't sing, so a high tanto is less likely. If they accept it is 3 points instead of 2; if not, still 1.",
        ),
      },
    ],
  },
  {
    id: "campeon-rival",
    tier: "champion",
    requires: ["campeon-cantos"],
    table: "1v1",
    title: l("Leer al rival como el campeón", "Reading the rival like the champion"),
    summary: l(
      "La misma mano contra rivales distintos: a quién mentirle, a quién pagarle y qué dejar de hacer contra uno fuerte.",
      "The same hand against different rivals: who to bluff, who to call and what to stop doing against a strong one.",
    ),
    practice: { format: "pica_pica", mode: "strict", rival: "mentiroso" },
    steps: [
      {
        kind: "info",
        title: l("La misma mano, otro rival", "The same hand, another rival"),
        body: l(
          `El campeón se acuerda de lo que hizo el rival en el partido: cuánto canta, cuánto se achica, con qué cartas cantó. Sin esa memoria pierde ${lost("memory").es} partidos de cada 100. A la izquierda, cada cuánto se achica cada bot ante el farol de la última ronda; a la derecha, cada cuánto le quiere el campeón un truco con **una** carta buena y ninguna brava.`,
          `The champion remembers what the rival did in the partido: how much they sing, how much they back down, which cards they sang with. Without that memory it loses ${lost("memory").en} partidos out of 100. On the left, how often each bot backs down from the last-ronda bluff; on the right, how often the champion accepts its truco with **one** good card and no brava.`,
        ),
        stat: "rivals",
      },
      {
        kind: "choice",
        prompt: l(
          "Con un 3 y dos cartas bajas te cantan truco. ¿A quién le quiere más seguido el campeón?",
          "With a 3 and two low cards you are sung truco. Whose truco does the champion accept more often?",
        ),
        options: [
          l("Al Mentiroso, que canta con cualquier cosa", "The Bluffer's, who sings with anything"),
          l(
            "Al Calculador, que canta cuando le conviene",
            "The Calculator's, who sings when it pays",
          ),
          l("A los dos igual: las cartas son las mismas", "Both the same: the cards are the same"),
        ],
        answer: 0,
        explain: l(
          `Con una carta buena le quiere el ${es(rivals.mentiroso.pays.share)} al Mentiroso y el ${es(rivals["odds2-pool-1"].pays.share)} al Calculador. La cuenta es la misma (hace falta 25 %); lo que cambia es $p$, porque el Mentiroso canta con manos mucho peores.`,
          `With one good card it accepts ${en(rivals.mentiroso.pays.share)} from the Bluffer and ${en(rivals["odds2-pool-1"].pays.share)} from the Calculator. The sum is the same (you need 25%); what changes is $p$, because the Bluffer sings with much worse hands.`,
        ),
      },
      {
        kind: "info",
        title: l("Dos preguntas por rival", "Two questions per rival"),
        body: l(
          "No hace falta la memoria de una máquina. Llevá dos cuentas en la cabeza. **¿Se achica?** Si no quiere más de 1 de cada 3 trucos, faroleale. **¿Miente?** Si lo viste cantar con nada, pagale con menos. Son los dos ejes del mapa del farol: la primera mueve $f$; la segunda, $p$. Con dos o tres manos vistas todavía es una sospecha; con diez, ya es un dato.",
          "You don't need a machine's memory. Keep two counts in your head. **Do they back down?** If they refuse more than 1 truco in 3, bluff them. **Do they lie?** If you saw them sing with nothing, call them with less. They are the two axes of the bluff's map: the first moves $f$; the second, $p$. After two or three manos it is still a hunch; after ten, it is evidence.",
        ),
        stat: "singMap",
      },
      {
        kind: "choice",
        prompt: l(
          "En este partido el rival no quiso 6 de tus 10 trucos. Tu mano no gana. ¿Qué hacés?",
          "In this partido the rival refused 6 of your 10 trucos. Your hand can't win. What do you do?",
        ),
        options: [l("Cantar truco", "Sing truco"), l("Callar", "Stay quiet")],
        answer: 0,
        explain: l(
          "$f = 0{,}6$ está bien arriba de $\\frac{1}{3}$: el farol vale $0{,}6 \\cdot 1 - 0{,}4 \\cdot 2 = -0{,}2$ contra $-1$ callado. Casi un punto entero de diferencia, sin una sola carta.",
          "$f = 0.6$ is well above $\\frac{1}{3}$: the bluff is worth $0.6 \\cdot 1 - 0.4 \\cdot 2 = -0.2$ against $-1$ for staying quiet. Almost a whole point's difference, without a single card.",
        ),
      },
      {
        kind: "info",
        title: l("Lo que no sirve contra uno fuerte", "What fails against a strong one"),
        body: l(
          `En el gráfico, pasá de **bots de la mesa** a **bots más fuertes**. Tres costumbres cambian de signo: el real envido directo, el envido de respuesta al truco y no querer con mano floja. Contra los fuertes le iría mejor sin ellas: son **explotaciones**, ganan porque estos rivales se achican o cantan honesto. En cambio, el farol con cartas bajas vale más todavía (${lost("bluff", "strong").es}).`,
          `On the chart, switch from **the table's bots** to **stronger bots**. Three habits change sign: the straight real envido, the envido as an answer to truco and refusing with a weak hand. Against strong rivals it would do better without them: they are **exploits**, and win because these rivals back down or sing honestly. Bluffing on low cards, though, is worth even more (${lost("bluff", "strong").en}).`,
        ),
        stat: "habits",
      },
      {
        kind: "choice",
        prompt: l(
          "Jugás contra alguien muy bueno, que quiere bien y miente bien. ¿Qué costumbre del campeón dejás de copiar?",
          "You play someone very good, who accepts well and lies well. Which of the champion's habits do you stop copying?",
        ),
        options: [
          l("Farolear con cartas bajas", "Bluffing with low cards"),
          l("Guardar la brava al abrir", "Keeping the brava back when opening"),
          l("El real envido directo con 27", "The straight real envido with 27"),
        ],
        answer: 2,
        explain: l(
          `Contra los bots fuertes, cantar envido en vez de real le hace ganar ${lost("real", "strong").es} partidos **más** de cada 100: quieren cuando tienen, y el real les paga 3. Las otras dos valen más contra ellos que contra los de la mesa.`,
          `Against the strong bots, singing envido instead of real wins it ${lost("real", "strong").en} **more** partidos out of 100: they accept when they have it, and the real pays them 3. The other two are worth more against them than against the table's.`,
        ),
      },
      {
        kind: "info",
        title: l("El plan para la próxima mesa", "The plan for your next table"),
        body: l(
          "**1.** Con brava, abrí con otra.  \n**2.** Con una sola buena, salí con ella.  \n**3.** Ganá la primera con la más barata.  \n**4.** Primera ganada y brava en mano: callá si la otra es baja.  \n**5.** Última ronda perdida: truco, si el rival se achica.  \n**6.** Te cantan truco con el envido abierto: mirá tu tanto primero.  \n**7.** Mano, sin tanto y sin cartas: mazo.  \n**8.** Contá cuánto se achica y cuánto miente, y corregí todo lo anterior.",
          "**1.** With a brava, open with another card.  \n**2.** With a single good card, lead it.  \n**3.** Win the first with the cheapest.  \n**4.** First ronda won and a brava in hand: keep quiet if the other card is low.  \n**5.** Last ronda lost: truco, if the rival backs down.  \n**6.** Sung truco with the envido open: look at your tanto first.  \n**7.** Mano, no tanto and no cards: mazo.  \n**8.** Count how much they back down and how much they lie, and correct everything above.",
        ),
      },
    ],
  },
];
