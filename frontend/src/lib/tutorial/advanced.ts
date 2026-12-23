/**
 * The advanced tier of the learning tree: probability, expected value and game theory, with
 * the maths written out (LaTeX in `$…$`, rendered by `./markdown`). Every number a question
 * asks for is recomputed from `./truco` in `advanced.test.ts`.
 */
import type { Level, Text } from "./levels";

const l = (es: string, en: string): Text => ({ es, en });
/** TeX without doubled backslashes. Never write `${` inside: it would interpolate. */
const tex = String.raw;
/** A percentage as each language writes it. */
const pct = (es: string): Text => ({ es: `${es} %`, en: `${es.replace(",", ".")}%` });

export const ADVANCED: Level[] = [
  {
    id: "probabilidad",
    tier: "advanced",
    requires: ["estrategia"],
    table: "both",
    title: l("Probabilidad e inferencia en el envido", "Probability and inference in the envido"),
    summary: l(
      "El espacio muestral, cartas que bloquean, la ventaja del mano y la regla de Bayes aplicada a un canto.",
      "The sample space, blocking cards, the mano's edge and Bayes' rule applied to a canto.",
    ),
    practice: { format: "pica_pica", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("El espacio muestral", "The sample space"),
        body: l(
          tex`Una mano es un subconjunto de 3 cartas de 40, todos igual de probables: $|\Omega| = \binom{40}{3} = 9880$. El tanto $T$ es una variable aleatoria sobre $\Omega$. Tener pareja de palo es el complemento de tres palos distintos: $$P(T \ge 20) = 1 - \frac{40 \cdot 30 \cdot 20}{40 \cdot 39 \cdot 38} = \frac{147}{247} \approx 59{,}5\,\%.$$ La media es $\mathbb{E}[T] \approx 17{,}4$, pero la distribución es **bimodal** (0 a 7, o 20 a 33): la media es un tanto que casi nadie tiene, así que razoná con la distribución, no con el promedio.`,
          tex`A hand is a 3-card subset of 40, all equally likely: $|\Omega| = \binom{40}{3} = 9880$. The tanto $T$ is a random variable on $\Omega$. Holding a suited pair is the complement of three different suits: $$P(T \ge 20) = 1 - \frac{40 \cdot 30 \cdot 20}{40 \cdot 39 \cdot 38} = \frac{147}{247} \approx 59.5\%.$$ The mean is $\mathbb{E}[T] \approx 17.4$, but the distribution is **bimodal** (0 to 7, or 20 to 33): the mean is a tanto almost nobody holds, so reason with the distribution, not the average.`,
        ),
        stat: "tantoChart",
      },
      {
        kind: "choice",
        prompt: l(
          "¿Cuántas de las 9.880 manos tienen 33 de tanto?",
          "How many of the 9,880 hands have a tanto of 33?",
        ),
        options: [l("4", "4"), l("152", "152"), l("156", "156")],
        answer: 1,
        explain: l(
          tex`33 exige el 7 y el 6 de un mismo palo (4 palos), y la tercera carta es cualquiera de las 38 restantes, incluido el 5 del palo (sigue siendo 33): $4 \cdot 38 = 152$, o sea $P(T = 33) = \frac{152}{9880} \approx 1{,}54\,\%$.`,
          tex`33 needs the 7 and 6 of one suit (4 suits), and the third card is any of the other 38, the 5 of that suit included (still 33): $4 \cdot 38 = 152$, so $P(T = 33) = \frac{152}{9880} \approx 1.54\%$.`,
        ),
      },
      {
        kind: "info",
        title: l("Cartas que bloquean", "Blocking cards"),
        body: l(
          tex`El rival no reparte de 40 cartas sino de las 37 que no tenés vos: su tanto sigue la distribución **condicional** $P(T_r = t \mid H)$ sobre $\binom{37}{3} = 7770$ manos. Tus cartas **bloquean** combinaciones: con tres sietes, el rival solo puede tener 33 con el palo que falta y $P(T_r = 33 \mid H) = \frac{35}{7770} \approx 0{,}45\,\%$ (contra 1,54 % a priori). Al revés, tres figuras del mismo palo le **suben** al rival la chance de 30 o más de 8,9 % a 10,3 %: sacaste del mazo cartas que valen 0.`,
          tex`The rival isn't dealt from 40 cards but from the 37 you don't hold: their tanto follows the **conditional** distribution $P(T_r = t \mid H)$ over $\binom{37}{3} = 7770$ hands. Your cards **block** combinations: with three 7s, the rival can only hold 33 in the missing suit and $P(T_r = 33 \mid H) = \frac{35}{7770} \approx 0.45\%$ (against 1.54% a priori). Conversely, three face cards of one suit **raise** the rival's chance of 30 or more from 8.9% to 10.3%: you took cards worth 0 out of the deck.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "¿Con qué mano es menos probable que el rival tenga 33?",
          "With which hand is the rival least likely to hold 33?",
        ),
        options: [
          l("7 de espadas, 6 de espadas, 4 de oros", "7 de espadas, 6 de espadas, 4 de oros"),
          l("7 de espadas, 7 de oros, 7 de copas", "7 de espadas, 7 de oros, 7 de copas"),
          l("12, 11 y 10 de espadas", "12, 11 and 10 de espadas"),
        ],
        answer: 1,
        explain: l(
          tex`Cada 7 que tenés anula un palo para el 33. Con 7 y 6 de espadas quedan 3 palos: $\frac{3 \cdot 35}{7770} \approx 1{,}35\,\%$. Con tres sietes queda uno: $\frac{35}{7770} \approx 0{,}45\,\%$. Las figuras no bloquean nada: $\frac{4 \cdot 35}{7770} \approx 1{,}8\,\%$, **más** que a priori.`,
          tex`Each 7 you hold kills a suit for 33. With the 7 and 6 de espadas, 3 suits remain: $\frac{3 \cdot 35}{7770} \approx 1.35\%$. With three 7s, one remains: $\frac{35}{7770} \approx 0.45\%$. Face cards block nothing: $\frac{4 \cdot 35}{7770} \approx 1.8\%$, **more** than a priori.`,
        ),
      },
      {
        kind: "info",
        title: l("La ventaja del mano", "The mano's edge"),
        body: l(
          tex`Los empates de tanto los gana el mano (11.6). Contra un rival al azar, con tu mano $H$ de tanto $t$: $$P(\text{ganar}) = P(T_r < t \mid H) + \mathbb{1}[\text{sos mano}] \cdot P(T_r = t \mid H).$$ El término del empate pesa: 27 (5 y 2 de oros, 4 de bastos) gana 83,6 % siendo mano y 75,1 % siendo pie, porque 27 es el tanto alto más frecuente (7,9 % de las manos).`,
          tex`The mano wins tanto ties (11.6). Against a random rival, with your hand $H$ of tanto $t$: $$P(\text{win}) = P(T_r < t \mid H) + \mathbb{1}[\text{you are mano}] \cdot P(T_r = t \mid H).$$ The tie term matters: 27 (5 and 2 de oros, 4 de bastos) wins 83.6% as mano and 75.1% as pie, because 27 is the most common high tanto (7.9% of hands).`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Tenés 33 (7 y 6 de espadas, 4 de oros) y sos pie. ¿Qué chance tenés de ganar el envido contra una mano al azar?",
          "You hold 33 (7 and 6 de espadas, 4 de oros) and you are pie. What is your chance of winning the envido against a random hand?",
        ),
        options: [pct("100"), pct("98,6"), pct("95,1")],
        answer: 1,
        explain: l(
          tex`Siendo pie perdés solo contra otro 33, que con tu 7 y tu 6 bloqueando un palo sale $\frac{3 \cdot 35}{7770} \approx 1{,}35\,\%$: ganás $1 - 0{,}0135 \approx 98{,}6\,\%$. Siendo mano, el 100 %.`,
          tex`As pie you only lose to another 33, which with your 7 and 6 blocking a suit comes up $\frac{3 \cdot 35}{7770} \approx 1.35\%$: you win $1 - 0.0135 \approx 98.6\%$. As mano, 100%.`,
        ),
      },
      {
        kind: "info",
        title: l("Bayes: un canto es información", "Bayes: a canto is information"),
        body: l(
          tex`Contra un canto, el rival ya no es una mano al azar. Si canta con probabilidad $P(c \mid t)$ según su tanto, $$P(t \mid c) = \frac{P(c \mid t)\,P(t)}{\sum_s P(c \mid s)\,P(s)}.$$ Un modelo simple: canta siempre con $t \ge \tau$ y farolea con probabilidad $\beta$ por debajo. Con $\tau = 27$, siendo pie con 29 (7 y 2 de oros, 1 de copas): si nunca farolea ($\beta = 0$) ganás 45,3 %; si farolea con $\beta = 0{,}2$, ganás 66,4 %. **Tu chance depende más del rival que de tus cartas**, y estimar $\tau$ y $\beta$ es leer al rival. En el gráfico, la distancia entre las dos curvas es lo que cuesta ese canto, y la línea de puntos es lo que hace falta para querer.`,
          tex`Against a canto, the rival is no longer a random hand. If they sing with probability $P(c \mid t)$ given their tanto, $$P(t \mid c) = \frac{P(c \mid t)\,P(t)}{\sum_s P(c \mid s)\,P(s)}.$$ A simple model: they always sing with $t \ge \tau$ and bluff with probability $\beta$ below it. With $\tau = 27$, as pie with 29 (7 and 2 de oros, 1 de copas): if they never bluff ($\beta = 0$) you win 45.3%; if they bluff with $\beta = 0.2$, you win 66.4%. **Your chance depends more on the rival than on your cards**, and estimating $\tau$ and $\beta$ is reading the rival. On the chart, the gap between the curves is what that canto costs you, and the dashed line is what you need to accept.`,
        ),
        stat: "envidoOdds",
      },
      {
        kind: "choice",
        prompt: l(
          "Un rival que solo canta envido con 30 o más (nunca farolea) te canta. Tenés 29 y sos mano. ¿Tu chance de ganar?",
          "A rival who only sings envido with 30 or more (never bluffing) sings it. You hold 29 and you are mano. Your chance of winning?",
        ),
        hand: "7o 2o 1c",
        options: [pct("0"), pct("45"), pct("64")],
        answer: 0,
        explain: l(
          tex`Con $\tau = 30$ y $\beta = 0$, $P(t < 30 \mid c) = 0$: el posterior no tiene masa debajo de 30 y tu 29 pierde siempre, seas mano o no. Contra este rival el **no quiero** es obligatorio, aunque siendo mano 29 le gane al 91 % de las manos al azar.`,
          tex`With $\tau = 30$ and $\beta = 0$, $P(t < 30 \mid c) = 0$: the posterior has no mass below 30 and your 29 always loses, mano or not. Against this rival **no quiero** is forced, although as mano 29 beats 91% of random hands.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival ganó el envido declarando 33. Vos tenés el 7 de espadas, el 4 de bastos y el 12 de copas. ¿Qué chance hay de que tenga el 7 de oros, una brava para el truco?",
          "You lost the envido to a declared 33. You hold the 7 de espadas, 4 de bastos and 12 de copas. What is the chance they hold the 7 de oros, a brava for the truco?",
        ),
        hand: "7e 4b 12c",
        options: [l("1/3", "1/3"), l("37/105 ≈ 35 %", "37/105 ≈ 35%"), l("1/2", "1/2")],
        answer: 1,
        explain: l(
          tex`33 es 7 y 6 de un palo, más una tercera carta cualquiera. Tu 7 de espadas bloquea ese palo; en oros, bastos y copas quedan 35 terceras cartas cada uno: $3 \cdot 35 = 105$ manos con 33, todas igual de probables. Tienen el 7 de oros las 35 de oros **y** las dos de bastos o copas cuya tercera carta es justo el 7 de oros: $$P(7_{\text{oro}} \mid T_r = 33, H) = \frac{35 + 2}{105} = \frac{37}{105} \approx 35{,}2\,\%.$$ Decir "un palo de tres, 1/3" olvida la tercera carta. Un tanto declarado **revela cartas**: el envido es información para el truco.`,
          tex`33 is the 7 and 6 of a suit plus any third card. Your 7 de espadas blocks that suit; oros, bastos and copas each leave 35 third cards: $3 \cdot 35 = 105$ hands with 33, all equally likely. The 7 de oros is in the 35 oros ones **and** in the two bastos or copas ones whose third card is exactly the 7 de oros: $$P(7_{\text{oro}} \mid T_r = 33, H) = \frac{35 + 2}{105} = \frac{37}{105} \approx 35.2\%.$$ Saying "one suit of three, 1/3" forgets the third card. A declared tanto **reveals cards**: the envido is information for the truco.`,
        ),
      },
      {
        kind: "info",
        title: l(
          "Tres contra tres: el máximo de varias manos",
          "Three against three: the best of several hands",
        ),
        body: l(
          tex`El tanto de un equipo es $M = \max(T_1, T_2, T_3)$, y $P(M \ge t) = 1 - P(T_1 < t, T_2 < t, T_3 < t)$. La aproximación $1 - (1 - p)^3$ supone manos independientes, pero se reparten **sin reposición** de un mismo mazo y además tus propias cartas bloquean: para cifras exactas la app juega millones de manos con el motor (las tablas de **Estrategia y estadísticas**). Y en mesa, la seña de tanto de tu compañero condiciona $M$ igual que un canto.`,
          tex`A team's tanto is $M = \max(T_1, T_2, T_3)$, and $P(M \ge t) = 1 - P(T_1 < t, T_2 < t, T_3 < t)$. The approximation $1 - (1 - p)^3$ assumes independent hands, but they are dealt **without replacement** from one deck and your own cards block too: for exact figures the app plays millions of manos with the engine (the tables in **Strategy and statistics**). And at the table, your partner's tanto seña conditions $M$ just as a canto does.`,
        ),
      },
    ],
  },
  {
    id: "valor",
    tier: "advanced",
    requires: ["estrategia"],
    table: "both",
    title: l("Valor esperado y chance de partido", "Expected value and partido equity"),
    summary: l(
      "Decidir con el valor esperado condicional, por qué los puntos no son partidos, la falta envido en malas, el riesgo y el derecho a subir.",
      "Deciding with conditional expected value, why points aren't partidos, falta envido in malas, risk and the right to raise.",
    ),
    practice: { format: "pica_pica", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("Valor esperado condicional", "Conditional expected value"),
        body: l(
          tex`Sea $X$ los puntos que te deja una respuesta. Querido, $\mathbb{E}[X \mid \text{quiero}] = pQ - (1-p)Q = (2p - 1)Q$; no querido, $-N$. Querer conviene si $p > p^* = \frac{Q - N}{2Q}$. La trampa está en $p$: no es tu chance contra una mano al azar sino $p = P(\text{ganar} \mid \text{tu mano}, \text{el canto}, \text{lo jugado})$, el posterior del nivel anterior.`,
          tex`Let $X$ be the points an answer leaves you. Accepting, $\mathbb{E}[X \mid \text{quiero}] = pQ - (1-p)Q = (2p - 1)Q$; refusing, $-N$. Accepting pays if $p > p^* = \frac{Q - N}{2Q}$. The catch is $p$: it isn't your chance against a random hand but $p = P(\text{win} \mid \text{your hand}, \text{the canto}, \text{the play so far})$, the posterior of the previous level.`,
        ),
        stat: "breakEven",
      },
      {
        kind: "choice",
        prompt: l(
          "Te cantan real envido ($Q = 3$, $N = 1$). Sos pie con 29 y el rival canta con 27 o más y farolea el 20 % por debajo, así que $p \\approx 0{,}664$. ¿Cuánto vale querer?",
          "You are sung real envido ($Q = 3$, $N = 1$). You are pie with 29 and the rival sings with 27 or more and bluffs 20% below, so $p \\approx 0.664$. What is accepting worth?",
        ),
        options: [
          l("−1 punto", "−1 point"),
          l("≈ +0,98 puntos", "≈ +0.98 points"),
          l("≈ +1,99 puntos", "≈ +1.99 points"),
        ],
        answer: 1,
        explain: l(
          tex`$(2 \cdot 0{,}664 - 1) \cdot 3 \approx 0{,}98$, contra $-1$ de no querer: querer gana casi 2 puntos por decisión. Contra un rival que no farolea ($p \approx 0{,}453$) valdría $\approx -0{,}28$, todavía mejor que $-1$: $p^* = \frac{1}{3}$.`,
          tex`$(2 \cdot 0.664 - 1) \cdot 3 \approx 0.98$, against $-1$ for refusing: accepting gains almost 2 points per decision. Against a rival who never bluffs ($p \approx 0.453$) it would be $\approx -0.28$, still better than $-1$: $p^* = \frac{1}{3}$.`,
        ),
      },
      {
        kind: "info",
        title: l("Los puntos no son partidos", "Points aren't partidos"),
        body: l(
          tex`El objetivo es ganar el partido. Sea $W(a, b)$ tu chance de ganarlo con $a$ puntos contra $b$, con $W = 1$ al llegar a 30. Llamando $W_+$, $W_-$ y $W_{nq}$ a tu chance después de ganar el querido, perderlo o no querer: $$p^* = \frac{W_{nq} - W_-}{W_+ - W_-}.$$ Si $W$ es lineal en la diferencia de puntos, $W_\pm = W_0 \pm cQ$ y $W_{nq} = W_0 - cN$, y vuelve $p^* = \frac{Q - N}{2Q}$. Cerca de 30 o con la falta envido, $W$ está lejos de ser lineal: movete en el gráfico hacia los 30 y mirá cómo se separa de la regla en puntos.`,
          tex`The goal is winning the partido. Let $W(a, b)$ be your chance of winning it with $a$ points against $b$, with $W = 1$ on reaching 30. Calling $W_+$, $W_-$ and $W_{nq}$ your chance after winning the querido, losing it, or refusing: $$p^* = \frac{W_{nq} - W_-}{W_+ - W_-}.$$ If $W$ is linear in the point difference, $W_\pm = W_0 \pm cQ$ and $W_{nq} = W_0 - cN$, and $p^* = \frac{Q - N}{2Q}$ comes back. Near 30 or with the falta envido, $W$ is far from linear: move towards 30 on the chart and watch it leave the points rule.`,
        ),
        stat: "score",
      },
      {
        kind: "choice",
        prompt: l(
          "Vas 20 a 29 y el rival canta truco. ¿Desde qué chance de ganar la mano conviene querer?",
          "You trail 20 to 29 and the rival sings truco. From what chance of winning the mano should you accept?",
        ),
        options: [pct("0"), pct("25"), pct("50")],
        answer: 0,
        explain: l(
          tex`No querer le da 1 punto y llega a 30: $W_{nq} = 0$, igual que $W_-$. Entonces $p^* = \frac{0 - 0}{W_+ - 0} = 0$: querés siempre (y, si tenés con qué, retrucás). La regla en puntos diría 25 %.`,
          tex`Refusing gives them 1 point and they reach 30: $W_{nq} = 0$, the same as $W_-$. So $p^* = \frac{0 - 0}{W_+ - 0} = 0$: always accept (and retruco if you have the cards). The points rule would say 25%.`,
        ),
      },
      {
        kind: "info",
        title: l("La falta envido en malas", "Falta envido in malas"),
        body: l(
          tex`Con los dos en malas, la falta envido querida **define el partido** (11.9): $W_+ = 1$ y $W_- = 0$, así que $$p^* = W_{nq}.$$ Querés la falta si tu chance de ganar el envido supera tu chance de ganar el partido después de no quererla. Por eso es el arma del que va perdiendo: cuanto más chico es su $W$, más fácil le conviene jugarse todo.`,
          tex`With both in malas, an accepted falta envido **decides the partido** (11.9): $W_+ = 1$ and $W_- = 0$, so $$p^* = W_{nq}.$$ Accept the falta if your chance of winning the envido beats your chance of winning the partido after refusing it. That is why it's the trailing side's weapon: the smaller their $W$, the more easily risking everything pays.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Vas 5 a 14, los dos en malas. Cantaste envido y el rival contestó falta envido; no quererla le da 2 puntos (5 a 16), y estimás $W(5, 16) = 0{,}08$. ¿Desde qué chance de ganar el envido conviene querer?",
          "You trail 5 to 14, both in malas. You sang envido and the rival answered falta envido; refusing gives them 2 points (5 to 16), and you estimate $W(5, 16) = 0.08$. From what chance of winning the envido should you accept?",
        ),
        options: [pct("8"), pct("46"), pct("50")],
        answer: 0,
        explain: l(
          tex`$p^* = W_{nq} = W(5, 16) = 0{,}08$. Con 35 % de chance en el envido, querer te deja 35 % de ganar el partido contra 8 % de no querer. Contar en puntos (ganar 25, perder 16, no querido 2) lleva a otra respuesta y es un error: lo que importa es el partido.`,
          tex`$p^* = W_{nq} = W(5, 16) = 0.08$. With a 35% chance in the envido, accepting leaves you a 35% chance of winning the partido against 8% for refusing. Counting points (win 25, lose 16, refuse 2) leads elsewhere and is a mistake: what matters is the partido.`,
        ),
      },
      {
        kind: "info",
        title: l("Riesgo: la desigualdad de Jensen", "Risk: Jensen's inequality"),
        body: l(
          tex`Una apuesta justa en puntos ($\mathbb{E}[X] = 0$) no es neutral en partidos. Si $W$ es **convexa** en tus puntos donde estás (vas perdiendo lejos de 30), Jensen da $\mathbb{E}[W(a + X)] \ge W(a + \mathbb{E}[X]) = W(a)$: la varianza te favorece. Si es **cóncava** (vas ganando), $\mathbb{E}[W(a + X)] \le W(a)$: la varianza te perjudica. Quien va adelante busca manos chicas y seguras; quien va atrás, cantos grandes.`,
          tex`A fair bet in points ($\mathbb{E}[X] = 0$) isn't neutral in partidos. If $W$ is **convex** in your points where you stand (trailing, far from 30), Jensen gives $\mathbb{E}[W(a + X)] \ge W(a + \mathbb{E}[X]) = W(a)$: variance helps you. If it is **concave** (leading), $\mathbb{E}[W(a + X)] \le W(a)$: variance hurts you. The leader looks for small, safe manos; the trailer for big cantos.`,
        ),
      },
      {
        kind: "info",
        title: l("El derecho a subir", "The right to raise"),
        body: l(
          tex`Solo el equipo que aceptó la instancia anterior puede subir (12.1). Quien dice quiero se queda con una **opción**: retrucar más tarde, cuando sepa más (después de una ronda, por ejemplo). Una opción se ejerce solo si conviene, así que vale $\Delta \ge 0$ y $$\mathbb{E}[\text{quiero}] = (2p - 1)Q + \Delta.$$ El umbral real para querer un truco queda **debajo** de $\frac{Q - N}{2Q}$, y cantar primero tiene un costo oculto: le regalás la opción al rival.`,
          tex`Only the team that accepted the previous level may raise (12.1). Whoever says quiero keeps an **option**: raising later, when they know more (after a ronda, say). An option is used only when it pays, so it's worth $\Delta \ge 0$ and $$\mathbb{E}[\text{quiero}] = (2p - 1)Q + \Delta.$$ The real threshold for accepting a truco lies **below** $\frac{Q - N}{2Q}$, and singing first has a hidden cost: you hand the option to the rival.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "¿Por qué, a igual chance de ganar la mano, conviene querer un truco con algo menos que $\\frac{Q - N}{2Q} = 25\\,\\%$?",
          "Why, for the same chance of winning the mano, does accepting a truco pay with a bit less than $\\frac{Q - N}{2Q} = 25\\%$?",
        ),
        options: [
          l(
            "Porque quien quiere se queda con el derecho a retrucar",
            "Because whoever accepts keeps the right to retruco",
          ),
          l("Porque el mano gana las pardas", "Because the mano wins pardas"),
          l("Porque el truco no querido vale 1", "Because a refused truco is worth 1"),
        ],
        answer: 0,
        explain: l(
          tex`El derecho a subir es una opción de valor $\Delta \ge 0$ que se suma al querido (12.1). Las otras dos ya están en $p$ y en $N$.`,
          tex`The right to raise is an option worth $\Delta \ge 0$ added to accepting (12.1). The other two are already in $p$ and $N$.`,
        ),
      },
    ],
  },
  {
    id: "equilibrio",
    tier: "advanced",
    requires: ["probabilidad", "valor"],
    table: "both",
    title: l("Teoría de juegos: el farol en equilibrio", "Game theory: bluffing in equilibrium"),
    summary: l(
      "Estrategias mixtas, el principio de indiferencia, cuánto farolear y cuánto querer en equilibrio, explotar y ser explotado.",
      "Mixed strategies, the indifference principle, how often to bluff and to accept in equilibrium, exploiting and being exploited.",
    ),
    practice: { format: "pica_pica", mode: "strict" },
    steps: [
      {
        kind: "info",
        title: l("Equilibrio y estrategias mixtas", "Equilibrium and mixed strategies"),
        body: l(
          tex`Un **equilibrio de Nash** es un par de estrategias en el que ningún jugador gana cambiando solo la suya. Si cantás truco solo con buenas manos, el rival nunca quiere y tus buenas manos cobran poco; si cantás con todo, el rival siempre quiere. Toda estrategia pura es **explotable**, así que el equilibrio mezcla: un farol con cierta probabilidad. **Principio de indiferencia:** en un equilibrio mixto, cada acción que se juega con probabilidad positiva rinde lo mismo; si no, convendría dejar la peor.`,
          tex`A **Nash equilibrium** is a pair of strategies where neither player gains by changing only their own. If you sing truco only with good hands, the rival never accepts and your good hands earn little; if you sing with everything, the rival always accepts. Every pure strategy is **exploitable**, so the equilibrium mixes: a bluff with some probability. **Indifference principle:** in a mixed equilibrium every action played with positive probability earns the same; otherwise dropping the worse one would pay.`,
        ),
      },
      {
        kind: "info",
        title: l("El modelo polarizado", "The polarized model"),
        body: l(
          tex`Tu mano gana seguro (valor) o pierde seguro (farol); el rival tiene una mano que solo le gana a los faroles. La mano vale $B$; si cantás, querido vale $Q$ y no querido te da $N$. Sea $x$ la proporción de faroles entre tus cantos. El rival queda indiferente cuando $xQ - (1 - x)Q = -N$: $$x^* = \frac{Q - N}{2Q},$$ **exactamente su umbral para querer**. Tu farol queda indiferente con tirarte (perder $B$) cuando el rival no quiere con frecuencia $f$ tal que $fN - (1 - f)Q = -B$: $$f^* = \frac{Q - B}{Q + N},$$ así que el rival tiene que querer al menos $$1 - f^* = \frac{N + B}{Q + N}.$$`,
          tex`Your hand surely wins (value) or surely loses (bluff); the rival holds a hand that only beats bluffs. The mano is worth $B$; if you sing, querido is worth $Q$ and no querido gives you $N$. Let $x$ be the share of bluffs among your cantos. The rival is indifferent when $xQ - (1 - x)Q = -N$: $$x^* = \frac{Q - N}{2Q},$$ **exactly their threshold for accepting**. Your bluff is indifferent with giving up (losing $B$) when the rival refuses with frequency $f$ such that $fN - (1 - f)Q = -B$: $$f^* = \frac{Q - B}{Q + N},$$ so the rival must accept at least $$1 - f^* = \frac{N + B}{Q + N}.$$`,
        ),
        stat: "equilibrium",
      },
      {
        kind: "choice",
        prompt: l(
          "Truco desde una mano que vale 1 ($Q = 2$, $N = 1$, $B = 1$). En equilibrio, ¿cuántos faroles por cada truco con mano ganadora?",
          "Truco from a mano worth 1 ($Q = 2$, $N = 1$, $B = 1$). In equilibrium, how many bluffs for every truco with a winning hand?",
        ),
        options: [l("1 cada 1", "1 for 1"), l("1 cada 3", "1 for 3"), l("1 cada 7", "1 for 7")],
        answer: 1,
        explain: l(
          tex`$x^* = \frac{2 - 1}{2 \cdot 2} = \frac{1}{4}$ de los cantos son faroles, o sea $\frac{x^*}{1 - x^*} = \frac{1}{3}$: un farol cada tres trucos de valor.`,
          tex`$x^* = \frac{2 - 1}{2 \cdot 2} = \frac{1}{4}$ of the cantos are bluffs, so $\frac{x^*}{1 - x^*} = \frac{1}{3}$: one bluff for every three value trucos.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Te cantan retruco ($Q = 3$, $N = 2$, $B = 2$) y tu mano solo le gana a un farol. ¿Con qué frecuencia mínima tenés que querer para que el rival no gane faroleando?",
          "You are sung retruco ($Q = 3$, $N = 2$, $B = 2$) and your hand only beats a bluff. How often must you accept, at least, so the rival gains nothing by bluffing?",
        ),
        options: [pct("50"), pct("67"), pct("80")],
        answer: 2,
        explain: l(
          tex`$1 - f^* = \frac{N + B}{Q + N} = \frac{2 + 2}{3 + 2} = \frac{4}{5}$. Cuanto más alta la instancia, más barato es el farol en relación con lo que ya está en juego, y más seguido hay que pagarlo.`,
          tex`$1 - f^* = \frac{N + B}{Q + N} = \frac{2 + 2}{3 + 2} = \frac{4}{5}$. The higher the level, the cheaper the bluff relative to what is already at stake, and the more often it has to be called.`,
        ),
      },
      {
        kind: "info",
        title: l("Explotar y ser explotado", "Exploiting and being exploited"),
        body: l(
          tex`El valor de tu farol, $fN - (1 - f)Q$, es **lineal** en $f$: si el rival no quiere más que $f^*$, tu mejor respuesta es farolear con **todas** tus manos perdedoras; si menos, con ninguna. La estrategia de equilibrio garantiza el valor del juego contra cualquiera (en suma cero de dos jugadores, por el teorema minimax), pero no castiga los errores del rival; la mejor respuesta los castiga y a cambio queda expuesta. La **explotabilidad** de una estrategia es lo que le gana su mejor respuesta. En el laboratorio de bots se mide entrenando un "cazador" por RL contra un bot congelado.`,
          tex`Your bluff's value, $fN - (1 - f)Q$, is **linear** in $f$: if the rival refuses more than $f^*$, your best response is bluffing with **all** your losing hands; if less, with none. The equilibrium strategy guarantees the game's value against anyone (in two-player zero-sum games, by the minimax theorem), but doesn't punish the rival's mistakes; the best response punishes them and is exposed in turn. A strategy's **exploitability** is what its best response wins against it. The bot lab measures it by training a "hunter" with RL against a frozen bot.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival no quiere el truco la mitad de las veces ($Q = 2$, $N = 1$, $B = 1$). Con una mano que pierde seguro, ¿qué te conviene?",
          "The rival refuses the truco half the time ($Q = 2$, $N = 1$, $B = 1$). With a hand that surely loses, what should you do?",
        ),
        options: [
          l("No farolear nunca", "Never bluff"),
          l("Farolear 1 de cada 4 veces", "Bluff 1 time in 4"),
          l("Farolear siempre", "Always bluff"),
        ],
        answer: 2,
        explain: l(
          tex`$f = 0{,}5 > f^* = \frac{2 - 1}{2 + 1} = \frac{1}{3}$. Farolear vale $0{,}5 \cdot 1 - 0{,}5 \cdot 2 = -0{,}5$ contra $-1$ de tirarte: con una ganancia lineal en $f$, la mejor respuesta es pura. Mezclar solo tiene sentido contra un rival que también te explota.`,
          tex`$f = 0.5 > f^* = \frac{2 - 1}{2 + 1} = \frac{1}{3}$. Bluffing is worth $0.5 \cdot 1 - 0.5 \cdot 2 = -0.5$ against $-1$ for giving up: with a payoff linear in $f$, the best response is pure. Mixing only makes sense against a rival who exploits you back.`,
        ),
      },
      {
        kind: "info",
        title: l("Más allá del modelo", "Beyond the model"),
        body: l(
          tex`El truco real no es polarizado: una mano tiene chance entre 0 y 1, quedan rondas por jugar, hay subidas, el envido revela cartas y en mesa hay señas. El equilibrio se calcula sobre **conjuntos de información** (lo que un jugador sabe) con **CFR** (minimización del arrepentimiento contrafáctico): si el arrepentimiento promedio de los dos jugadores es a lo sumo $\varepsilon$, la estrategia promedio es un $2\varepsilon$-equilibrio, y CFR lo achica como $O(1/\sqrt{T})$ en $T$ iteraciones. En 3 contra 3 son dos equipos con información privada dentro de cada uno: las señas son un canal que el rival también puede leer, y por eso una seña puede ser falsa (C.1).`,
          tex`Real truco isn't polarized: a hand's chance lies between 0 and 1, rondas remain, there are raises, the envido reveals cards and at the table there are señas. The equilibrium is computed over **information sets** (what a player knows) with **CFR** (counterfactual regret minimization): if both players' average regret is at most $\varepsilon$, the average strategy is a $2\varepsilon$-equilibrium, and CFR shrinks it as $O(1/\sqrt{T})$ over $T$ iterations. Three against three is two teams with private information inside each: señas are a channel the rival can read too, which is why a seña may be false (C.1).`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "En un juego de suma cero de dos jugadores, una estrategia de equilibrio…",
          "In a two-player zero-sum game, an equilibrium strategy…",
        ),
        options: [
          l("Gana siempre", "Always wins"),
          l(
            "Garantiza al menos el valor del juego contra cualquier rival",
            "Guarantees at least the game's value against any rival",
          ),
          l("Le saca el máximo posible a cada rival", "Gets the most possible out of every rival"),
        ],
        answer: 1,
        explain: l(
          tex`Es el teorema minimax: $\max_\sigma \min_\tau u(\sigma, \tau) = \min_\tau \max_\sigma u(\sigma, \tau)$. El equilibrio asegura ese valor, sin perder ante nadie en promedio, pero contra un rival que comete errores la mejor respuesta saca más.`,
          tex`That's the minimax theorem: $\max_\sigma \min_\tau u(\sigma, \tau) = \min_\tau \max_\sigma u(\sigma, \tau)$. The equilibrium secures that value, losing to no one on average, but against a rival who makes mistakes the best response earns more.`,
        ),
      },
    ],
  },
];
