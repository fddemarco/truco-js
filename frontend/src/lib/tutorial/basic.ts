/**
 * The basic tier: the cards, the rounds, the tally, the envido and the truco, one against one.
 * Comments cite the rulebook's rules.
 */
import type { Level, Text } from "./levels";

const l = (es: string, en: string): Text => ({ es, en });
const practice = { format: "pica_pica", mode: "strict" } as const;

export const BASIC: Level[] = [
  {
    id: "cards",
    tier: "basic",
    card: "4o",
    title: l("Las cartas", "The cards"),
    summary: l("Qué carta le gana a cuál.", "Which card beats which."),
    practice,
    steps: [
      {
        // 5.1, Annex A
        kind: "info",
        title: l("El número engaña", "The number misleads"),
        body: l(
          "Se juega con 40 cartas españolas, sin 8 ni 9. Una carta más alta no siempre gana: en el truco cada una tiene su lugar en una escala propia.",
          "Truco uses 40 Spanish cards, with no 8s or 9s. A higher number doesn't always win: in truco every card has its own place on a ladder.",
        ),
        cards: "12o 7c 4b 1e",
      },
      {
        kind: "info",
        title: l("Las cuatro bravas", "The four top cards"),
        body: l(
          "Son las más fuertes, en este orden: **ancho de espadas**, **ancho de bastos**, **7 de espadas** y **7 de oros**.",
          "They are the strongest, in this order: **ancho of swords** (the 1), **ancho of clubs**, **7 of swords** and **7 of coins**.",
        ),
        cards: "1e 1b 7e 7o",
      },
      {
        kind: "round",
        plays: [
          ["you", "1b"],
          ["rival", "3e"],
        ],
        explain: l(
          "Al ancho de bastos solo le gana el de espadas.",
          "Only the ancho of swords beats the ancho of clubs.",
        ),
      },
      {
        kind: "round",
        plays: [
          ["you", "7o"],
          ["rival", "7e"],
        ],
        explain: l(
          "El 7 de espadas es la tercera brava; el de oros, la cuarta.",
          "The 7 of swords is the third top card; the 7 of coins, the fourth.",
        ),
      },
      {
        kind: "info",
        title: l("Los 3, los 2 y los otros anchos", "The 3s, the 2s and the other anchos"),
        body: l(
          "Debajo de las bravas vienen los **3**, después los **2** y después los **anchos falsos**, el de oros y el de copas.",
          "Below the top cards come the **3s**, then the **2s**, then the **false anchos**: the 1s of coins and cups.",
        ),
        cards: "3o 2c 1o",
      },
      {
        kind: "round",
        plays: [
          ["you", "2b"],
          ["rival", "1c"],
        ],
        explain: l(
          "El ancho de copas es falso: queda debajo de los 2.",
          "The ancho of cups is a false one: it ranks below the 2s.",
        ),
      },
      {
        kind: "info",
        title: l("De las figuras para abajo", "From the face cards down"),
        body: l(
          "Siguen el **12**, el **11** y el **10**. Al fondo quedan los **7 falsos** (copas y bastos), los **6**, los **5** y los **4**.",
          "Next are the **12**, the **11** and the **10**. At the bottom are the **false 7s** (cups and clubs), the **6s**, the **5s** and the **4s**.",
        ),
        cards: "12b 11e 10o 7c 6e 5b 4o",
      },
      {
        kind: "round",
        plays: [
          ["you", "7c"],
          ["rival", "12o"],
        ],
        explain: l(
          "El 7 de copas es falso: pierde contra cualquier figura.",
          "The 7 of cups is a false one: it loses to any face card.",
        ),
      },
      {
        // 7.6
        kind: "info",
        title: l("La parda", "The tie"),
        body: l(
          "Dos cartas del mismo escalón empatan, sin importar el palo. Ese empate se llama **parda**.",
          "Two cards on the same rung **tie**, whatever their suit.",
        ),
        cards: "3e 3o",
      },
      {
        kind: "round",
        plays: [
          ["you", "1o"],
          ["rival", "1c"],
        ],
        explain: l(
          "Los dos anchos falsos valen lo mismo: parda.",
          "Both false anchos are worth the same: tie.",
        ),
      },
    ],
  },
  {
    id: "rounds",
    tier: "basic",
    card: "5c",
    title: l("Las rondas", "The rounds"),
    summary: l("Cómo se gana una mano.", "How a hand is won."),
    practice,
    steps: [
      {
        kind: "info",
        title: l("Dos de tres", "Two out of three"),
        body: l(
          "Cada jugador recibe 3 cartas y tira una por **ronda**. El que gana dos rondas se lleva la **mano**.",
          "Each player gets 3 cards and plays one per **round**. Whoever wins two rounds takes the **hand**.",
        ),
        cards: "1e 7o 3c",
      },
      {
        kind: "hand",
        rounds: ["you", "rival", "rival"],
        takenBy: "you",
        explain: l("Dos rondas de tres para el rival.", "Two rounds out of three for the rival."),
      },
      {
        // 7.1, 7.2, 7.6
        kind: "info",
        title: l("Quién empieza", "Who leads"),
        body: l(
          "En la primera ronda tira primero el jugador **mano**, el que está a la derecha del que reparte. Después empieza el que ganó la ronda anterior. Si fue parda, vuelve a empezar el mano.",
          "In the first round the **opener**, to the dealer's right, plays first. After that, the winner of the last round leads. If it was a tie, the opener leads again.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival es mano. Ganaste la primera ronda. ¿Quién empieza la segunda?",
          "The rival leads. You won the first round. Who leads the second?",
        ),
        options: [l("Vos", "You"), l("El rival", "The rival")],
        answer: 0,
        explain: l(
          "El que gana una ronda empieza la siguiente.",
          "Whoever wins a round leads the next one.",
        ),
      },
      {
        // 7.6
        kind: "info",
        title: l("Parda en la primera", "A tie first"),
        body: l(
          "Si la primera ronda es parda, la segunda decide la mano. Si esa también es parda, decide la tercera.",
          "If the first round is a tie, the second decides the hand. If that is a tie too, the third decides.",
        ),
      },
      {
        kind: "hand",
        rounds: ["tie", "rival"],
        takenBy: "you",
        explain: l(
          "Con la primera parda, gana la mano el que gana la segunda.",
          "After a tie first, whoever wins the second takes the hand.",
        ),
      },
      {
        // 7.6
        kind: "info",
        title: l("Parda más tarde", "A tie later"),
        body: l(
          "Si la parda llega después, gana el que ganó la **primera**. Y si las tres son pardas, gana el **mano**.",
          "If the tie comes later, the winner of the **first** round takes it. And if all three are ties, the **opener** does.",
        ),
      },
      {
        kind: "hand",
        rounds: ["you", "tie"],
        takenBy: "rival",
        explain: l(
          "Ganaste la primera, y después hubo parda.",
          "You won the first, and then there was a tie.",
        ),
      },
      {
        kind: "hand",
        rounds: ["rival", "you", "tie"],
        takenBy: "you",
        explain: l(
          "Una ronda cada uno y parda: gana el de la primera, aunque el mano seas vos.",
          "One round each and a tie: the winner of the first takes it, even though you lead.",
        ),
      },
      {
        kind: "hand",
        rounds: ["tie", "tie", "tie"],
        takenBy: "rival",
        explain: l("Tres pardas: gana el mano.", "Three ties: the opener wins."),
      },
      {
        // 1.3, 1.4, 12.2
        kind: "info",
        title: l("Hasta 30", "Up to 30"),
        body: l(
          "Una mano sin cantos vale **1 punto**, y el partido se gana con **30**. Los primeros 15 son las **malas**; los otros 15, las **buenas**. Para llegar antes hay que cantar.",
          "A hand with no calls is worth **1 point**, and **30** win the match. The first 15 are the **lower half**; the other 15, the **upper half**. To get there sooner, you have to sing.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Nadie cantó nada y ganaste la mano. ¿Cuántos puntos sumás?",
          "Nobody sang and you won the hand. How many points do you get?",
        ),
        options: [l("1", "1"), l("2", "2"), l("3", "3")],
        answer: 0,
        explain: l("Sin truco, la mano vale 1.", "Without truco, the hand is worth 1."),
      },
    ],
  },
  {
    id: "tally",
    tier: "basic",
    card: "6b",
    title: l("El tanto", "The tally"),
    summary: l("Contar tus cartas para el envido.", "Counting your cards for the envido."),
    practice,
    steps: [
      {
        // 11.1
        kind: "info",
        title: l("20 más las dos cartas", "20 plus both cards"),
        body: l(
          "El **tanto** es lo que vale tu mano para el envido. Con dos cartas del mismo palo son 20 más las dos. Acá: 20 + 7 + 6 = **33**, el máximo.",
          "The **tally** is what your hand is worth for the envido. Two cards of one suit make 20 plus both. Here: 20 + 7 + 6 = **33**, the maximum.",
        ),
        cards: "7e 6e 3b",
      },
      { kind: "tally", hand: "3b 5b 1c", explain: l("20 + 3 + 5.", "20 + 3 + 5.") },
      {
        kind: "info",
        title: l("Las figuras valen 0", "Face cards count 0"),
        body: l(
          "El 10, el 11 y el 12 no suman nada. Dos figuras del mismo palo dan **20** justo.",
          "The 10, the 11 and the 12 add nothing. Two face cards of one suit make exactly **20**.",
        ),
        cards: "11b 10b 4e",
      },
      { kind: "tally", hand: "12o 5o 1c", explain: l("20 + 0 + 5.", "20 + 0 + 5.") },
      {
        kind: "info",
        title: l("Tres palos distintos", "Three different suits"),
        body: l(
          "Si no se repite ningún palo, cuenta solo la carta más alta. Esta mano tiene **7**.",
          "If no suit repeats, only the highest card counts. This hand has **7**.",
        ),
        cards: "7c 5b 2o",
      },
      {
        kind: "tally",
        hand: "12e 11c 10o",
        explain: l(
          "Tres palos distintos, y las figuras valen 0.",
          "Three different suits, and face cards count 0.",
        ),
      },
      {
        // 1.6, 11.1
        kind: "info",
        title: l("Tres del mismo palo", "Three of one suit"),
        body: l(
          "Se usan las dos que más suman. Acá, el 7 y el 4: **31**. No se juega con flor.",
          "The two that add up to the most count. Here, the 7 and the 4: **31**. There is no flor.",
        ),
        cards: "7c 4c 1c",
      },
      { kind: "tally", hand: "3o 6o 2o", explain: l("20 + 6 + 3.", "20 + 6 + 3.") },
      { kind: "tally", hand: "7b 1e 4b", explain: l("20 + 7 + 4.", "20 + 7 + 4.") },
      {
        kind: "info",
        title: l("¿Es mucho?", "Is it a lot?"),
        body: l(
          "Cada barra muestra cuántas manos tienen ese tanto **o más**.",
          "Each bar shows how many hands have that tally **or more**.",
        ),
        stat: "tallyChart",
      },
    ],
  },
  {
    id: "envido",
    tier: "basic",
    card: "7c",
    title: l("El envido", "The envido"),
    summary: l("Apostar a quién tiene más tanto.", "Betting on who has more tally."),
    practice,
    steps: [
      {
        // 11.2
        kind: "info",
        title: l("La primera apuesta", "The first bet"),
        body: l(
          "El **envido** es una apuesta a quién tiene más tanto. No importa quién gane las rondas. Se canta en la primera, mientras quede alguien por tirar.",
          "The **envido** is a bet on who has more tally. Who wins the rounds doesn't matter. It is sung in the first one, while someone still has to play.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Sos mano y ya tiraste tu primera carta. El rival, no. ¿Puede cantar envido?",
          "You lead and have played your first card. The rival hasn't. Can they sing envido?",
        ),
        options: [l("Sí", "Yes"), l("No, es tarde", "No, it's too late")],
        answer: 0,
        explain: l(
          "Se puede hasta que tire el último de la primera ronda.",
          "It can be sung until the last player of the first round plays.",
        ),
      },
      {
        // Annex B
        kind: "info",
        title: l("Quiero o no quiero", "Quiero or no quiero"),
        body: l(
          "Si el rival dice **no quiero**, cobrás 1 punto. Si dice **quiero**, el que tiene más tanto cobra 2. También puede subir la apuesta.",
          "If the rival says **no quiero**, you get 1 point. If they say **quiero**, whoever has more tally gets 2. They can also raise the bet.",
        ),
      },
      {
        // Annex B.2
        kind: "info",
        title: l("Subir la apuesta", "Raising the bet"),
        body: l(
          "Otro **envido** suma 2 y un **real envido** suma 3. Querido, se cobra todo. No querido, lo que había antes del último canto.",
          "Another **envido** adds 2 and a **real envido** adds 3. Accepted, it all counts. Not accepted, it pays what was there before the last call.",
        ),
        stat: "envidoPoints",
      },
      {
        kind: "envido",
        chain: ["envido", "real_envido"],
        accepted: true,
        explain: l("2 + 3.", "2 + 3."),
      },
      {
        kind: "envido",
        chain: ["envido", "envido"],
        accepted: false,
        explain: l(
          "Se cobra lo anterior al último canto: el primer envido.",
          "It pays what came before the last call: the first envido.",
        ),
      },
      {
        kind: "envido",
        chain: ["envido", "envido", "real_envido"],
        accepted: true,
        explain: l("2 + 2 + 3.", "2 + 2 + 3."),
      },
      {
        // 11.4, 11.5, 11.6
        kind: "info",
        title: l("Quién lo gana", "Who wins it"),
        body: l(
          "El mano dice su tanto primero. El otro dice el suyo si es mejor; si no, dice **son buenas** y pierde sin mostrar. En un empate gana el mano.",
          "The opener says their tally first. The other says theirs if it is better; if not, they say **son buenas** and lose without showing. A tie goes to the opener.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival es mano y dice 28. Vos también tenés 28. ¿Quién gana?",
          "The rival leads and says 28. You have 28 too. Who wins?",
        ),
        options: [l("Vos", "You"), l("El rival", "The rival"), l("Nadie", "Nobody")],
        answer: 1,
        explain: l("El empate es del mano.", "A tie goes to the opener."),
      },
      {
        // 11.9
        kind: "info",
        title: l("La falta envido", "The falta envido"),
        body: l(
          "Con los dos en malas, el que gana la falta **gana el partido**. Si alguno está en buenas, vale lo que le falta para 30 al que va ganando.",
          "With both in the lower half, whoever wins the falta **wins the match**. If anyone is in the upper half, it is worth what the leader needs to reach 30.",
        ),
      },
      {
        kind: "envido",
        chain: ["falta_envido"],
        accepted: true,
        scores: [22, 18],
        explain: l("Al que va ganando le faltan 8 para 30.", "The leader needs 8 to reach 30."),
      },
      {
        kind: "envido",
        chain: ["envido", "falta_envido"],
        accepted: true,
        scores: [9, 12],
        explain: l(
          "Los dos en malas: el ganador pasa de 9 a 30.",
          "Both in the lower half: the winner goes from 9 to 30.",
        ),
      },
    ],
  },
  {
    // 11.6: the hand wins ties, so a tally leading wins what one more wins playing last.
    id: "opener-last",
    tier: "basic",
    card: "7b",
    title: l("Mano o pie", "Opening or last"),
    summary: l("Cuánta chance te da tu tanto.", "How good a chance your tally gives you."),
    practice,
    steps: [
      {
        kind: "info",
        title: l("Un punto más", "One more point"),
        body: l(
          "El mano gana los empates. Por eso ser mano es como tener **un punto más**: 27 de mano gana lo mismo que 28 de pie.",
          "The opener wins ties. That makes opening like having **one more point**: 27 leading wins as often as 28 playing last.",
        ),
        stat: "openerLast",
      },
      {
        kind: "choice",
        prompt: l(
          "Sos mano y tenés 25. A ojo, ¿qué chance tenés de ganar el envido?",
          "You lead with 25. Roughly, what is your chance of winning the envido?",
        ),
        options: [l("56 %", "56%"), l("68 %", "68%"), l("80 %", "80%")],
        answer: 1,
        explain: l(
          "22 es 50 %. Tres puntos más, a 6 % cada uno: 68 %.",
          "22 is 50%. Three points more, at 6% each: 68%.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ahora tenés 26, pero sos pie. ¿Qué chance tenés?",
          "Now you have 26, but you play last. What is your chance?",
        ),
        options: [l("62 %", "62%"), l("68 %", "68%"), l("74 %", "74%")],
        answer: 1,
        explain: l(
          "De pie contás un punto menos: 26 vale como 25 de mano.",
          "Playing last you count one point less: 26 is worth 25 leading.",
        ),
      },
      {
        kind: "choice",
        prompt: l("Sos mano con 30. ¿Qué chance tenés?", "You lead with 30. What is your chance?"),
        options: [l("83 %", "83%"), l("92 %", "92%"), l("100 %", "100%")],
        answer: 1,
        explain: l(
          "27 es 83 %. Desde ahí cada punto suma 3 %: 92 %. La cuenta exacta da 94 %.",
          "27 is 83%. From there each point adds 3%: 92%. The exact count gives 94%.",
        ),
      },
    ],
  },
  {
    id: "truco",
    tier: "basic",
    card: "10e",
    title: l("El truco", "The truco"),
    summary: l("Subir lo que vale la mano.", "Raising what the hand is worth."),
    practice,
    steps: [
      {
        // 12.1, 12.2
        kind: "info",
        title: l("Un punto por escalón", "One point per step"),
        body: l(
          "El **truco** sube lo que vale la mano, y se puede cantar en cualquier ronda. Después vienen el **retruco** y el **vale cuatro**. No querer paga el escalón anterior.",
          "The **truco** raises what the hand is worth, and can be sung in any round. After it come **retruco** and **vale cuatro**. Refusing pays the step before.",
        ),
        stat: "trucoPoints",
      },
      {
        kind: "choice",
        prompt: l(
          "Cantás truco, el rival quiere y gana la mano. ¿Cuántos puntos suma?",
          "You sing truco, the rival accepts and wins the hand. How many points do they get?",
        ),
        options: [l("1", "1"), l("2", "2"), l("3", "3")],
        answer: 1,
        explain: l(
          "Truco querido: 2 para el que gana la mano.",
          "Truco accepted: 2 for whoever wins the hand.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Cantaste truco y el rival contestó retruco. Decís no quiero. ¿Cuántos puntos suma?",
          "You sang truco and the rival answered retruco. You say no quiero. How many points do they get?",
        ),
        options: [l("1", "1"), l("2", "2"), l("3", "3")],
        answer: 1,
        explain: l(
          "Al subir, quiso tu truco. No querer el retruco paga ese truco: 2.",
          "By raising, they accepted your truco. Refusing the retruco pays that truco: 2.",
        ),
      },
      {
        // 12.1
        kind: "info",
        title: l("Quién puede subir", "Who may raise"),
        body: l(
          "Solo sube el que **quiso** el canto anterior. Si querés el truco, el retruco es tuyo: podés cantarlo enseguida o más tarde.",
          "Only the side that **accepted** the last call may raise. If you accept the truco, the retruco is yours: sing it at once or later.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival cantó truco y dijiste quiero. ¿Quién puede cantar retruco?",
          "The rival sang truco and you said quiero. Who may sing retruco?",
        ),
        options: [l("Vos", "You"), l("El rival", "The rival"), l("Cualquiera", "Either")],
        answer: 0,
        explain: l("Sube el que quiso.", "The side that accepted may raise."),
      },
      {
        // 11.11
        kind: "info",
        title: l("El envido está primero", "The envido comes first"),
        body: l(
          "Si te cantan truco en la primera ronda, podés contestar **envido**. Se resuelve el envido y después respondés el truco. Si ya dijiste quiero, es tarde.",
          "If you are sung truco in the first round, you can answer **envido**. The envido is settled, and then you answer the truco. Once you have said quiero, it's too late.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "El rival arranca cantando truco. ¿Qué contestás?",
          "The rival starts by singing truco. What do you answer?",
        ),
        hand: "6b 5b 12o",
        options: [l("Envido", "Envido"), l("Quiero", "Quiero"), l("Me voy al mazo", "Fold")],
        answer: 0,
        explain: l(
          "Tenés 31 de tanto y cartas flojas para las rondas. Jugá primero donde sos fuerte.",
          "You have a tally of 31 and weak cards for the rounds. Play first where you are strong.",
        ),
      },
      {
        // 8.3, 8.5
        kind: "info",
        title: l("Irse al mazo", "Folding"),
        body: l(
          "Es abandonar la mano. El rival cobra lo que vale en ese momento: 1 sin truco, 2 con truco querido. Un canto sin contestar queda como no querido.",
          "It means giving up the hand. The rival gets what it is worth at that moment: 1 without truco, 2 with truco accepted. An unanswered call counts as refused.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Con el truco querido, te vas al mazo. ¿Cuántos puntos suma el rival?",
          "The truco is accepted and you fold. How many points does the rival get?",
        ),
        options: [l("1", "1"), l("2", "2"), l("3", "3")],
        answer: 1,
        explain: l("La mano ya valía 2.", "The hand was already worth 2."),
      },
    ],
  },
];
