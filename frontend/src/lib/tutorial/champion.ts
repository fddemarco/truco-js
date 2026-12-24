/**
 * The champion's tier: what the strongest bot (`CHAMPION` in `bots/roster.ts`) does to beat the
 * others, one against one in strict mode. What it does and what each habit is worth come from
 * the lab (`./habits`). `champion.test.ts` plays the bot itself in the position of every
 * question and checks that it makes the move the lesson gives as right.
 */
import { HABITS } from "./habits";
import type { Level, Text } from "./levels";

const l = (es: string, en: string): Text => ({ es, en });

/** A share as each language writes it, inside the text: 94 %, 94%. */
const es = (share: number) => `${Math.round(share * 100)} %`;
const en = (share: number) => `${Math.round(share * 100)}%`;
const { rates, rivals, wins } = HABITS;
/** TeX without doubled backslashes. Never write `${` inside: it would interpolate. */
const tex = String.raw;
/** An assisted practice game against one of the table's bots. */
const against = (rival: string) => ({ format: "pica_pica", mode: "strict", rival }) as const;

export const CHAMPION_LEVELS: Level[] = [
  {
    id: "campeon-cartas",
    tier: "champion",
    card: "12o",
    title: l("Con qué abrir", "What to open with"),
    summary: l("Qué carta juega el bot más fuerte.", "Which card the strongest bot plays."),
    practice: against("zorro"),
    steps: [
      {
        kind: "info",
        title: l("Muchas ventajas chicas", "Many small edges"),
        body: l(
          `Mano a mano, el Campeón les gana el **${Math.round(wins.table)} %** de los partidos a los otros bots de la mesa. Cada barra es lo que pierde si le sacamos una costumbre.`,
          `One against one, the Champion wins **${Math.round(wins.table)}%** of partidos against the table's other bots. Each bar is what it loses without one of its habits.`,
        ),
        stat: "habits",
      },
      {
        kind: "info",
        title: l("Con una brava, abrí con otra", "With a brava, open with another"),
        body: l(
          `Cuando es mano y tiene una brava, el ${es(rates.hidesBrava.share)} de las veces abre con otra carta. La brava queda guardada y el rival no sabe que está.`,
          `When it is mano and has a brava, it opens with another card ${en(rates.hidesBrava.share)} of the time. The brava stays back and the rival doesn't know about it.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Sos mano y nadie cantó. ¿Con qué abre el Campeón?",
          "You are mano and nobody has sung. What does the Champion open with?",
        ),
        hand: "1e 12b 5o",
        cardOptions: "1e 12b 5o",
        answer: 2,
        explain: l(
          "Con el 5. El ancho gana en cualquier ronda: no hay apuro por mostrarlo.",
          "The 5. The ancho wins in any ronda: there is no hurry to show it.",
        ),
      },
      {
        kind: "info",
        title: l("Con una sola buena, salí con ella", "With a single good card, lead it"),
        body: l(
          `Con una carta buena y dos bajas abre con la buena (${es(rates.leadsOnlyCard.share)}). Pero con un 2 o un 3 y dos figuras abre con una **figura** (${es(rates.leadsMiddle.share)}), y se guarda la mejor.`,
          `With one good card and two low ones it leads the good one (${en(rates.leadsOnlyCard.share)}). But with a 2 or a 3 and two figuras it leads a **figura** (${en(rates.leadsMiddle.share)}), and keeps the best.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Sos mano y nadie cantó. ¿Con qué abre el Campeón?",
          "You are mano and nobody has sung. What does the Champion open with?",
        ),
        hand: "3e 12b 11o",
        cardOptions: "3e 12b 11o",
        answer: 1,
        explain: l(
          "Con el 12, que ya puede ganar la ronda. El 3 queda para la segunda.",
          "The 12, which can already win the ronda. The 3 is left for the second.",
        ),
      },
      {
        kind: "info",
        title: l("Segundo, ganá o empatá", "Playing second, win or tie"),
        body: l(
          `Si puede ganar la primera, la gana con la más barata que alcance (${es(rates.cheapestWinner.share)}). La excepción: con una brava y otra carta que empata, elige la **parda** (${es(rates.tiesWithBrava.share)}).`,
          `If it can win the first, it does so with the cheapest card that is enough (${en(rates.cheapestWinner.share)}). The exception: with a brava and another card that ties, it takes the **parda** (${en(rates.tiesWithBrava.share)}).`,
        ),
      },
      {
        kind: "choice",
        prompt: l("¿Qué contesta el Campeón?", "What does the Champion answer with?"),
        hand: "1e 11c 4b",
        table: [["rival", "12o"]],
        cardOptions: "1e 11c 4b",
        answer: 0,
        explain: l(
          "Con el ancho, la única que le gana al 12. Si regala la primera, tiene que ganar las otras dos.",
          "The ancho, the only one that beats the 12. If it gives away the first, it has to win the other two.",
        ),
      },
      {
        kind: "choice",
        prompt: l("¿Y contra este 3?", "And against this 3?"),
        hand: "7e 3c 5o",
        table: [["rival", "3o"]],
        cardOptions: "7e 3c 5o",
        answer: 1,
        explain: l(
          "Empata con el 3. La segunda ronda decide la mano, y ahí tiene el 7 de espadas.",
          "It ties with the 3. The second ronda decides the mano, and there it has the 7 de espadas.",
        ),
      },
      {
        kind: "info",
        title: l("Con la primera ganada", "With the first one won"),
        body: l(
          `Le quedan una brava y otra carta. Si la otra es baja, la tira callado (${es(rates.baits.share)}) y deja el truco para después. Si también es buena, canta enseguida (${es(rates.singsTwoGood.share)}).`,
          `It has a brava and another card left. If the other is low, it plays it quietly (${en(rates.baits.share)}) and leaves the truco for later. If it is good too, it sings at once (${en(rates.singsTwoGood.share)}).`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ganaste la primera con un 3. ¿Qué hace el Campeón?",
          "You won the first with a 3. What does the Champion do?",
        ),
        hand: "1e 4b",
        options: [
          l("Tira el 4, callado", "Plays the 4, quietly"),
          l("Tira el ancho", "Plays the ancho"),
          l("Canta truco", "Sings truco"),
        ],
        answer: 0,
        explain: l(
          "Con el ancho la mano ya es suya. Falta ver cuántos puntos vale, y para eso conviene que el rival gane la segunda.",
          "With the ancho the mano is already its own. What is left is how many points it is worth, and letting the rival win the second helps.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ganaste la primera con un 12. ¿Qué hace el Campeón?",
          "You won the first with a 12. What does the Champion do?",
        ),
        hand: "1b 3o",
        options: [
          l("Tira el 3, callado", "Plays the 3, quietly"),
          l("Tira el ancho", "Plays the ancho"),
          l("Canta truco", "Sings truco"),
        ],
        answer: 2,
        explain: l(
          "Con dos cartas buenas canta ya. Si tira el 3, es fácil que gane la ronda y la mano termine en 1 punto.",
          "With two good cards it sings at once. The 3 could easily win the ronda and end the mano at 1 point.",
        ),
      },
    ],
  },
  {
    id: "campeon-cantos",
    tier: "champion",
    card: "12b",
    title: l("Cuándo cantar", "When to sing"),
    summary: l("Cuándo canta, cuándo quiere y cuándo se va.", "When it sings, accepts and leaves."),
    practice: against("sheriff"),
    steps: [
      {
        kind: "info",
        title: l("La última, perdida", "The last one, lost"),
        body: l(
          `Tercera ronda: el rival ya tiró y te gana. Callado perdés 1 seguro. El Campeón canta truco igual, el **${es(rates.lastBluff.share)}** de las veces.`,
          `Third ronda: the rival has played and beats you. Quiet, you lose 1 for sure. The Champion sings truco anyway, **${en(rates.lastBluff.share)}** of the time.`,
        ),
        stat: "bluff",
      },
      {
        kind: "choice",
        prompt: l(
          "Van una ronda cada uno y nadie cantó truco. ¿Qué hace el Campeón?",
          "One ronda each and nobody has sung truco. What does the Champion do?",
        ),
        hand: "5b",
        table: [["rival", "12c"]],
        options: [
          l("Tira el 5", "Plays the 5"),
          l("Se va al mazo", "Goes to the mazo"),
          l("Canta truco", "Sings truco"),
        ],
        answer: 2,
        explain: l(
          "Si el rival se achica, gana 1 en vez de perderlo. Si quiere, pierde 2 en vez de 1.",
          "If the rival backs down, it wins 1 instead of losing it. If they accept, it loses 2 instead of 1.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Este rival quiso 8 de los últimos 10 trucos. ¿Le hacés ese farol?",
          "This rival accepted 8 of the last 10 trucos. Do you try that bluff on them?",
        ),
        options: [l("Sí", "Yes"), l("No", "No")],
        answer: 1,
        explain: l(
          "Se achica una de cada cinco veces, y hace falta una de cada tres.",
          "They back down one time in five, and it takes one in three.",
        ),
      },
      {
        kind: "info",
        title: l("Irse a tiempo", "Leaving in time"),
        body: l(
          `Siendo mano, con menos de 20 de tanto y solo cartas bajas, se va al mazo **sin jugar** (${es(rates.foldsWeak.share)}). Pierde 1 punto y se ahorra los cantos del rival.`,
          `As mano, with a tanto under 20 and only low cards, it goes to the mazo **without playing** (${en(rates.foldsWeak.share)}). It loses 1 point and avoids the rival's cantos.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Sos mano y nadie cantó. ¿Qué hace el Campeón?",
          "You are mano and nobody has sung. What does the Champion do?",
        ),
        hand: "11e 5b 4o",
        options: [
          l("Tira el 11", "Plays the 11"),
          l("Se va al mazo", "Goes to the mazo"),
          l("Canta truco", "Sings truco"),
        ],
        answer: 1,
        explain: l(
          "Tiene 5 de tanto y nada para las rondas. Entrega 1 punto y listo.",
          "It has a tanto of 5 and nothing for the rondas. It gives up 1 point and moves on.",
        ),
      },
      {
        kind: "info",
        title: l("Contestar el truco con envido", "Answering truco with envido"),
        body: l(
          `Si le cantan truco y el envido sigue abierto, con 24 o más contesta **envido** casi siempre (${es(rates.envidoFirstHigh.share)}). Con menos de 20 también lo hace seguido (${es(rates.envidoFirstLow.share)}), de farol.`,
          `If it is sung truco and the envido is still open, with 24 or more it nearly always answers **envido** (${en(rates.envidoFirstHigh.share)}). Under 20 it often does too (${en(rates.envidoFirstLow.share)}), as a bluff.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Van 12 a 9. El rival es mano y arranca cantando truco. ¿Qué contesta el Campeón?",
          "It's 12 to 9. The rival is mano and starts by singing truco. What does the Champion answer?",
        ),
        hand: "7c 4c 11e",
        options: [l("Quiero", "Quiero"), l("No quiero", "No quiero"), l("Envido", "Envido")],
        answer: 2,
        explain: l(
          "Tiene 31. Juega primero por el envido, y al truco le contesta después.",
          "It has 31. It plays for the envido first, and answers the truco afterwards.",
        ),
      },
      {
        kind: "info",
        title: l("Qué trucos quiere", "Which trucos it accepts"),
        body: l(
          "En la primera ronda quiere si tiene **dos cartas** para pelear: un 3 y una figura alcanzan. Con una sola carta buena, depende de quién le canta.",
          "In the first ronda it accepts with **two cards** that can fight: a 3 and a figura are enough. With a single good card, it depends on who is singing.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Empieza el partido. No quisiste el envido y ahora te cantan truco. ¿Con qué mano quiere el Campeón?",
          "The partido is starting. You refused the envido and now you are sung truco. With which hand does the Champion accept?",
        ),
        options: [
          l("3 de oros, 5 de bastos, 4 de copas", "3 de oros, 5 de bastos, 4 de copas"),
          l("3 de oros, 12 de bastos, 4 de copas", "3 de oros, 12 de bastos, 4 de copas"),
          l("Con las dos", "With both"),
        ],
        answer: 1,
        explain: l(
          "Hay que ganar dos rondas. El 3 puede ganar una, y el 12 es el que da la segunda chance.",
          "It takes two rondas. The 3 can win one, and the 12 is what gives a second chance.",
        ),
      },
      {
        kind: "info",
        title: l("El envido, según el lugar", "The envido, by seat"),
        body: l(
          `De pie, con 27 o más y sin cantos, va directo al **real envido** (${es(rates.realAsPie.share)}). De mano, con 31 o más, muchas veces se calla y deja que cante el rival (${es(rates.waitsAsMano.share)}).`,
          `As pie, with 27 or more and nothing sung, it goes straight to **real envido** (${en(rates.realAsPie.share)}). As mano, with 31 or more, it often keeps quiet and lets the rival sing (${en(rates.waitsAsMano.share)}).`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Empieza el partido. El rival abrió con un 10 sin cantar. ¿Qué hace el Campeón?",
          "The partido is starting. The rival opened with a 10 and sang nothing. What does the Champion do?",
        ),
        hand: "6b 1b 12c",
        table: [["rival", "10e"]],
        options: [
          l("Juega callado", "Plays quietly"),
          l("Canta envido", "Sings envido"),
          l("Canta real envido", "Sings real envido"),
        ],
        answer: 2,
        explain: l(
          "Tiene 27 y el rival no cantó. No querido paga 1 igual que el envido; querido, 3 en vez de 2.",
          "It has 27 and the rival didn't sing. Refused, it pays 1 like the envido; accepted, 3 instead of 2.",
        ),
      },
    ],
  },
  {
    id: "campeon-rival",
    tier: "champion",
    card: "12c",
    title: l("Leer al rival", "Reading the rival"),
    summary: l("A quién mentirle y a quién pagarle.", "Who to bluff and who to call."),
    practice: against("mentiroso"),
    steps: [
      {
        kind: "info",
        title: l("La misma mano, otro rival", "The same hand, another rival"),
        body: l(
          "El Campeón se acuerda de cómo juega cada rival en el partido. A los que cantan con cualquier cosa les quiere el truco mucho más seguido.",
          "The Champion remembers how each rival plays during the partido. It accepts far more trucos from those who sing with anything.",
        ),
        stat: "rivals",
      },
      {
        kind: "choice",
        prompt: l(
          "Tenés un 3 y dos cartas bajas, y te cantan truco. ¿A quién le quiere más seguido el Campeón?",
          "You have a 3 and two low cards, and are sung truco. Whose truco does the Champion accept more often?",
        ),
        options: [
          l("Al Mentiroso", "The Bluffer's"),
          l("Al Calculador", "The Calculator's"),
          l("A los dos igual", "Both the same"),
        ],
        answer: 0,
        explain: l(
          `Con una sola carta buena le quiere el ${es(rivals.mentiroso.pays.share)} al Mentiroso y el ${es(rivals["odds2-pool-1"].pays.share)} al Calculador.`,
          `With a single good card it accepts ${en(rivals.mentiroso.pays.share)} from the Bluffer and ${en(rivals["odds2-pool-1"].pays.share)} from the Calculator.`,
        ),
      },
      {
        kind: "info",
        title: l("Dos preguntas por rival", "Two questions per rival"),
        body: l(
          "**¿Se achica?** Si no quiere más de uno de cada tres trucos, faroleale. **¿Miente?** Si lo viste cantar sin nada, querele con menos cartas.",
          "**Do they back down?** If they refuse more than one truco in three, bluff them. **Do they lie?** If you saw them sing with nothing, accept with less.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival no quiso 6 de tus 10 trucos. Tu mano no gana. ¿Qué hacés?",
          "The rival refused 6 of your 10 trucos. Your hand can't win. What do you do?",
        ),
        options: [l("Cantar truco", "Sing truco"), l("Callar", "Stay quiet")],
        answer: 0,
        explain: l(
          tex`Se achica mucho más que una de cada tres. El farol vale $0{,}6 \cdot 1 - 0{,}4 \cdot 2 = -0{,}2$; callar, $-1$.`,
          tex`They back down far more than one time in three. The bluff is worth $0.6 \cdot 1 - 0.4 \cdot 2 = -0.2$; staying quiet, $-1$.`,
        ),
      },
      {
        kind: "info",
        title: l("Contra uno bueno", "Against a good one"),
        body: l(
          "Contra bots más fuertes, tres de sus costumbres pierden partidos en vez de ganarlos. Sirven contra rivales flojos: contra uno bueno, dejalas.",
          "Against stronger bots, three of its habits lose partidos instead of winning them. They work on weak rivals: drop them against a good one.",
        ),
        stat: "habitsStrong",
      },
      {
        kind: "choice",
        prompt: l(
          "Jugás contra alguien muy bueno. ¿Qué costumbre del Campeón dejás de copiar?",
          "You play someone very good. Which of the Champion's habits do you stop copying?",
        ),
        options: [
          l("Farolear con cartas bajas", "Bluffing with low cards"),
          l("Guardar la brava al abrir", "Keeping the brava back when opening"),
          l("Ir directo al real envido", "Going straight to real envido"),
        ],
        answer: 2,
        explain: l(
          "Las otras dos rinden todavía más contra los fuertes. El real envido, no.",
          "The other two are worth even more against strong rivals. The real envido isn't.",
        ),
      },
      {
        kind: "info",
        title: l("Para llevarte a la mesa", "To take to the table"),
        body: l(
          "**1.** Con una brava, abrí con otra.  \n**2.** Con una sola buena, salí con ella.  \n**3.** Ganá la primera con la más barata.  \n**4.** Antes de contestar un truco, mirá tu tanto.  \n**5.** Última perdida: truco, si el rival se achica.",
          "**1.** With a brava, open with another card.  \n**2.** With a single good card, lead it.  \n**3.** Win the first with the cheapest.  \n**4.** Before answering a truco, look at your tanto.  \n**5.** Last one lost: truco, if the rival backs down.",
        ),
      },
    ],
  },
];
