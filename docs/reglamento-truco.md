# Truco: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/truco/`) y sus tests las citen como `(11.6)`. Es el truco argentino sin flor, a 30 puntos, de a dos, de a cuatro o de a seis.

- **Está escrito para la app:** dice solo lo que el motor hace. Lo que en una mesa de verdad queda en manos de la gente (barajar bien, cortar, no dar vuelta una carta al repartir) acá lo hace el programa, y no tiene regla.
- **Los números saltan** porque son los que ya cita el código. Uno que falta es de algo que la app no juega. No los corras: una regla nueva toma un número libre de su capítulo.
- **De dónde salen las reglas:** son las de siempre, con lo que cambia de mesa en mesa decidido como en los torneos de seis: sin flor, con pica-pica de 5 a 25, y la falta envido que en malas vale el partido. El punto de partida fue el reglamento 2026 del torneo Se Pica TSA. Este texto es nuestro, y ellos no tienen que ver con la app.
- **Otras formas de jugarlo** (flor, otra falta envido, a 40): [truco-variants.md](truco-variants.md). Quién puede hacer qué en cada momento: [state-machine.md](state-machine.md).

**Los dos modos.** En el **estricto** cada uno hace algo solo cuando le toca, y la app cuenta los tantos con las cartas en la mano. En el **interactivo** se juega como en una mesa: se canta fuera de turno, se miente el tanto, se reclama y se perdona, y la app hace de árbitro. Una regla que es de un solo modo lo dice.

## 1. El partido

- **1.2 La mesa.** Dos equipos, con los jugadores intercalados: a tu derecha y a tu izquierda siempre hay un rival. La mesa completa es de tres contra tres. La app también la arma de dos contra dos y de uno contra uno, con las mismas reglas.
- **1.3 Quién gana.** El primer equipo que llega a 30. No hay chicos ni revancha: es un solo partido.
- **1.4 Malas y buenas.** Hasta los 15 puntos, inclusive, un equipo está en malas. Desde los 16, en buenas.
- **1.5 No hay más que 30.** Lo que pase de ahí se pierde.
- **1.6 Sin flor.** Tres cartas del mismo palo son un buen envido y nada más: cuentan las dos mejores.

## 2. Las palabras

- **Ronda:** una carta de cada uno. **Mano:** lo que se juega con un reparto, hasta tres rondas.
- **El mano:** el que está a la derecha del que repartió. Abre la primera ronda y gana los empates. **El pie:** el último en jugar.
- **Parda:** una ronda empatada entre rivales.
- **Redonda:** la mano que juegan todos juntos. **Pica-pica:** la que se juega en duelos de uno contra uno.
- **Activo:** el que sigue en la mano. Deja de estarlo cuando se va al mazo o tapa.

## 3. Los lugares

- **3.4 El número.** Cada jugador tiene un número en su equipo: 1, 2 o 3 (1 o 2, de a cuatro). Es el mismo todo el partido.
- **3.5 Frente a frente.** De a seis, el rival con tu número está tres lugares más allá. De a cuatro, es el que tenés enfrente.

## 5. El mazo y el reparto

- **5.1 Las cartas.** Las 40 españolas: ni ochos, ni nueves, ni comodines.
- **5.2 El primero en repartir.** Se sortea: cada uno saca una carta y reparte el de la más alta en el truco. Los que empatan sacan otra vez.
- **5.5 Tres a cada uno.** De a una, desde el que está a la derecha del que reparte. Ese es el mano.
- **5.7 La vuelta.** Después de cada mano reparte el siguiente hacia la derecha.

## 7. Las rondas

- **7.1 El orden.** Abre el mano, y se sigue hacia la derecha.
- **7.2 La más alta gana,** según el Anexo A, y quien la jugó abre la ronda que viene.
- **7.3 Dos iguales del mismo equipo** no son parda: la ronda es de ellos, y abre el que la jugó antes.
- **7.4 Si el que abre ya no está,** abre el primer activo a su derecha.
- **7.5 Lo ganado queda.** Una ronda no cambia de dueño porque después alguien se vaya.
- **7.6 Quién gana la mano.** El que gana dos rondas. Con pardas:
  - Si se empata la primera, decide la segunda; si también se empata, la tercera.
  - Si se empata la segunda o la tercera, gana el que ganó la primera.
  - Si se empatan las tres, gana el equipo del mano.
  - Después de una parda, abre el mano.

## 8. Dejar la mano

- **8.1 Tapar** (interactivo). El jugador da vuelta sus cartas y no juega más esa mano: no canta, no contesta y no hace señas. Las cartas quedan en la mesa, así que todavía sirven para probar el envido.
- **8.3 Irse al mazo.** Lo mismo, pero las cartas se mezclan con las demás: con ellas ya no se prueba nada.
- **8.4 «Nos vamos al mazo».** Con compañeros, y en una redonda, uno retira al equipo entero.
- **8.5 Si había un canto esperando.** Que se vaya uno solo no contesta por el equipo: los que quedan pueden querer. Si se va el último, o todos juntos, es un «no quiero».

