/**
 * The seminar: the paper about the bots (`bots/notebook/research/2026-12-30-state-of-the-bots.md`)
 * as the classes of a doctorate, for whoever has finished the story (`./open`). Unlike the rest of
 * the path it shows its mathematics and what was measured, and each class ends in a thesis about
 * truco. What can be worked out is in `./theory` and what was measured in `./paper`; the numbers
 * of the texts are checked in `seminar.test.ts`.
 */
import type { Level, Text } from "./levels";

const l = (es: string, en: string): Text => ({ es, en });
/** TeX without doubled backslashes. Never write `${` inside: it would interpolate. */
const tex = String.raw;
/** A percentage as each language writes it. */
const pct = (n: number): Text => ({ es: `${n} %`, en: `${n}%` });
/** A practice game against one of the table's bots. */
const against = (rival: string) => ({ format: "pica_pica", mode: "strict", rival }) as const;

export const SEMINAR: Level[] = [
  {
    id: "seminario-juego",
    tier: "seminar",
    title: l("Qué juego es este", "What game this is"),
    summary: l("El truco visto por la teoría de juegos.", "Truco as game theory sees it."),
    practice: against("zorro"),
    steps: [
      {
        kind: "info",
        title: l("Jugar con lo que se sabe", "Playing with what you know"),
        body: l(
          tex`Un partido es un juego finito, con azar, de suma cero y de **información imperfecta**. En cada turno hay una historia completa $h$, con todas las cartas, pero vos solo conocés tu estado de información $$s = I(h).$$ Ahí están tus cartas, lo jugado, lo cantado, el tanteador y las señas que viste. Una estrategia $\pi(a \mid s)$ dice con qué probabilidad hacés cada jugada $a$ cuando sabés $s$.`,
          tex`A partido is a finite, zero-sum game with chance and **imperfect information**. At each turn there is a full history $h$, with every card, but you only know your information state $$s = I(h).$$ It has your cards, what was played and sung, the score and the señas you saw. A strategy $\pi(a \mid s)$ says how likely you are to make each move $a$ when you know $s$.`,
        ),
      },
      {
        kind: "info",
        title: l("Cuántas manos son posibles", "How many deals are possible"),
        body: l(
          tex`Recién repartidas, mano a mano, el rival puede tener cualquiera de $$\binom{37}{3} = 7770$$ manos. Con más jugadores se multiplican. Cada carta que alguien muestra borra casi todas: por eso esperar vale algo, aunque no cambie tus cartas.`,
          tex`Just dealt, one against one, the rival can hold any of $$\binom{37}{3} = 7770$$ hands. With more players they multiply. Each card that somebody shows rules out most of them: that is why waiting is worth something, even if your cards don't change.`,
        ),
        stat: "hiddenDeals",
      },
      {
        kind: "choice",
        prompt: l(
          "Mano a mano, el rival ya jugó una carta. ¿Cuántas manos le quedan posibles?",
          "One against one, the rival has played a card. How many hands are still possible?",
        ),
        options: [l("7.770", "7,770"), l("630", "630"), l("36", "36")],
        answer: 1,
        explain: l(
          tex`Le quedan dos cartas ocultas, de las 36 que no viste: $\binom{36}{2} = 630$.`,
          tex`They have two hidden cards, out of the 36 you haven't seen: $\binom{36}{2} = 630$.`,
        ),
      },
      {
        kind: "info",
        title: l("Qué promete un equilibrio", "What an equilibrium promises"),
        body: l(
          tex`Sea $u(\pi, \sigma)$ la chance de que $\pi$ le gane el partido a $\sigma$. Mano a mano existe un **equilibrio de Nash**: una estrategia $\pi^*$ que asegura el valor del juego $v$ contra quien sea, $$u(\pi^*, \sigma) \ge v \quad \text{para toda } \sigma.$$ No dice cómo ganarle más a un rival flojo. Dice cómo no tener un punto débil.`,
          tex`Let $u(\pi, \sigma)$ be the chance that $\pi$ beats $\sigma$ in a partido. One against one there is a **Nash equilibrium**: a strategy $\pi^*$ that secures the value of the game $v$ against anybody, $$u(\pi^*, \sigma) \ge v \quad \text{for every } \sigma.$$ It doesn't say how to win more from a weak rival. It says how to have no weak point.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "¿Qué asegura jugar el equilibrio, mano a mano?",
          "What does playing the equilibrium secure, one against one?",
        ),
        options: [
          l(
            "Ganarle lo máximo posible a cada rival",
            "Winning as much as possible from each rival",
          ),
          l(
            "Que nadie te saque ventaja a la larga",
            "That nobody has an edge over you in the long run",
          ),
          l("Ganar todos los partidos", "Winning every partido"),
        ],
        answer: 1,
        explain: l(
          "Contra alguien con un defecto claro, otra estrategia le ganaría más. El equilibrio es un seguro.",
          "Against somebody with a clear flaw, another strategy would win more. The equilibrium is an insurance.",
        ),
      },
      {
        kind: "info",
        title: l("Con compañeros se pierde la garantía", "With partners the promise is gone"),
        body: l(
          "Dos o tres compañeros ganan juntos, pero cada uno sabe algo distinto. El equipo entero no recuerda todo lo que sus jugadores vieron, y un equilibrio de estrategias separadas puede ser peor que lo mejor que el equipo lograría coordinado. **Tesis 1:** el truco de a muchos no es el mano a mano repetido, es otro problema, y las señas son parte de él.",
          "Two or three partners win together, but each knows something different. The team as a whole doesn't remember all that its players saw, and an equilibrium of separate strategies can be worse than the best the team could do coordinated. **Thesis 1:** truco with partners isn't one against one repeated, it is another problem, and the señas are part of it.",
        ),
      },
    ],
  },
  {
    id: "seminario-precio",
    tier: "seminar",
    title: l("El precio de un punto", "The price of a point"),
    summary: l("Contra quién jugás cambia la cuenta.", "Who you play against changes the sum."),
    practice: against("scorekeeper"),
    steps: [
      {
        kind: "info",
        title: l("Se cobra en partidos", "It is paid in partidos"),
        body: l(
          tex`Lo que querés ganar es el partido. Llamemos $W_o(a, b)$ a la chance de ganarlo contra el rival $o$ con $a$ puntos tuyos y $b$ de él. Si en una mano vos sacás $x$ y él $y$ con probabilidad $q_{xy}$, $$W_o(a,b) = \sum_{x,y} q_{xy}\, W_o(a+x,\, b+y),$$ y vale 1 cuando llegás a 30. Un punto vale lo que mueve a $W_o$: depende del tanteador **y del rival**.`,
          tex`What you want to win is the partido. Call $W_o(a, b)$ the chance of winning it against the rival $o$ with $a$ points of yours and $b$ of theirs. If in a mano you take $x$ and they take $y$ with probability $q_{xy}$, $$W_o(a,b) = \sum_{x,y} q_{xy}\, W_o(a+x,\, b+y),$$ and it is 1 when you reach 30. A point is worth what it moves $W_o$: it depends on the score **and on the rival**.`,
        ),
      },
      {
        kind: "info",
        title: l("La falta en las malas", "The falta in the malas"),
        // 11.9: in the malas the falta is the partido; refused, it gives one point (Anexo B).
        body: l(
          tex`Si los dos están en las malas, la falta envido decide el partido: ganarla es $W_+ = 1$, perderla $W_- = 0$, y no querer le da un punto al rival. La cuenta de siempre se vuelve muy corta: $$p^* = \frac{W_{nq} - W_-}{W_+ - W_-} = W_o(a,\, b+1).$$ Para querer tenés que ganar el envido más seguido de lo que ganarías **el partido** si no querés.`,
          tex`If both are in the malas, the falta envido decides the partido: winning it is $W_+ = 1$, losing it $W_- = 0$, and refusing gives the rival one point. The usual sum gets very short: $$p^* = \frac{W_{nq} - W_-}{W_+ - W_-} = W_o(a,\, b+1).$$ To accept you have to win the envido more often than you would win **the partido** by refusing.`,
        ),
      },
      {
        kind: "info",
        title: l("El mismo canto, otro rival", "The same canto, another rival"),
        body: l(
          tex`La curva de la falta sigue casi a la diagonal: cuanto mejor sos que el rival, más tanto necesitás. El truco apenas se mueve, porque arriesga pocos puntos. Las curvas suponen que tu ventaja $\varepsilon$ es pareja: ganás cada resultado $(1+\varepsilon)$ veces lo normal y el rival $(1-\varepsilon)$.`,
          tex`The falta's curve nearly follows the diagonal: the better you are than the rival, the more tanto you need. The truco hardly moves, because it risks few points. The curves take your edge $\varepsilon$ to be even: you get each result $(1+\varepsilon)$ times as often as usual, and the rival $(1-\varepsilon)$.`,
        ),
        stat: "rivalPrice",
      },
      {
        kind: "choice",
        prompt: l(
          "Van 10 a 10 y a este rival le ganás el 86 % de los partidos. Te canta falta envido. ¿Desde qué chance de ganarla querés?",
          "It is 10–10 and you beat this rival in 86% of partidos. They sing falta envido. From what chance of winning it do you accept?",
        ),
        options: [pct(25), pct(50), pct(82)],
        answer: 2,
        explain: l(
          "Si no querés, con 10 a 11 seguís ganando el partido el 82 % de las veces. Querer con menos es regalarle una oportunidad.",
          "If you refuse, at 10–11 you still win the partido 82% of the time. Accepting with less hands them an opportunity.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ahora el rival es mucho mejor: le ganás 3 de cada 10 partidos. Van 10 a 10, te canta falta y calculás 45 % de ganarla.",
          "Now the rival is much better: you win 3 partidos in 10. It is 10–10, they sing falta and you reckon a 45% chance of winning it.",
        ),
        options: [l("Quiero", "Quiero"), l("No quiero", "No quiero")],
        answer: 0,
        explain: l(
          "Jugando normal ganás menos del 30 %. Un envido al 45 % es el mejor partido que te van a ofrecer.",
          "Playing on you win less than 30%. An envido at 45% is the best partido you will be offered.",
        ),
      },
      {
        kind: "info",
        title: l("Tesis 2: el favorito no sortea", "Thesis 2: the favourite draws no lots"),
        body: l(
          "No hay un tanto bueno en abstracto. Contra alguien más flojo, achicate en las apuestas grandes y dejá que las manos hagan su trabajo. Contra alguien mejor, buscá la falta temprano, mientras todavía vale el partido entero.",
          "No tanto is good in the abstract. Against somebody weaker, back out of the big bets and let the manos do their work. Against somebody better, look for the falta early, while it is still worth the whole partido.",
        ),
      },
    ],
  },
  {
    id: "seminario-suerte",
    tier: "seminar",
    title: l("Medir con suerte", "Measuring through luck"),
    summary: l("Cuántos partidos prueban algo.", "How many partidos prove anything."),
    practice: against("veleta-2"),
    steps: [
      {
        kind: "info",
        title: l("El ruido de las cartas", "The noise of the cards"),
        body: l(
          tex`Si ganás una fracción $p$ de los partidos, después de $n$ partidos sueltos lo que observás se aleja de $p$ en $$\pm 1{,}96\,\sqrt{\frac{p(1-p)}{n}}$$ el 95 % de las veces. La raíz es cruel: para achicar el error a la mitad hacen falta cuatro veces más partidos.`,
          tex`If you win a share $p$ of partidos, after $n$ separate partidos what you observe strays from $p$ by up to $$\pm 1.96\,\sqrt{\frac{p(1-p)}{n}}$$ 95% of the time. The root is cruel: to halve the error you need four times as many partidos.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Le ganaste 6 de 10 partidos a un amigo. ¿Jugás mejor?",
          "You won 6 of 10 partidos against a friend. Do you play better?",
        ),
        options: [
          l("Sí, 60 % es bastante más que la mitad", "Yes, 60% is well over half"),
          l("No se puede saber", "There is no telling"),
        ],
        answer: 1,
        explain: l(
          "El margen con 10 partidos es de unos 30 puntos para cada lado. Con 6 de 10, podrías ganar entre 3 y 9 de cada 10.",
          "The margin with 10 partidos is about 30 points each way. With 6 out of 10, you could be winning anything from 3 to 9 in 10.",
        ),
      },
      {
        kind: "info",
        title: l("Las mismas cartas, al revés", "The same cards, the other way round"),
        body: l(
          tex`Para sacar suerte del medio se juegan **pares**: dos partidos con las mismas cartas y los lugares cambiados. Si los resultados del par tienen correlación $\rho$, el margen de $n$ pares es $$\pm 1{,}96\,\sqrt{\frac{p(1-p)(1+\rho)}{2n}}.$$ Lo que las cartas te dan en uno te lo sacan en el otro, así que $\rho$ es negativa y el margen baja.`,
          tex`To take luck out, one plays **pairs**: two partidos with the same cards and the seats swapped. If the results of a pair have correlation $\rho$, the margin of $n$ pairs is $$\pm 1.96\,\sqrt{\frac{p(1-p)(1+\rho)}{2n}}.$$ What the cards give you in one they take away in the other, so $\rho$ is negative and the margin shrinks.`,
        ),
      },
      {
        kind: "info",
        title: l("Cuándo se puede decir", "When one can tell"),
        body: l(
          "La banda es lo que no podés descartar. Recién cuando deja afuera al 50 % hay algo probado. Bajá tu ventaja a 52 % y mirá adónde se va el punto.",
          "The band is what you can't rule out. Only when it leaves 50% outside is something proven. Lower your edge to 52% and see where the point goes.",
        ),
        stat: "sampleSize",
      },
      {
        kind: "info",
        title: l("Tesis 3: una noche no dice nada", "Thesis 3: one night says nothing"),
        body: l(
          "En el truco, la diferencia entre dos buenos jugadores es mucho más chica que la suerte de una noche. No cambies tu juego por una mala racha ni te creas una buena. Juzgá las decisiones, que son tuyas, y no los resultados, que son a medias de las cartas.",
          "In truco, the difference between two good players is much smaller than one night's luck. Don't change your game over a bad run, nor believe a good one. Judge the decisions, which are yours, and not the results, which half belong to the cards.",
        ),
      },
    ],
  },
  {
    id: "seminario-jugadas",
    tier: "seminar",
    title: l("Todas las jugadas", "Every move"),
    summary: l("Cómo aprende un bot, y qué copiarle.", "How a bot learns, and what to copy."),
    practice: against("odds2-pool-1"),
    steps: [
      {
        kind: "info",
        title: l("Qué hubiera pasado", "What would have happened"),
        body: l(
          tex`Para entrenar a los bots se congela una decisión y se juega la mano hasta el final una vez por **cada** jugada legal, con las mismas cartas. Cada final se cobra en partidos, $q(a) = W_o(z(a))$, donde $z$ es el tanteador que queda. Lo que se aprende es la ventaja sobre el promedio: $$g(a) = q(a) - \frac{1}{|\mathcal{A}|} \sum_{b \in \mathcal{A}} q(b).$$`,
          tex`To train the bots, a decision is frozen and the mano is played to its end once for **every** legal move, with the same cards. Each ending is paid in partidos, $q(a) = W_o(z(a))$, where $z$ is the score it leaves. What is learnt is the gain over the average: $$g(a) = q(a) - \frac{1}{|\mathcal{A}|} \sum_{b \in \mathcal{A}} q(b).$$`,
        ),
      },
      {
        kind: "info",
        title: l("Ver las cartas sin hacer trampa", "Seeing the cards without cheating"),
        body: l(
          tex`La repetición conoce las cartas ocultas y el jugador nunca. No es trampa: se llegó a $h$ jugando, así que $h$ es una muestra de lo que puede haber detrás de $s$. Promediando muchas visitas, $$\mathbb{E}\,[\,q(a) \mid s\,]$$ es lo que vale $a$ para alguien que solo sabe $s$. Comparar con las mismas cartas cancela la suerte que todas las jugadas comparten.`,
          tex`The replay knows the hidden cards and the player never does. It isn't cheating: $h$ was reached by playing, so it is a sample of what can be behind $s$. Averaged over many visits, $$\mathbb{E}\,[\,q(a) \mid s\,]$$ is what $a$ is worth to somebody who only knows $s$. Comparing on the same cards cancels the luck that every move shares.`,
        ),
      },
      {
        kind: "info",
        title: l("Cambiar sin volverse loco", "Changing without going mad"),
        body: l(
          tex`La estrategia nueva busca ganancia, conserva algo de azar y no se aleja de golpe de la anterior: $$\begin{aligned} \mathcal{L} = &-\frac{1}{\sigma}\sum_a \pi(a)\,g(a) \\ &- \beta\,\mathcal{H}(\pi) + \lambda\,\mathrm{KL}(\pi \,\|\, \pi_{\text{old}}). \end{aligned}$$ Derivando e igualando a cero, el mínimo es $$\pi(a) \propto \pi_{\text{old}}(a)^{\frac{\lambda}{\lambda+\beta}}\; e^{\,g(a)/\sigma(\lambda+\beta)}.$$ Cada jugada crece según cuánto gana sobre las demás.`,
          tex`The new strategy looks for gain, keeps some chance in it and doesn't jump away from the old one: $$\begin{aligned} \mathcal{L} = &-\frac{1}{\sigma}\sum_a \pi(a)\,g(a) \\ &- \beta\,\mathcal{H}(\pi) + \lambda\,\mathrm{KL}(\pi \,\|\, \pi_{\text{old}}). \end{aligned}$$ Setting its derivative to zero, the minimum is $$\pi(a) \propto \pi_{\text{old}}(a)^{\frac{\lambda}{\lambda+\beta}}\; e^{\,g(a)/\sigma(\lambda+\beta)}.$$ Each move grows with how much it gains over the others.`,
        ),
      },
      {
        kind: "info",
        title: l("Aprender a contestar un truco", "Learning to answer a truco"),
        body: l(
          tex`Así aprende, con $\beta = 0{,}01$, alguien que empieza contestando al azar. Cambiá tu chance y cuánto se achica el rival ante el retruco. El freno $\lambda$ decide cuánto tarda, no adónde llega.`,
          tex`This is how somebody who starts by answering at random learns, with $\beta = 0.01$. Change your chance and how often the rival folds to a retruco. The brake $\lambda$ decides how long it takes, not where it ends.`,
        ),
        stat: "mirrorStep",
      },
      {
        kind: "choice",
        prompt: l(
          "Quisiste un truco con 40 % de chance de ganar la mano, y la perdiste. ¿Jugaste mal?",
          "You accepted a truco with a 40% chance of winning the mano, and lost it. Did you play badly?",
        ),
        options: [
          l("Sí: perdiste 2 puntos en vez de 1", "Yes: you lost 2 points instead of 1"),
          l("No: querer valía más que no querer", "No: accepting was worth more than refusing"),
        ],
        answer: 1,
        explain: l(
          tex`Querer valía $0{,}4 \cdot 2 - 0{,}6 \cdot 2 = -0{,}4$ puntos, y no querer $-1$. La decisión era buena y salió mal.`,
          tex`Accepting was worth $0.4 \cdot 2 - 0.6 \cdot 2 = -0.4$ points, and refusing $-1$. The decision was good and turned out badly.`,
        ),
      },
      {
        kind: "info",
        title: l("Tesis 4: compará jugadas", "Thesis 4: compare moves"),
        body: l(
          "Después de una mano, no te preguntes si ganaste. Preguntate qué hubiera pasado con cada una de las otras jugadas, con las mismas cartas, y contra ese rival. De todo lo que se probó para que los bots aprendieran, esa pregunta fue de lo que más sirvió.",
          "After a mano, don't ask whether you won. Ask what would have happened with each of the other moves, with the same cards, and against that rival. Of all that was tried to make the bots learn, that question was among what helped most.",
        ),
      },
    ],
  },
  {
    id: "seminario-red",
    tier: "seminar",
    title: l("Qué aprende una red", "What a network learns"),
    summary: l("Las cartas, los vicios y un techo.", "The cards, the bad habits and a ceiling."),
    practice: against("sheriff"),
    steps: [
      {
        kind: "info",
        title: l("Un jugador en tres renglones", "A player in three lines"),
        body: l(
          tex`El Campeón mano a mano entra en esto: $$\begin{aligned} h_1 &= \mathrm{ReLU}(W_1 x + b_1) \\ h_2 &= h_1 + \mathrm{ReLU}(W_2 h_1 + b_2) \\ \pi &= \mathrm{softmax}(W_p h_2 + b_p) \end{aligned}$$ $x$ son 370 números con lo que sabe, cada capa tiene 32 unidades y salen 10 jugadas: 13.258 parámetros. No busca ni calcula manos futuras: mira y juega.`,
          tex`The one-against-one Champion fits in this: $$\begin{aligned} h_1 &= \mathrm{ReLU}(W_1 x + b_1) \\ h_2 &= h_1 + \mathrm{ReLU}(W_2 h_1 + b_2) \\ \pi &= \mathrm{softmax}(W_p h_2 + b_p) \end{aligned}$$ $x$ is 370 numbers with what it knows, each layer has 32 units and 10 moves come out: 13,258 parameters. It doesn't search or work out future manos: it looks and plays.`,
        ),
      },
      {
        kind: "info",
        title: l("Qué le sirvió", "What helped it"),
        body: l(
          "Antes, el bot leía resúmenes de su mano y una regla elegía la carta. El salto vino de **ver las cartas** y después de **elegir cuál jugar**. Una memoria del rival, o una red cuatro veces más ancha, no agregaron nada contra rivales nuevos. Son pruebas cortas, de una corrida cada una.",
          "Before, the bot read summaries of its hand and a rule chose the card. The leap came from **seeing the cards** and then from **choosing which to play**. A memory of the rival, or a network four times as wide, added nothing against new rivals. These are short tests, one run each.",
        ),
        stat: "ablation",
      },
      {
        kind: "info",
        title: l("Los vicios se heredan", "Bad habits are inherited"),
        body: l(
          "Los rivales de entrenamiento tenían un error: se iban aunque su carta en la mesa ya estuviera ganando. La red aprendió a cantar truco en manos perdidas, y parecía buenísima. Al corregir ese error en un solo rival, sus victorias contra él bajaron de 91,7 % a 81,7 %. **Un error compartido por todos se aprende como si fuera una estrategia.**",
          "The training rivals had a flaw: they folded even when their card on the table was already winning. The network learnt to sing truco in lost manos, and looked brilliant. When that flaw was mended in a single rival, its wins against it fell from 91.7% to 81.7%. **A mistake that everybody shares is learnt as if it were a strategy.**",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "En tu mesa de siempre tus faroles funcionan. ¿Qué probaste?",
          "At your usual table your bluffs work. What have you proved?",
        ),
        options: [
          l("Que sabés farolear", "That you know how to bluff"),
          l("Que esa mesa se achica mucho", "That this table folds a lot"),
        ],
        answer: 1,
        explain: l(
          "Lo mismo que le pasó a la red: medido contra los mismos de siempre, aprovechar su error se ve igual que jugar bien.",
          "The same that happened to the network: measured against the same people, using their mistake looks just like playing well.",
        ),
      },
      {
        kind: "info",
        title: l("El techo", "The ceiling"),
        body: l(
          "Con compañeros, la segunda generación ya jugaba tan bien contra rivales nuevos como la última. Millones de partidos más no movieron la aguja. ¿Es el límite del truco, o el de esta manera de medir? Lo contestan las clases del cazador y de los ciclos.",
          "With partners, the second generation already did as well against new rivals as the last. Millions of partidos more didn't move the needle. Is it the limit of truco, or of this way of measuring? The classes on the hunter and on cycles answer it.",
        ),
        stat: "generations",
      },
      {
        kind: "info",
        title: l("Tesis 5: cambiá de rivales", "Thesis 5: change your rivals"),
        body: l(
          "Importó más contra quién se aprendía que el tamaño del cerebro o la cantidad de partidos. Si siempre jugás con los mismos, te volvés especialista en ellos. Para mejorar, buscá a alguien que juegue distinto antes que jugar más.",
          "Who one learnt against mattered more than the size of the brain or the number of partidos. If you always play the same people, you become a specialist in them. To get better, look for somebody who plays differently before playing more.",
        ),
      },
    ],
  },
  {
    id: "seminario-senas",
    tier: "seminar",
    title: l("Lo que dice una seña", "What a seña says"),
    summary: l("Información, silencio y mentira.", "Information, silence and lies."),
    practice: { format: "redonda", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("Medir lo que no se sabe", "Measuring what isn't known"),
        body: l(
          tex`La duda sobre una carta se mide con la entropía, $$H = -\sum_c P(c)\,\ln P(c),$$ en *nats*. Dudar $H$ nats es lo mismo que dudar entre $e^H$ cartas igual de probables. Una información vale lo que baja esa duda.`,
          tex`Doubt about a card is measured by its entropy, $$H = -\sum_c P(c)\,\ln P(c),$$ in *nats*. A doubt of $H$ nats is the same as doubting between $e^H$ equally likely cards. A piece of information is worth how much it lowers that doubt.`,
        ),
      },
      {
        kind: "info",
        title: l("La mejor carta del compañero", "Your partner's best card"),
        body: l(
          "Una red aparte intentó adivinar la mejor carta que le queda a un compañero. Con las cartas ya salidas, duda como entre diez cartas. Las señas lo bajan a siete. Mirar además cada jugada y cada canto casi no agrega nada.",
          "A separate network tried to guess the best card a partner has left. With the cards already out, it doubts as if between ten cards. The señas bring it down to seven. Watching every play and canto as well adds almost nothing.",
        ),
        stat: "guesses",
      },
      {
        kind: "info",
        title: l("La mentira y el silencio", "The lie and the silence"),
        body: l(
          tex`Alguien tiene el ancho de espadas con chance $\pi_0 = \tfrac{3}{37}$. Si hace la seña también sin tenerlo, con frecuencia $b$, verla te deja en $$P(\text{ancho} \mid \text{seña}) = \frac{\pi_0}{\pi_0 + (1-\pi_0)\,b}.$$ No verla también informa, y más cuanto mejor mirás: si notás una fracción $n$ de las señas, $$\begin{aligned} P(&\text{ancho} \mid \text{nada}) \\ &= \frac{\pi_0(1-n)}{\pi_0(1-n) + (1-\pi_0)(1-bn)}. \end{aligned}$$`,
          tex`Somebody holds the ancho de espadas with chance $\pi_0 = \tfrac{3}{37}$. If they also make its seña without it, with frequency $b$, seeing it leaves you at $$P(\text{ancho} \mid \text{seña}) = \frac{\pi_0}{\pi_0 + (1-\pi_0)\,b}.$$ Not seeing it informs too, and more the better you look: if you notice a share $n$ of the señas, $$\begin{aligned} P(&\text{ancho} \mid \text{nothing}) \\ &= \frac{\pi_0(1-n)}{\pi_0(1-n) + (1-\pi_0)(1-bn)}. \end{aligned}$$`,
        ),
      },
      {
        kind: "info",
        title: l("Pocas mentiras alcanzan", "A few lies are enough"),
        body: l(
          "La carta es rara, así que una seña falsa cada tanto pesa mucho: las mentiras salen de todas las manos sin ancho, que son casi todas. Mirá dónde la seña pasa a valer lo mismo que una moneda.",
          "The card is rare, so a false seña now and then weighs a lot: the lies come from every hand without the ancho, which is nearly all of them. See where the seña comes to be worth no more than a coin.",
        ),
        stat: "sena",
      },
      {
        kind: "choice",
        prompt: l(
          "Un rival hace la seña del ancho de espadas en 1 de cada 5 manos en que no lo tiene, y siempre que lo tiene. La viste. ¿Qué es más probable?",
          "A rival makes the seña of the ancho de espadas in 1 of every 5 hands without it, and always with it. You saw it. Which is more likely?",
        ),
        options: [l("Que lo tenga", "That they have it"), l("Que mienta", "That they are lying")],
        answer: 1,
        explain: l(
          "Lo tiene el 31 % de las veces. Aun así subió mucho desde el 8 % de antes: una seña dudosa también es información.",
          "They have it 31% of the time. Even so it rose a lot from the 8% before: a doubtful seña is information too.",
        ),
      },
      {
        kind: "info",
        title: l("Tesis 6: coordinar es no pisarse", "Thesis 6: coordinating is not clashing"),
        body: l(
          "Lo que más vale de jugar en equipo no son las señas. Entre bots de reglas, coordinar sumó de 10 a 13 puntos de cada 100 partidos, casi todo por **no gastar una carta alta cuando un compañero ya va ganando la ronda**. Sin hacer señas, el Campeón de 3 contra 3 pierde apenas 2 o 3. Y si los rivales las vieran todas, convendría no hacer ninguna.",
          "What is worth most in playing as a team isn't the señas. Among rule-based bots, coordinating added 10 to 13 partidos in 100, nearly all from **not spending a high card when a partner is already winning the ronda**. Without señas, the 3 v 3 Champion loses only 2 or 3. And if the rivals saw them all, it would be better to make none.",
        ),
      },
    ],
  },
  {
    id: "seminario-explotable",
    tier: "seminar",
    title: l("Cazar al Campeón", "Hunting the Champion"),
    summary: l("El agujero está en el envido.", "The hole is in the envido."),
    practice: against("deep-32-long~10"),
    steps: [
      {
        kind: "info",
        title: l("El mejor contra uno solo", "The best against just one"),
        body: l(
          tex`La **mejor respuesta** a $\pi$ es la estrategia que más le gana, y cuánto le gana mide su punto débil: $$e(\pi) = \max_{\sigma} u(\sigma, \pi) - v.$$ Nadie puede calcular ese máximo en el truco, pero se puede entrenar un **cazador** que solo juegue contra $\pi$. Lo que logre es un piso: otro mejor podría sacar más.`,
          tex`The **best response** to $\pi$ is the strategy that beats it most, and by how much measures its weak point: $$e(\pi) = \max_{\sigma} u(\sigma, \pi) - v.$$ Nobody can work that maximum out in truco, but one can train a **hunter** that only plays against $\pi$. What it achieves is a floor: a better one could take more.`,
        ),
      },
      {
        kind: "info",
        title: l("24 minutos", "24 minutes"),
        body: l(
          "Una copia del Campeón de 3 contra 3, entrenada 24 minutos solo contra él, le ganó el 72,6 % de los partidos. Otras dos, 73,8 % y 73,6 %. En el truco salían parejos: toda la diferencia estaba en el envido. El cazador casi nunca lo abre. Espera a que lo cante el Campeón y lo sube, casi siempre a falta, y el Campeón se achica.",
          "A copy of the 3 v 3 Champion, trained for 24 minutes against it alone, won 72.6% of partidos. Two others, 73.8% and 73.6%. They were level in the truco: the whole difference was in the envido. The hunter hardly ever opens it. It waits for the Champion to sing and raises, mostly to falta, and the Champion backs out.",
        ),
      },
      {
        kind: "info",
        title: l("Por qué funciona sin tanto", "Why it works without a tanto"),
        // 11.9 and Anexo B: refused, the falta after an envido gives its 2 points.
        body: l(
          tex`Van 0 a 0 y el rival, que es mano, canta envido. Si subís a falta y no quiere con frecuencia $f$, $$\begin{aligned} V = {}& f\,W(2,0) \\ &+ (1-f)\,P(\text{ganás} \mid \text{quiere}). \end{aligned}$$ Cuando $f$ es grande, tu tanto casi no entra en la cuenta. Probá con 20: si el rival solo quiere con 31 o más, **la falta es tu mejor respuesta**.`,
          tex`It is 0–0 and the rival, who is mano, sings envido. If you raise to falta and they refuse with frequency $f$, $$\begin{aligned} V = {}& f\,W(2,0) \\ &+ (1-f)\,P(\text{you win} \mid \text{they accept}). \end{aligned}$$ When $f$ is large, your tanto hardly enters the sum. Try 20: if the rival only accepts with 31 or more, **the falta is your best answer**.`,
        ),
        stat: "faltaRaise",
      },
      {
        kind: "choice",
        prompt: l(
          "Van 0 a 0, abriste el envido con 27 de mano y te suben a falta. Este rival sube con cualquier cosa. ¿Qué hacés?",
          "It is 0–0, you opened the envido with 27 as mano and they raise to falta. This rival raises with anything. What do you do?",
        ),
        options: [l("Quiero", "Quiero"), l("No quiero", "No quiero")],
        answer: 0,
        explain: l(
          "Contra una mano cualquiera, 27 de mano gana el 83 % de las veces, y no querer te deja por debajo de la mitad. Contra alguien que solo sube con 31, sería al revés.",
          "Against any hand, 27 as mano wins 83% of the time, and refusing leaves you under a half. Against somebody who only raises with 31, it would be the other way round.",
        ),
      },
      {
        kind: "info",
        title: l("Dónde estaba la falla", "Where the flaw was"),
        body: l(
          "Se cambió una costumbre por vez, a mano. Dejar de abrir el envido casi no ayudó. Querer la falta cuando la chance estimada llega al 50 % llevó al Campeón de 26,9 % a 65,7 % contra su cazador. **Abrir estaba bien: lo que fallaba era contestar.**",
          "One habit was changed at a time, by hand. Not opening the envido hardly helped. Accepting the falta when the estimated chance reaches 50% took the Champion from 26.9% to 65.7% against its hunter. **Opening was fine: what failed was answering.**",
        ),
        stat: "oneHabit",
      },
      {
        kind: "info",
        title: l("Un parche mueve el agujero", "A patch moves the hole"),
        body: l(
          "Contra el Campeón con esa regla, un cazador nuevo volvió a ganar el 70,1 %, ahora subiendo a apuestas más chicas que la falta. Una regla fija te cubre del ataque que la inspiró, y de poco más. Tampoco alcanzó con sortear las jugadas: el problema era cómo valoraba la subida, no que fuera previsible.",
          "Against the Champion with that rule, a new hunter won 70.1% again, now raising to bets smaller than the falta. A fixed rule covers you from the attack that inspired it, and from little else. Drawing its moves at random wasn't enough either: the trouble was how it judged the raise, not that it was predictable.",
        ),
      },
      {
        kind: "info",
        title: l("Tesis 7: no abras para irte", "Thesis 7: don't open just to fold"),
        body: l(
          "Quien abre el envido y se achica ante cada subida está pagando por cantar. Antes de abrir, decidí con qué tanto vas a querer la falta. Y mirá al rival: si abre seguido y nunca quiere, subile aunque no tengas nada. Ese fue el punto débil hasta del Campeón.",
          "Whoever opens the envido and backs out of every raise is paying to sing. Before you open, decide with what tanto you will accept the falta. And watch the rival: if they open often and never accept, raise even with nothing. That was the weak point even of the Champion.",
        ),
      },
    ],
  },
  {
    id: "seminario-ciclos",
    tier: "seminar",
    title: l("Nadie es el mejor", "Nobody is the best"),
    summary: l("Ciclos, mezclas y una liga.", "Cycles, mixes and a league."),
    practice: against("mirror"),
    steps: [
      {
        kind: "info",
        title: l("Quién le gana a quién", "Who beats whom"),
        body: l(
          "Sin el cazador, los bots se ordenan solos: cada generación les gana a los de reglas. El cazador rompe la fila. Les gana a las cuatro generaciones y pierde con los tres bots de reglas, que son los más flojos de la tabla. Elegí a uno y mirá cuántos partidos les gana a los demás.",
          "Without the hunter, the bots fall in line: every generation beats the rule-based ones. The hunter breaks the line. It beats all four generations and loses to the three rule-based bots, the weakest in the table. Pick one and see how many partidos it wins against the rest.",
        ),
        stat: "matches",
      },
      {
        kind: "choice",
        prompt: l(
          "El Campeón le gana a Ajustado, y Ajustado le gana al cazador. ¿El Campeón le gana al cazador?",
          "The Champion beats Tuned, and Tuned beats the hunter. Does the Champion beat the hunter?",
        ),
        options: [
          l("Sí, es lógico", "Yes, it stands to reason"),
          l("No: gana el cazador", "No: the hunter wins"),
        ],
        answer: 1,
        explain: l(
          "En el truco, ganarle a alguien no se hereda. El cazador le gana al Campeón el 73 % de los partidos, como la tijera al papel.",
          "In truco, beating somebody isn't passed on. The hunter wins 73% of partidos against the Champion, as scissors beat paper.",
        ),
      },
      {
        kind: "info",
        title: l("La mezcla que no se deja cazar", "The mix that can't be hunted"),
        body: l(
          tex`Con una tabla $A_{ij}$ de quién gana y una mezcla $x$, responder con $i$ gana $(Ax)_i$. El equilibrio es la $x$ en la que ninguna respuesta pasa de la mitad. En un ciclo de tres, la parte de cada uno es proporcional a **lo desparejo que es el cruce entre los otros dos**: $$x_i \propto \left|A_{jk} - \tfrac12\right|.$$ Buscala con los controles.`,
          tex`With a table $A_{ij}$ of who wins and a mix $x$, replying with $i$ wins $(Ax)_i$. The equilibrium is the $x$ at which no reply goes past a half. In a cycle of three, each one's share is proportional to **how lopsided the match between the other two is**: $$x_i \propto \left|A_{jk} - \tfrac12\right|.$$ Look for it with the controls.`,
        ),
        stat: "cycle",
      },
      {
        kind: "info",
        title: l("Entrenar contra los cazadores", "Training against the hunters"),
        body: l(
          "La salida fue una liga: entrenar al Campeón también contra sus cazadores, hacer un cazador nuevo y repetir. En tres rondas, lo que le saca un cazador nuevo bajó de 73 % a 60 %, sin perder nada medible contra los demás. La tercera casi no mejoró a la segunda: todavía está lejos de no tener agujeros.",
          "The way out was a league: train the Champion against its hunters too, make a new hunter and repeat. In three rounds, what a new hunter takes from it fell from 73% to 60%, with no measurable loss against the rest. The third hardly improved on the second: it is still far from having no holes.",
        ),
        stat: "league",
      },
      {
        kind: "info",
        title: l("Tesis 8: el que te gana, enseña", "Thesis 8: whoever beats you teaches"),
        body: l(
          "El promedio contra muchos rivales no mostró ni el agujero ni su arreglo: los dos bots parecían iguales. Preguntar **quién te gana, y cómo** dice más que contar victorias. Si alguien te tiene de hijo, ese es el rival que te conviene.",
          "The average against many rivals showed neither the hole nor its repair: both bots looked the same. Asking **who beats you, and how** says more than counting wins. If somebody always beats you, that is the rival you need.",
        ),
      },
    ],
  },
  {
    id: "seminario-tesis",
    tier: "seminar",
    title: l("Defensa de la tesis", "Defending the thesis"),
    summary: l("Qué sabemos del truco, y qué no.", "What we know about truco, and what we don't."),
    practice: against("deep-32-long"),
    steps: [
      {
        kind: "info",
        title: l("De dónde salen los puntos", "Where the points come from"),
        body: l(
          "En seis partidos mano a mano que personas les ganaron a los bots, el truco salió empatado y el envido decidió todo. Al cazador le pasó lo mismo en 3 contra 3. Cuidado con la conclusión: son seis partidos, solo se guardaron los ganados, y las cartas ayudaron.",
          "In six one-against-one partidos that people won against the bots, the truco came out level and the envido decided everything. The same happened to the hunter in 3 v 3. Mind the conclusion: they are six partidos, only the wins were kept, and the cards helped.",
        ),
        stat: "origins",
      },
      {
        kind: "info",
        title: l("De qué está hecho el techo", "What the ceiling is made of"),
        body: l(
          "Contra los rivales de siempre, el Campeón ganaba 9 de cada 10 y nada lo mejoraba. Parecía el límite del truco. Era el límite de la pregunta: se entrenaba y se medía con el mismo promedio, y ser difícil de cazar no sumaba puntos. Cambiar a los rivales por cazadores movió en horas lo que millones de partidos no habían movido.",
          "Against the usual rivals, the Champion won 9 in 10 and nothing made it better. It looked like the limit of truco. It was the limit of the question: it trained and was measured on the same average, and being hard to hunt earned nothing. Swapping the rivals for hunters moved in hours what millions of partidos hadn't.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "¿Qué muestra que el Campeón de 3 contra 3 no jugaba cerca de lo óptimo?",
          "What shows that the 3 v 3 Champion wasn't playing close to optimally?",
        ),
        options: [
          l("Que no ganaba todos los partidos", "That it didn't win every partido"),
          l("Que 24 minutos alcanzaron para cazarlo", "That 24 minutes were enough to hunt it"),
          l("Que su red es chica", "That its network is small"),
        ],
        answer: 1,
        explain: l(
          "Por la suerte, nadie gana siempre, y una red más ancha no jugó mejor. Pero una estrategia casi óptima no le dejaría 73 % a nadie.",
          "With luck, nobody always wins, and a wider network didn't play better. But a nearly optimal strategy wouldn't leave anybody 73%.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ganás 9 de cada 10 en tu club. ¿Qué te dice más sobre tu juego?",
          "You win 9 in 10 at your club. What tells you more about your game?",
        ),
        options: [
          l("Llegar a 95 de cada 100", "Getting to 95 in 100"),
          l(
            "Jugar contra alguien que estudió cómo ganarte",
            "Playing somebody who studied how to beat you",
          ),
        ],
        answer: 1,
        explain: l(
          "Un promedio casi lleno ya no distingue nada. Alguien que te busca el punto débil te lo muestra en una noche.",
          "An average that is nearly full no longer tells anything apart. Somebody who looks for your weak point shows it to you in one night.",
        ),
      },
      {
        kind: "info",
        title: l("Lo que no se sabe", "What isn't known"),
        body: l(
          "Casi todo se midió una sola vez, contra bots propios, a 30 y sin flor. Que las señas se noten o se filtren es un supuesto, no una medida de personas. Nadie sabe cuánto vale la mejor estrategia posible, ni cada cuánto una persona les gana a estos bots. Una tesis honesta dice también dónde termina.",
          "Nearly everything was measured once, against bots of the same house, to 30 and without flor. How often señas are noticed or leak is an assumption, not a measure of people. Nobody knows what the best possible strategy is worth, nor how often a person beats these bots. An honest thesis also says where it ends.",
        ),
      },
      {
        kind: "info",
        title: l("El truco, en tres ideas", "Truco, in three ideas"),
        body: l(
          "**Los partidos se escapan por el envido.** En lo que se midió, el truco salió parejo y la diferencia estuvo en contestar las subidas. **No hay jugada buena sin rival:** la misma carta es un acierto o un error según quién está enfrente y cómo va el partido. **Nadie es el mejor:** el equilibrio existe, mano a mano, pero nadie lo encontró, y hasta el Campeón tiene quien le gane. Por eso se sigue jugando.",
          "**Partidos slip away through the envido.** In what was measured, the truco came out level and the difference was in answering the raises. **No move is good without a rival:** the same card is right or wrong depending on who sits across and how the partido goes. **Nobody is the best:** the equilibrium exists, one against one, but nobody has found it, and even the Champion has somebody who beats it. That is why people keep playing.",
        ),
      },
    ],
  },
];
