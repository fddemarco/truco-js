/**
 * The advanced tier: Bayes on a canto, the score, and the bluff's equilibrium, each formula
 * beside what it decides. Every number a question asks for is recomputed from `./truco` in
 * `advanced.test.ts`.
 */
import type { Level, Text } from "./levels";

const l = (es: string, en: string): Text => ({ es, en });
/** TeX without doubled backslashes. Never write `${` inside: it would interpolate. */
const tex = String.raw;
/** A percentage as each language writes it. */
const pct = (es: string): Text => ({ es: `${es} %`, en: `${es.replace(",", ".")}%` });
const practice = { format: "pica_pica", mode: "strict" } as const;

export const ADVANCED: Level[] = [
  {
    id: "probabilidad",
    tier: "advanced",
    card: "5o",
    title: l("Leer un canto", "Reading a canto"),
    summary: l("Qué tanto tiene el que te canta.", "What tanto the one singing has."),
    practice,
    steps: [
      {
        kind: "info",
        title: l("Tus cartas también cuentan", "Your own cards count too"),
        body: l(
          "Lo que tenés vos no lo tiene el rival. Para llegar a 33 necesita el 7 y el 6 de un palo: cada 7 en tu mano le cierra uno.",
          "What you hold, the rival can't. To reach 33 they need the 7 and the 6 of a suit: each 7 in your hand closes one.",
        ),
        cards: "7e 7o 7c",
      },
      {
        kind: "choice",
        prompt: l(
          "¿Con qué mano es menos probable que el rival tenga 33?",
          "With which hand is the rival least likely to hold 33?",
        ),
        options: [
          l("7 y 6 de espadas, 4 de oros", "7 and 6 de espadas, 4 de oros"),
          l("7 de espadas, 7 de oros, 7 de copas", "7 de espadas, 7 de oros, 7 de copas"),
          l("12, 11 y 10 de espadas", "12, 11 and 10 de espadas"),
        ],
        answer: 1,
        explain: l(
          "Con tres sietes queda un solo palo para el 33. Con la primera mano quedan tres, y con las figuras, los cuatro.",
          "Three 7s leave a single suit for 33. The first hand leaves three, and the figuras leave all four.",
        ),
      },
      {
        // 11.6
        kind: "info",
        title: l("Ser mano vale puntos", "Being mano is worth points"),
        body: l(
          "Los empates son del mano. Con este 27, contra una mano cualquiera, ganás el **84 %** de las veces siendo mano y el **75 %** siendo pie.",
          "Ties go to the mano. With this 27, against any hand, you win **84%** of the time as mano and **75%** as pie.",
        ),
        cards: "5o 2o 4b",
      },
      {
        kind: "choice",
        prompt: l(
          "Tenés 33 y sos pie. ¿Qué chance hay de que ganes el envido contra una mano cualquiera?",
          "You hold 33 and you are pie. What is your chance of winning the envido against any hand?",
        ),
        hand: "7e 6e 4o",
        options: [pct("100"), pct("98,6"), pct("95,1")],
        answer: 1,
        explain: l(
          "Solo perdés contra otro 33, que puede salir en los tres palos que quedan. Siendo mano ganarías siempre.",
          "You only lose to another 33, which can come in the three suits left. As mano you would always win.",
        ),
      },
      {
        kind: "info",
        title: l("El que canta, algo tiene", "Whoever sings has something"),
        body: l(
          tex`Después de un canto, el rival ya no tiene una mano cualquiera. La **regla de Bayes** corrige la chance de cada tanto $t$ después del canto $c$: $$P(t \mid c) = \frac{P(c \mid t)\,P(t)}{\sum_s P(c \mid s)\,P(s)}.$$`,
          tex`After a canto, the rival no longer holds just any hand. **Bayes' rule** corrects the chance of each tanto $t$ after the canto $c$: $$P(t \mid c) = \frac{P(c \mid t)\,P(t)}{\sum_s P(c \mid s)\,P(s)}.$$`,
        ),
      },
      {
        kind: "info",
        title: l("Lo que cuesta un canto", "What a canto costs you"),
        body: l(
          "La distancia entre las dos curvas es lo que perdés de chance cuando te cantan. Subí los faroles del rival: cuanto más miente, más vale tu tanto.",
          "The gap between the curves is the chance you lose when they sing. Raise the rival's bluffs: the more they lie, the more your tanto is worth.",
        ),
        stat: "envidoOdds",
      },
      {
        kind: "choice",
        prompt: l(
          "Este rival solo canta envido con 30 o más, y te canta. Sos mano. ¿Qué chance tenés?",
          "This rival only sings envido with 30 or more, and sings it. You are mano. What is your chance?",
        ),
        hand: "7o 2o 1c",
        options: [pct("0"), pct("45"), pct("64")],
        answer: 0,
        explain: l(
          "Tenés 29. Contra una mano cualquiera ganarías el 91 % de las veces; contra este canto, nunca.",
          "You have 29. Against any hand you would win 91% of the time; against this canto, never.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival ganó el envido con 33. ¿Qué chance hay de que tenga el 7 de oros?",
          "The rival won the envido with 33. What is the chance they hold the 7 de oros?",
        ),
        hand: "7e 4b 12c",
        options: [pct("10"), pct("35"), pct("50")],
        answer: 1,
        explain: l(
          tex`Las espadas las bloqueás vos. Quedan $105$ manos con 33, y el 7 de oros está en $37$: $\frac{37}{105}$. Un tanto cantado también te dice qué cartas vienen.`,
          tex`You block espadas. That leaves $105$ hands with 33, and the 7 de oros is in $37$ of them: $\frac{37}{105}$. A declared tanto also tells you which cards are coming.`,
        ),
      },
    ],
  },
  {
    id: "valor",
    tier: "advanced",
    card: "10o",
    title: l("El tanteador", "The score"),
    summary: l("La misma mano cambia con los puntos.", "The same hand changes with the score."),
    practice,
    steps: [
      {
        kind: "info",
        title: l("Puntos no son partidos", "Points aren't partidos"),
        body: l(
          "Al final lo que cuenta es ganar el partido. Cerca de 30, un punto regalado puede ser el último. Movete por el gráfico y mirá cómo cambia lo que hace falta para querer.",
          "In the end, what counts is winning the partido. Near 30, a point given away can be the last one. Move along the chart and watch what you need to accept.",
        ),
        stat: "score",
      },
      {
        kind: "info",
        title: l("La cuenta", "The sum"),
        body: l(
          tex`Sea $W$ tu chance de ganar el partido: $W_+$ si ganás el canto, $W_-$ si lo perdés y $W_{nq}$ si no querés. Querer conviene desde $$p^* = \frac{W_{nq} - W_-}{W_+ - W_-}.$$`,
          tex`Let $W$ be your chance of winning the partido: $W_+$ if you win the canto, $W_-$ if you lose it and $W_{nq}$ if you refuse. Accepting pays from $$p^* = \frac{W_{nq} - W_-}{W_+ - W_-}.$$`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Vas 20 a 29 y te cantan truco. ¿Desde qué chance de ganar la mano conviene querer?",
          "You trail 20 to 29 and are sung truco. From what chance of winning the mano does accepting pay?",
        ),
        options: [pct("0"), pct("25"), pct("50")],
        answer: 0,
        explain: l(
          "Con un no quiero, el rival suma 1 y llega a 30. Ya no tenés nada que cuidar: querés siempre.",
          "With a no quiero the rival gets 1 and reaches 30. You have nothing left to protect: always accept.",
        ),
      },
      {
        // 11.9
        kind: "info",
        title: l("La falta, con los dos en malas", "The falta, both in malas"),
        body: l(
          tex`Querida, define el partido: $W_+ = 1$ y $W_- = 0$. Queda $p^* = W_{nq}$: querela si tu chance en el envido es mayor que la de ganar el partido después de achicarte.`,
          tex`Accepted, it decides the partido: $W_+ = 1$ and $W_- = 0$. That leaves $p^* = W_{nq}$: accept if your chance in the envido is greater than that of winning the partido after backing down.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Vas 5 a 14. Cantaste envido y te contestan falta envido. Si no querés quedan 5 a 16, y ahí ganarías el 8 % de los partidos. ¿Desde qué chance de ganar el envido conviene querer?",
          "You trail 5 to 14. You sang envido and are answered falta envido. Refusing makes it 5 to 16, from where you would win 8% of partidos. From what chance of winning the envido does accepting pay?",
        ),
        options: [pct("8"), pct("46"), pct("50")],
        answer: 0,
        explain: l(
          "Querer te da el partido con la misma chance que tengas en el envido. Alcanza con que supere ese 8 %.",
          "Accepting wins you the partido with whatever chance you have in the envido. It only has to beat that 8%.",
        ),
      },
      {
        kind: "info",
        title: l("Adelante, cuidá; atrás, arriesgá", "Ahead, be careful; behind, take risks"),
        body: l(
          "Si vas ganando por mucho, te sirven las manos chicas. Si vas perdiendo por mucho, te sirven las apuestas grandes: necesitás que la suerte pese más.",
          "Far ahead, small manos suit you. Far behind, big bets do: you need luck to weigh more.",
        ),
      },
      {
        // 12.1
        kind: "info",
        title: l("Querer te deja subir", "Accepting lets you raise"),
        body: l(
          "El que quiere el truco se guarda el **retruco** para más tarde, cuando se vieron más cartas. Por eso conviene quererlo con un poco menos de lo que da la cuenta.",
          "Whoever accepts the truco keeps the **retruco** for later, once more cards are out. That is why accepting pays with a little less than the sum says.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "La cuenta pide 25 % para querer un truco. ¿Por qué puede alcanzar con un poco menos?",
          "The sum asks for 25% to accept a truco. Why can a little less be enough?",
        ),
        options: [
          l("Porque te quedás con el retruco", "Because you keep the retruco"),
          l("Porque el mano gana las pardas", "Because the mano wins pardas"),
          l("Porque no querer es gratis", "Because refusing is free"),
        ],
        answer: 0,
        explain: l(
          "Poder subir solo suma: lo usás cuando te conviene.",
          "Being able to raise can only help: you use it when it suits you.",
        ),
      },
    ],
  },
  {
    id: "equilibrio",
    tier: "advanced",
    card: "2c",
    title: l("El equilibrio", "The equilibrium"),
    summary: l("Cuánto farolear para que no te lean.", "How much to bluff so nobody reads you."),
    practice,
    steps: [
      {
        kind: "info",
        title: l("Ni siempre ni nunca", "Neither always nor never"),
        body: l(
          "Si cantás solo con buenas cartas, nadie te quiere y cobrás poco. Si cantás con todo, te quieren siempre. Hay que **mezclar**.",
          "If you sing only with good cards, nobody accepts and you earn little. If you sing with everything, they always accept. You have to **mix**.",
        ),
      },
      {
        kind: "info",
        title: l("El punto justo", "The balance point"),
        body: l(
          "Hay una mezcla de la que nadie se puede aprovechar: al rival le da lo mismo querer o no, y a vos farolear o callar. Fuera de ese punto, a alguno le conviene cambiar.",
          "There is a mix nobody can take advantage of: the rival gains nothing by accepting or refusing, nor do you by bluffing or staying quiet. Away from it, someone gains by changing.",
        ),
        stat: "equilibrium",
      },
      {
        kind: "info",
        title: l("Las dos cuentas", "The two sums"),
        body: l(
          tex`De tus cantos, los faroles deben ser $$\frac{Q - N}{2Q}.$$ Y el rival tiene que querer al menos $$\frac{N + B}{Q + N}$$ de las veces, donde $B$ es lo que ya valía la mano.`,
          tex`Of your cantos, bluffs should be $$\frac{Q - N}{2Q}.$$ And the rival has to accept at least $$\frac{N + B}{Q + N}$$ of the time, where $B$ is what the mano was already worth.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Cantás truco: querido 2, no querido 1. En equilibrio, ¿cuántos faroles van con los trucos de verdad?",
          "You sing truco: querido 2, no querido 1. In equilibrium, how many bluffs go with the real trucos?",
        ),
        options: [l("1 cada 1", "1 for 1"), l("1 cada 3", "1 for 3"), l("1 cada 7", "1 for 7")],
        answer: 1,
        explain: l(
          tex`Un cuarto de los cantos, $\frac{2 - 1}{2 \cdot 2}$, son faroles: uno cada tres de verdad.`,
          tex`A quarter of the cantos, $\frac{2 - 1}{2 \cdot 2}$, are bluffs: one for every three real ones.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Te cantan retruco: querido 3, no querido 2, y la mano ya valía 2. ¿Cuántas veces tenés que querer, como mínimo, para que farolearte no convenga?",
          "You are sung retruco: querido 3, no querido 2, and the mano was already worth 2. How often must you accept, at least, so that bluffing you doesn't pay?",
        ),
        options: [pct("50"), pct("67"), pct("80")],
        answer: 2,
        explain: l(
          tex`$\frac{2 + 2}{3 + 2} = \frac{4}{5}$. Cuanto más alto el canto, más seguido hay que querer.`,
          tex`$\frac{2 + 2}{3 + 2} = \frac{4}{5}$. The higher the canto, the more often you have to accept.`,
        ),
      },
      {
        kind: "info",
        title: l("Castigar errores", "Punishing mistakes"),
        body: l(
          "El equilibrio te cuida, pero no aprovecha los errores. Si el rival se achica de más, faroleale **siempre**. Si quiere todo, no le farolees **nunca**.",
          "The equilibrium protects you, but doesn't exploit mistakes. If the rival backs down too much, bluff **always**. If they accept everything, **never** bluff.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival no quiere el truco la mitad de las veces. Tu mano no gana. ¿Qué te conviene hacer?",
          "The rival refuses the truco half the time. Your hand can't win. What should you do?",
        ),
        options: [
          l("No farolear nunca", "Never bluff"),
          l("Farolear una de cada cuatro", "Bluff one time in four"),
          l("Farolear siempre", "Always bluff"),
        ],
        answer: 2,
        explain: l(
          "Alcanzaba con que no quisiera una de cada tres. Mientras siga así, cada farol rinde más que callar.",
          "Refusing one time in three was already enough. While they keep it up, every bluff beats staying quiet.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "¿Qué te asegura jugar en equilibrio, en un mano a mano?",
          "What does playing the equilibrium guarantee, one against one?",
        ),
        options: [
          l("Ganar todos los partidos", "Winning every partido"),
          l("No perder a la larga contra nadie", "Not losing to anyone in the long run"),
          l("Sacarle el máximo a cada rival", "Getting the most out of every rival"),
        ],
        answer: 1,
        explain: l(
          "Nadie te puede sacar ventaja. Para ganarle más a uno que se equivoca, hay que salirse del equilibrio.",
          "Nobody can gain an edge on you. To win more from someone who makes mistakes, you have to leave it.",
        ),
      },
    ],
  },
];