## 9. Mostrar

- **9.7 Mostrar las cartas** (interactivo). Un jugador activo puede mostrar las suyas cuando quiera, a toda la mesa a la vez.

## 10. Lo que se dice

- **10.1 Quién contesta.** En el estricto, el primer rival a la derecha del que cantó. En el interactivo, cualquiera de ese equipo, y vale lo primero que se dijo.
- **10.3 Pedir perdón** (interactivo). El equipo que cantó sin querer pide que no valga. Si un rival acepta antes de la próxima jugada, todo vuelve a como estaba. Si no, el canto sigue.
- **10.4 Quiero y no quiero.** Un canto se contesta con una de las dos, o subiéndolo.

## 11. El envido

- **11.1 El tanto.** Del 1 al 7, cada carta vale su número. Las figuras valen 0. Dos del mismo palo suman 20 más lo que valen. Sin dos iguales, cuenta la carta más alta. Así, un tanto va de 0 a 7 o de 20 a 33.
- **11.2 Cuándo.** En la primera ronda, y mientras no haya un truco querido.
- **11.3 Los cantos** son envido, real envido y falta envido. Se pueden subir como dice el Anexo B, y la falta vale lo que dice 11.9.
- **11.4 Decir los tantos.** Una vez querido, habla primero el mano y se sigue hacia la derecha. Vale el primer número que se dice.
  - **Estricto:** la app los dice, y siempre son ciertos. Un jugador se calla mientras gana su equipo.
  - **Interactivo:** cada uno dice el que quiere, aunque no lo tenga.
- **11.5 «Son buenas»** es reconocer que el rival tiene más, sin decir cuánto se tenía.
- **11.6 A igual tanto,** gana el que está más cerca del mano.
- **11.7 Reclamar** (interactivo). Quien duda del número que ganó puede pedir que se pruebe, hasta que se reparte la mano siguiente. El número tiene que salir justo de las cartas de quien lo dijo. Si no sale, o si esas cartas están en el mazo, todos los puntos de la mano son del que reclamó, los que ya se anotaron y los que falten. Cada equipo reclama una vez.
- **11.8 Reclamarle al que perdió** (interactivo). También se paga mentir un tanto y perder, pero solo si las cartas quedaron a la vista: las jugó todas, o las mostró.
- **11.9 La falta envido.** Con los dos equipos en malas, el que la gana gana el partido. Si alguno está en buenas, vale lo que le falta al que va adelante.
- **11.10 Si el envido llega a 30,** se terminó: el truco que esperaba no cuenta.
- **11.11 El envido está primero.** Al que le cantan truco en la primera ronda puede contestar con un envido. Se juega ese, y después se contesta el truco.

## 12. El truco

- **12.1 La escalera.** Truco, retruco, vale cuatro. Sube el equipo que quiso el último, nunca el que lo cantó. Contestar subiendo es querer lo anterior.
- **12.2 Lo que vale la mano:**

| Lo último que se cantó | Querido | No querido |
| --- | --- | --- |
| Nada | 1 | |
| Truco | 2 | 1 |
| Retruco | 3 | 2 |
| Vale cuatro | 4 | 3 |

- **12.3 Cantar mal** (interactivo). Se puede cantar salteando un escalón, o sin que a uno le toque subir. Si el rival contesta, vale como cualquier otro.
- **12.4 Objetar** (interactivo). En lugar de contestar, el rival puede objetarlo, y ese canto se borra.
- **12.5 Perdonarlo** (interactivo). Vale también acá lo de 10.3.

## 13. Cantar en turno y fuera de turno

En el modo estricto solo canta el que tiene el turno. El resto del capítulo es del interactivo.

- **13.1 Tiene el turno** el que va a jugar la próxima carta.
- **13.2 En turno,** el canto frena la mano: nadie juega hasta que se conteste.
- **13.4 Fuera de turno** puede cantar cualquier activo, y no frena nada: el rival contesta si quiere.
- **13.5 Se vence** con la próxima carta que se juega, si nadie lo contestó.
- **13.6 Envido y truco a la vez:** se contesta primero el envido.

## 14. Hablar y hacer señas

- **14.2 Se miente.** Con la voz, con las señas y, en el interactivo, con el tanto. Es parte del juego.
- **14.3 Sin códigos propios.** Los compañeros no arreglan otra manera de pasarse las cartas.
- **14.4 Las señas** son las del Anexo C, para los compañeros, y las ve el que está del otro lado de la mesa: el que tenés al lado no te ve la cara. Un rival de enfrente también las puede ver.
  - **Estricto:** son una jugada más, hasta tres por turno, si la mesa no elige otra cosa. Un compañero que es una persona la ve siempre; un bot, o un rival, según la suerte.
  - **Interactivo:** se hacen en vivo, y las ve quien esté mirando.

