/**
 * The intermediate tier: the table of six, pica-pica, playing the cards, when to accept, when
 * to bluff, and the interactive table. Comments cite the rulebook's rules.
 */
import type { Level, Text } from "./levels";

const l = (es: string, en: string): Text => ({ es, en });
/** TeX without doubled backslashes. Never write `${` inside: it would interpolate. */
const tex = String.raw;
const duel = { format: "pica_pica", mode: "strict" } as const;

export const INTERMEDIATE: Level[] = [
  {
    id: "teams",
    tier: "intermediate",
    card: "11o",
    title: l("Tres contra tres", "Three against three"),
    summary: l("La mesa de seis y las señas.", "The table of six, and the signals."),
    practice: { format: "full_table", mode: "strict" },
    steps: [
      {
        // 1.2, 3.5, 7.1
        kind: "info",
        title: l("La mesa de seis", "The table of six"),
        body: l(
          "Los dos equipos se sientan **intercalados**: tenés un rival a cada lado y otro enfrente. Se juega hacia la derecha. El último en tirar es el **pie**.",
          "The two teams sit **alternately**: you have a rival on each side and another across. Play moves to the right, from the **opener** to the **last**.",
        ),
      },
      {
        // 7.3
        kind: "info",
        title: l("La ronda es del equipo", "The round is the team's"),
        body: l(
          "La gana el equipo de la carta más alta. Si dos compañeros empatan arriba, igual es de ellos. Solo hay parda cuando empatan rivales.",
          "The team with the highest card takes it. If two teammates tie on top, it is still theirs. Only rivals can make a tie.",
        ),
      },
      {
        kind: "round",
        plays: [
          ["you", "3o"],
          ["rival", "2e"],
          ["partner", "3b"],
          ["rival", "1c"],
          ["partner", "7c"],
          ["rival", "12e"],
        ],
        explain: l("Los dos 3 son de tu equipo.", "Both 3s are your team's."),
      },
      {
        kind: "round",
        plays: [
          ["you", "3o"],
          ["rival", "3e"],
          ["partner", "2c"],
          ["rival", "1o"],
          ["partner", "12b"],
          ["rival", "4c"],
        ],
        explain: l(
          "Los dos 3 son de equipos distintos: parda.",
          "The two 3s belong to different teams: tie.",
        ),
      },
      {
        // 11.4, 11.5
        kind: "info",
        title: l("El envido entre seis", "The envido among six"),
        body: l(
          "Cuenta el **mejor tanto de cada equipo**. Se declara desde el mano hacia la derecha, y el que no supera lo dicho puede decir **son buenas**.",
          "The **best tally of each team** counts. Players declare from the opener to the right, and whoever can't beat what was said may say **son buenas**.",
        ),
      },
      {
        // 8.5, 10.1, 10.4
        kind: "info",
        title: l("Uno contesta por todos", "One answers for all"),
        body: l(
          "Cualquiera puede decir **quiero** o **no quiero** por el equipo, y vale lo primero que se diga. «Dale» y «sí» no son respuestas.",
          "Anyone may say **quiero** or **no quiero** for the team, and the first answer counts. “Dale” and “sí” are not answers.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Les cantan truco. Tu compañero dice «queremos» y vos, después, «no queremos». ¿Qué vale?",
          "Your team is sung truco. Your partner says “quiero” and then you say “no quiero”. What counts?",
        ),
        options: [l("Queremos", "Quiero"), l("No queremos", "No quiero"), l("Nada", "Neither")],
        answer: 0,
        explain: l("Vale la primera respuesta.", "The first answer counts."),
      },
      {
        // Annex C
        kind: "info",
        title: l("Las señas", "The signals"),
        body: l(
          "Con un gesto le contás a un compañero qué carta tenés. Los rivales también lo ven, y puede ser **mentira**. Levantar las cejas es el ancho de espadas.",
          "A gesture tells a teammate which card you hold. The rivals see it too, and it may be a **lie**. Raised eyebrows mean the ancho of swords.",
        ),
        signal: "signal_01",
      },
      {
        kind: "choice",
        prompt: l(
          "Tu compañero guiña el ojo. ¿Qué tiene?",
          "Your partner winks. What do they have?",
        ),
        signal: "signal_02",
        options: [
          l("El ancho de bastos", "The ancho of clubs"),
          l("Un 2", "A 2"),
          l("Un 3", "A 3"),
        ],
        answer: 0,
        explain: l(
          "Las cejas son el ancho de espadas; el guiño, el de bastos.",
          "The eyebrows are the ancho of swords; the wink, the ancho of clubs.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ahora se muerde el labio de abajo. ¿Qué tiene?",
          "Now they bite their lower lip. What do they have?",
        ),
        signal: "signal_05",
        options: [l("Un 2", "A 2"), l("Un 3", "A 3"), l("Buen envido", "A good envido")],
        answer: 1,
        explain: l(
          "Morderse el labio es un 3. El 2 es un beso, y el buen envido se avisa frunciendo la nariz.",
          "Biting the lip is a 3. A 2 is a kiss, and a good envido is a wrinkled nose.",
        ),
      },
    ],
  },
  {
    id: "rulebook",
    tier: "intermediate",
    card: "12c",
    title: l("Pica-pica", "Pica-pica"),
    summary: l("Los duelos dentro del partido.", "The duels inside the match."),
    practice: { format: "rulebook", mode: "strict" },
    steps: [
      {
        // 15.1
        kind: "info",
        title: l("Cuándo se juega", "When it is played"),
        body: l(
          "El partido arranca con manos **redondas**, los seis juntos. Cuando un equipo llega a **5**, se alternan una de pica-pica y una redonda. Desde los **25**, son todas redondas.",
          "The match starts with **full tables**, all six together. Once a team reaches **5**, pica-pica and full table alternate. From **25** on, they are all full tables.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Van 4 a 3. Tu equipo gana una redonda con truco querido. ¿Qué viene?",
          "It's 4 to 3. Your team wins a full table with truco accepted. What comes next?",
        ),
        options: [l("Una redonda", "A full table"), l("Un pica-pica", "A pica-pica")],
        answer: 1,
        explain: l("Pasaron los 5: llegaron a 6.", "You went past 5: you have 6."),
      },
      {
        kind: "choice",
        prompt: l(
          "Termina un pica-pica y van 26 a 20. ¿Qué viene?",
          "A pica-pica ends at 26 to 20. What comes next?",
        ),
        options: [l("Una redonda", "A full table"), l("Un pica-pica", "A pica-pica")],
        answer: 0,
        explain: l("Desde los 25 son todas redondas.", "From 25 on, they are all full tables."),
      },
      {
        // 15.2, 15.3, 15.4
        kind: "info",
        title: l("Tres duelos", "Three duels"),
        body: l(
          "Se reparte una sola vez y se juegan tres duelos, uno detrás de otro. En cada uno se enfrentan dos rivales sentados frente a frente, con su propio envido y su propio truco.",
          "There is a single deal and three duels, one after another. Each is between two rivals sitting face to face, with its own envido and truco.",
        ),
      },
      {
        // 11.9, 15.8
        kind: "info",
        title: l("La falta vale 6", "The falta is worth 6"),
        body: l(
          "En un duelo de pica-pica, la falta envido querida vale siempre **6 puntos**, vaya como vaya el partido.",
          "In a pica-pica duel, a falta envido accepted is always worth **6 points**, whatever the score.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Van 10 a 12 y en un duelo se quiere la falta envido. ¿Cuánto vale?",
          "It's 10 to 12 and a falta envido is accepted in a duel. What is it worth?",
        ),
        options: [l("6", "6"), l("18", "18"), l("20", "20")],
        answer: 0,
        explain: l(
          "En pica-pica no se mira el tanteador: son 6.",
          "Pica-pica doesn't look at the score: it is 6.",
        ),
      },
      {
        // 15.6
        kind: "info",
        title: l("Los demás, callados", "Everyone else, quiet"),
        body: l(
          "Mientras dos juegan, los otros cuatro no pueden hacer señas ni aconsejar. Si lo hacen, los puntos del duelo van para el rival y el equipo recibe una **advertencia**.",
          "While two play, the other four may not make signals or give advice. If they do, the duel's points go to the rival and the team gets a **warning**.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Tu compañero juega su duelo y le hacés una seña. ¿Qué pasa?",
          "Your partner is playing their duel and you make them a signal. What happens?",
        ),
        options: [
          l("Nada: las señas valen siempre", "Nothing: signals are always allowed"),
          l("Pierden los puntos del duelo", "You lose the duel's points"),
          l("Se juega el duelo de nuevo", "The duel is played again"),
        ],
        answer: 1,
        explain: l(
          "Es interferencia: los puntos van para el rival, y hay advertencia.",
          "That is interference: the points go to the rival, with a warning.",
        ),
      },
    ],
  },
  {
    id: "strategy",
    tier: "intermediate",
    card: "1c",
    title: l("Jugar las cartas", "Playing your cards"),
    summary: l("Qué tirar primero y qué guardar.", "What to play first and what to keep."),
    practice: duel,
    steps: [
      {
        kind: "info",
        title: l("Qué te suele tocar", "What you are usually dealt"),
        body: l(
          "Las cartas buenas salen poco. La mitad de las manos no tiene un 3 ni nada mejor, y dos bravas juntas son una rareza.",
          "Good cards are scarce. Half of all hands have no 3 or anything better, and two top cards together are a rarity.",
        ),
        stat: "cardOdds",
      },
      {
        kind: "info",
        title: l("Ganá barato", "Win cheaply"),
        body: l(
          "Si el rival ya tiró, ganale con la **más baja que alcance** y guardá las altas. Si no le podés ganar, tirá la peor.",
          "If the rival has already played, win with the **lowest card that is enough** and keep the high ones. If you can't win, play your worst.",
        ),
      },
      {
        kind: "choice",
        prompt: l("¿Qué tirás?", "What do you play?"),
        hand: "3e 2o 6c",
        table: [["rival", "11b"]],
        cardOptions: "3e 2o 6c",
        answer: 1,
        explain: l(
          "El 2 alcanza para ganarle al 11, y te guardás el 3.",
          "The 2 is enough to beat the 11, and you keep the 3.",
        ),
      },
      {
        kind: "choice",
        prompt: l("¿Y ahora?", "And now?"),
        hand: "1b 3e 4c",
        table: [["rival", "7o"]],
        cardOptions: "1b 3e 4c",
        answer: 0,
        explain: l(
          "Solo el ancho de bastos le gana al 7 de oros.",
          "Only the ancho of clubs beats the 7 of coins.",
        ),
      },
      {
        kind: "choice",
        prompt: l("¿Y contra el ancho?", "And against the ancho?"),
        hand: "3b 11o 5e",
        table: [["rival", "1b"]],
        cardOptions: "3b 11o 5e",
        answer: 2,
        explain: l(
          "Ninguna le gana. Tirá el 5 y guardá las otras dos.",
          "None of them wins. Play the 5 and keep the other two.",
        ),
      },
      {
        // 7.6
        kind: "info",
        title: l("La primera pesa más", "The first one weighs more"),
        body: l(
          "El que gana la primera ronda se queda con la mano si después hay una parda. Y si la primera es parda, todo se decide en la segunda: tirá **la más alta**.",
          "Whoever wins the first round keeps the hand if a tie comes later. And if the first is a tie, everything is decided in the second: play **your highest**.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "La primera fue parda y empezás la segunda. ¿Qué tirás?",
          "The first was a tie and you lead the second. What do you play?",
        ),
        hand: "1e 5b",
        cardOptions: "1e 5b",
        answer: 0,
        explain: l(
          "El que gana esta ronda gana la mano, y al ancho de espadas no le gana nadie.",
          "Whoever wins this round wins the hand, and nothing beats the ancho of swords.",
        ),
      },
    ],
  },
  {
    id: "bets",
    tier: "intermediate",
    card: "1o",
    title: l("¿Canto o quiero?", "Sing or accept?"),
    summary: l(
      "Qué chance necesita el que canta y el que contesta.",
      "What chance the one singing needs, and the one answering.",
    ),
    practice: duel,
    steps: [
      {
        kind: "info",
        title: l("¿Alguien tiene más?", "Does anyone have more?"),
        body: l(
          "El mismo tanto vale menos contra tres rivales que contra uno. Buscá el tuyo en el gráfico.",
          "The same tally is worth less against three rivals than against one. Find yours on the chart.",
        ),
        stat: "tallyRivals",
      },
      {
        kind: "info",
        title: l("No querer también cuesta", "Refusing costs too"),
        body: l(
          "Te cantan truco en cuatro manos. Si no querés ninguno, perdés 4 puntos. Si los querés todos y ganás uno solo, perdés los mismos 4: sumás 2 y perdés 6. Con más de **una de cada cuatro**, quiero.",
          "You are sung truco in four hands. Refuse them all and you lose 4 points. Accept them all and win just one, and you lose the same 4: you get 2 and lose 6. With more than **one in four**, quiero.",
        ),
        stat: "breakEven",
      },
      {
        kind: "info",
        title: l("La cuenta", "The sum"),
        body: l(
          tex`Si querido vale $Q$ y no querido $N$, hace falta una chance de $$\frac{Q - N}{2Q}.$$ Cuanto más cuesta no querer, menos chance hace falta.`,
          tex`If accepted is worth $Q$ and not accepted $N$, you need a chance of $$\frac{Q - N}{2Q}.$$ The more refusing costs, the less chance you need.`,
        ),
        stat: "needed",
      },
      {
        kind: "choice",
        prompt: l(
          "Te cantan real envido: querido 3, no querido 1. ¿Desde qué chance conviene querer?",
          "You are sung real envido: accepted 3, not accepted 1. From what chance does accepting pay?",
        ),
        options: [l("25 %", "25%"), l("33 %", "33%"), l("50 %", "50%")],
        answer: 1,
        explain: l(
          tex`$\frac{3 - 1}{2 \cdot 3} = \frac{1}{3}$.`,
          tex`$\frac{3 - 1}{2 \cdot 3} = \frac{1}{3}$.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Te cantan vale cuatro: querido 4, no querido 3. ¿Desde qué chance conviene querer?",
          "You are sung vale cuatro: accepted 4, not accepted 3. From what chance does accepting pay?",
        ),
        options: [l("12,5 %", "12.5%"), l("25 %", "25%"), l("50 %", "50%")],
        answer: 0,
        explain: l(
          tex`$\frac{4 - 3}{2 \cdot 4} = \frac{1}{8}$. No querer ya cuesta 3.`,
          tex`$\frac{4 - 3}{2 \cdot 4} = \frac{1}{8}$. Refusing already costs 3.`,
        ),
      },
      {
        // 11.9, 12.1
        kind: "info",
        title: l("Con mano segura, subí", "With a sure hand, raise"),
        body: l(
          "Si no podés perder, no digas solo quiero: contestá más alto. Con los dos en malas, la **falta envido** juega el partido entero.",
          "If you can't lose, don't just say quiero: answer higher. With both in the lower half, the **falta envido** plays for the whole match.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Vas 3 a 14. Sos mano y te cantan envido. ¿Qué contestás?",
          "You trail 3 to 14. You lead and are sung envido. What do you answer?",
        ),
        hand: "7e 6e 4o",
        options: [
          l("Quiero", "Quiero"),
          l("Real envido", "Real envido"),
          l("Falta envido", "Falta envido"),
        ],
        answer: 2,
        explain: l(
          "Con 33 siendo mano no perdés nunca. Si quiere, ganás el partido; si no quiere, sumás 2.",
          "With 33 leading you can't lose. If they accept you win the match; if they refuse, you get 2.",
        ),
      },
      {
        kind: "info",
        title: l("Ahora cantás vos", "Now you sing"),
        body: l(
          "El rival te quiere siempre: tu truco duplica lo que se juega. En cuatro manos, si ganás tres sumás 4 en vez de 2. Si ganás una, perdés 4 en vez de 2. Cantá si ganás más de la **mitad**.",
          "The rival always accepts, so your truco doubles what is played for. In four hands, win three and you get 4 instead of 2. Win one and you lose 4 instead of 2. Sing if you win more than **half**.",
        ),
        stat: "singValue",
      },
      {
        kind: "choice",
        prompt: l(
          "Tenés 40 % de chance y el rival quiere siempre. ¿Cantás truco?",
          "You have a 40% chance and the rival always accepts. Do you sing truco?",
        ),
        options: [l("Sí", "Yes"), l("No", "No")],
        answer: 1,
        explain: l(
          "Callado perdés 0,2 por mano; cantando, 0,4. No sos favorito.",
          "Quiet, you lose 0.2 per hand; singing, 0.4. You aren't the favourite.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Con el mismo 40 %, ahora el truco te lo cantan a vos. ¿Querés?",
          "With the same 40%, now you are the one being sung truco. Do you accept?",
        ),
        options: [l("Sí", "Yes"), l("No", "No")],
        answer: 0,
        explain: l(
          "Queriendo perdés 0,4 por mano; si no querés, 1. El que canta necesita 50 %; el que contesta, 25 %.",
          "Accepting loses 0.4 per hand; refusing, 1. The one singing needs 50%; the one answering, 25%.",
        ),
      },
    ],
  },
  {
    id: "bluff",
    tier: "intermediate",
    card: "2b",
    title: l("El farol", "Bluffing"),
    summary: l("Cantar con una mano que no gana.", "Singing with a hand that can't win."),
    practice: duel,
    steps: [
      {
        kind: "info",
        title: l("Mentir con el truco", "Lying with the truco"),
        body: l(
          "Con una mano perdida, callado perdés 1. Si cantás truco y el rival no quiere, **ganás 1**. Si quiere, perdés 2.",
          "With a lost hand, staying quiet loses 1. Sing truco and, if the rival refuses, you **win 1**. If they accept, you lose 2.",
        ),
        cards: "4c 5b 6o",
      },
      {
        kind: "info",
        title: l("¿Se achica el rival?", "Does the rival back down?"),
        body: l(
          "Tenés tres manos perdidas. Callado, perdés 3 puntos. Si faroleás las tres y el rival se achica en una, perdés los mismos 3: sumás 1 y perdés 4. Si se achica más de **una de cada tres** veces, faroleá.",
          "You have three lost hands. Quiet, you lose 3 points. Bluff all three and have the rival back down in one, and you lose the same 3: you get 1 and lose 4. If they back down more than **one time in three**, bluff.",
        ),
        stat: "bluff",
      },
      {
        kind: "info",
        title: l("La cuenta", "The sum"),
        body: l(
          tex`Si la mano ya valía $B$, el rival tiene que no querer más seguido que $$\frac{Q - B}{Q + N}.$$ Cuanto más había en juego, más barato es el farol.`,
          tex`If the hand was already worth $B$, the rival has to refuse more often than $$\frac{Q - B}{Q + N}.$$ The more was already at stake, the cheaper the bluff.`,
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Hay truco querido y tu mano no gana. ¿Desde cuántos «no quiero» conviene farolear con el retruco?",
          "Truco is accepted and your hand can't win. From what rate of “no quiero” does bluffing with the retruco pay?",
        ),
        options: [l("20 %", "20%"), l("33 %", "33%"), l("50 %", "50%")],
        answer: 0,
        explain: l(
          tex`Con $Q = 3$, $N = 2$ y $B = 2$: $\frac{3 - 2}{3 + 2} = \frac{1}{5}$.`,
          tex`With $Q = 3$, $N = 2$ and $B = 2$: $\frac{3 - 2}{3 + 2} = \frac{1}{5}$.`,
        ),
      },
      {
        kind: "info",
        title: l("Con algo en la mano", "With something in hand"),
        body: l(
          "Casi siempre tenés alguna chance de ganar. Cuanto más se achica el rival, menos cartas hacen falta para cantar.",
          "You nearly always have some chance of winning. The more the rival backs down, the less hand you need to sing.",
        ),
        stat: "singMap",
      },
      {
        kind: "choice",
        prompt: l(
          "El rival no quiere el truco una de cada cuatro veces. ¿Desde qué chance de ganar conviene cantarlo?",
          "The rival refuses the truco one time in four. From what chance of winning does singing it pay?",
        ),
        options: [l("10 %", "10%"), l("25 %", "25%"), l("50 %", "50%")],
        answer: 1,
        explain: l(
          "Si quisiera siempre, haría falta 50 %. Que se achique una de cada cuatro baja la vara a la mitad.",
          "If they always accepted, you would need 50%. Backing down one time in four halves that.",
        ),
      },
    ],
  },
  {
    id: "interactive-table",
    tier: "intermediate",
    card: "2e",
    title: l("La mesa libre", "The free table"),
    summary: l(
      "Mentir, reclamar y objetar en modo interactivo.",
      "Lying, claiming and objecting in interactive mode.",
    ),
    practice: { format: "full_table", mode: "interactive" },
    steps: [
      {
        kind: "info",
        title: l("Nadie te frena", "Nobody stops you"),
        body: l(
          "En el modo interactivo podés mentir, equivocarte y cantar cuando no te toca. Es el rival el que tiene que darse cuenta.",
          "In interactive mode you can lie, make mistakes and sing when it isn't your turn. It's up to the rival to notice.",
        ),
      },
      {
        // 11.7
        kind: "info",
        title: l("Mentir el tanto", "Lying about your tally"),
        body: l(
          "Decís el número que quieras. Pero si ganás con uno que no tenés y el rival **reclama** antes de la mano siguiente, se lleva todos los puntos de la mano.",
          "You say any number you like. But if you win with one you don't have and the rival **claims** before the next hand, they get all of the hand's points.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Ganaste el envido diciendo 33, y no lo tenías. El rival reclama a tiempo. ¿Qué pasa?",
          "You won the envido saying 33, and you didn't have it. The rival claims in time. What happens?",
        ),
        options: [
          l("Se anula el envido", "The envido is annulled"),
          l("Se lleva todos los puntos de la mano", "They get all of the hand's points"),
          l("Nada, ya lo cobraste", "Nothing, you already have the points"),
        ],
        answer: 1,
        explain: l(
          "No se pierde solo el envido: van todos los puntos de esa mano.",
          "It isn't just the envido: all of that hand's points go.",
        ),
      },
      {
        // 14.2, 14.3, 14.4, C.1
        kind: "info",
        title: l("Señas de mentira", "False signals"),
        body: l(
          "Podés hacer una seña sin tener la carta, para engañar al que mira. Lo que está prohibido es inventar señas o códigos.",
          "You can make a signal without holding the card, to fool whoever is watching. What is forbidden is inventing signals or codes.",
        ),
        signal: "signal_12",
      },
      {
        // 13.4, 13.5
        kind: "info",
        title: l("Cantar fuera de turno", "Singing out of turn"),
        body: l(
          "Se puede cantar sin que te toque. Pero si nadie contesta y el que tiene el turno tira su carta, el canto **se pierde**.",
          "You may sing when it isn't your turn. But if nobody answers and the player in turn plays a card, the call **lapses**.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Cantás envido fuera de turno. Nadie contesta y el que tiene el turno tira. ¿Qué pasa con tu envido?",
          "You sing envido out of turn. Nobody answers and the player in turn plays. What happens to your envido?",
        ),
        options: [
          l("Se pierde", "It lapses"),
          l("Queda pendiente", "It stays pending"),
          l("Es un no quiero", "It counts as no quiero"),
        ],
        answer: 0,
        explain: l(
          "Queda sin efecto, y nadie cobra nada.",
          "It has no effect, and nobody gets anything.",
        ),
      },
      {
        // 12.3, 12.4
        kind: "info",
        title: l("Objetar a tiempo", "Objecting in time"),
        body: l(
          "El que cantó truco no puede cantar también el retruco. Si lo hace y seguís jugando sin **objetar**, vale igual.",
          "Whoever sang the truco can't sing the retruco too. If they do and you keep playing without **objecting**, it stands.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Quisiste el truco del rival, y después él mismo canta retruco. Jugás sin objetar. ¿Qué pasa?",
          "You accepted the rival's truco, and then they sing the retruco themselves. You play on without objecting. What happens?",
        ),
        options: [
          l("El retruco vale", "The retruco stands"),
          l("El retruco no cuenta", "The retruco doesn't count"),
          l("El rival recibe una advertencia", "The rival gets a warning"),
        ],
        answer: 0,
        explain: l("Lo que no se objeta, vale.", "What isn't objected to stands."),
      },
      {
        // 15.6, 19.2
        kind: "info",
        title: l("Dos advertencias", "Two warnings"),
        body: l(
          "Interferir en un duelo de pica-pica le cuesta una **advertencia** al equipo. Con la segunda, pierde el partido.",
          "Interfering in a pica-pica duel costs the team a **warning**. With the second one, it loses the match.",
        ),
      },
      {
        kind: "choice",
        prompt: l(
          "Tu equipo tiene una advertencia y un compañero interfiere en un duelo. ¿Qué pasa?",
          "Your team has one warning and a teammate interferes in a duel. What happens?",
        ),
        options: [
          l("Otra advertencia, y se sigue", "Another warning, and play goes on"),
          l("Pierden el partido", "You lose the match"),
          l("Se juega el duelo de nuevo", "The duel is played again"),
        ],
        answer: 1,
        explain: l("Es la segunda del partido.", "It's the second of the match."),
      },
    ],
  },
];