## 15. El pica-pica

- **15.1 Cuándo.** En la mano que sigue a la que lleva a un equipo a 5. Desde ahí se alternan una de pica-pica y una redonda, hasta que alguien llega a 25: después son todas redondas. Si se llega a 25 en medio de una de pica-pica, se termina de jugar. Si se llega a 30, no.
- **15.2 Contra quién.** Contra el rival con tu número.
- **15.3 Con las mismas cartas.** Se reparte una sola vez, para todos los duelos.
- **15.4 En qué orden.** Empieza el mano. Cuando termina su duelo, sigue el primero hacia la derecha que no jugó. En cada uno, es mano el que lo empieza.
- **15.5 Mientras se espera,** no se canta. En el interactivo, quien no quiera jugar el suyo puede dejar las cartas en el mazo y lo pierde. Si lo hacen los dos, ese duelo no vale nada.
- **15.6 No meterse** (interactivo). Una seña de alguien que no está en el duelo le da al rival todos los puntos de ese duelo, y a su equipo una advertencia (19.2). Si se meten los dos equipos, el duelo queda 0 a 0.
- **15.7 Irse en un duelo** es no querer lo que estaba cantado: no hay quien conteste por uno.
- **15.8 La falta envido** en un duelo vale 6, siempre.
- **15.9 Hasta cuándo se reclama.** Hasta que alguien hace algo en el duelo siguiente. En el último, hasta que se reparte.
- **15.10 Un duelo se arregla entre los dos:** los perdones y las objeciones son de ellos.

De uno contra uno, el partido entero es un duelo tras otro. Cada mano se cuenta como una redonda, así que la falta envido es la de 11.9.

## 16. Los puntos

- **16.2 Se suma todo.** El envido y el truco se anotan aparte, y en el pica-pica los de cada duelo, para quien los ganó.
- **16.8 Un reclamo o una advertencia** puede cambiar un partido que parecía terminado.

## 19. Las advertencias

- **19.2 A la segunda se pierde.** Son del equipo, no del jugador. Con dos en el mismo partido, gana el rival, esté como esté el tanteador.

## Anexo A. Lo que vale cada carta en el truco

De la más alta a la más baja. Las de un mismo renglón empatan.

1. El ancho de espadas (1)
2. El ancho de bastos (1)
3. El siete bravo (7 de espadas)
4. El siete de oros
5. Los 3
6. Los 2
7. Los anchos falsos (1 de copas y 1 de oros)
8. Los reyes (12)
9. Los caballos (11)
10. Las sotas (10)
11. Los sietes falsos (7 de copas y 7 de bastos)
12. Los 6
13. Los 5
14. Los 4

## Anexo B. Lo que vale el envido

### B.2 Los cantos y sus puntos

Solo se encadenan así. La cuenta es siempre la misma: **querido, se suman los cantos** (envido 2, real envido 3); **no querido, se suma todo menos el último,** o 1 si fue uno solo.

| Se cantó | Querido | No querido |
| --- | --- | --- |
| Envido | 2 | 1 |
| Envido, envido | 4 | 2 |
| Envido, real envido | 5 | 2 |
| Envido, envido, real envido | 7 | 4 |
| Real envido | 3 | 1 |
| Falta envido | la falta | 1 |
| Envido, falta envido | la falta | 2 |
| Real envido, falta envido | la falta | 3 |
| Envido, envido, falta envido | la falta | 4 |
| Envido, real envido, falta envido | la falta | 5 |
| Envido, envido, real envido, falta envido | la falta | 7 |

### B.3 La falta

Vale lo que dice 11.9, y 6 en un duelo de pica-pica. Lo que se cantó antes no se le suma.

## Anexo C. Las señas

- **C.1 Cómo se hacen.** Pueden ser ciertas o falsas. La derecha y la izquierda son las de quien la hace. No se tapa la cara.
- **C.2 Cuáles son:**

| N.º | Lo que dice | El gesto |
| --- | --- | --- |
| 01 | Ancho de espadas | Subir las cejas |
| 02 | Ancho de bastos | Guiñar el ojo derecho |
| 03 | Siete de espadas | Llevar la boca hacia la derecha |
| 04 | Siete de oros | Llevar la boca hacia la izquierda |
| 05 | Un 3 | Morderse el labio de abajo |
| 06 | Un 2 | Tirar un beso |
| 07 | Un ancho falso | Entreabrir la boca |
| 12 | Buen envido | Arrugar la nariz |

- **C.3 Nada más tiene seña:** ni las demás cartas, ni estar «ciego». Por eso no hay 08, 09, 10 ni 11. En el pica-pica solo hacen señas los dos del duelo.
