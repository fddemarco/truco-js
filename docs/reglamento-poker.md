# Póker Texas Hold'em: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/poker/`) y sus tests las citen como `(H5.3)`. El juego es el que describe [Pagat](https://pagat.com/poker/variants/texasholdem.html) («Pagat»), sin límite de apuesta y en forma de torneo. Lo que pasa en un torneo sigue las reglas de la [Poker Tournament Directors Association](https://www.pokertda.com/view-poker-tda-rules/), versión 1.1 de 2026 («TDA», con el número de cada regla). Cada regla dice de dónde viene. Lo que la app deja elegir al crear la partida está marcado como **opción**.

**Se juega con fichas de mentira.** Las fichas valen solo dentro de la partida: no se compran, no se cobran, no se guardan de una partida a otra y no hay premios.

La app es el juez: reparte, cobra las ciegas, cuenta el pozo y solo ofrece las jugadas que valen.

## H1. Jugadores y cartas

1. **Opción:** de 2 a 6 jugadores, cada uno para sí.
2. Se juega con la baraja inglesa de 52 cartas, sin comodines (Pagat). El as es la carta más alta; en la escalera A-2-3-4-5 vale como la más baja. Los palos valen todos lo mismo.
3. **Opción:** cada jugador empieza con 1000, 2000 o 4000 fichas. La ficha más chica es de 5.

## H2. El botón y las ciegas

1. El botón marca quién reparte. En la primera mano se sortea.
2. El jugador que sigue al botón pone la ciega chica y el siguiente, la grande (Pagat). Son apuestas obligatorias: cuentan como lo que ya puso cada uno.
3. Mano a mano, el botón pone la ciega chica y el otro, la grande (Pagat, TDA 36).
4. En cada mano la ciega grande pasa al jugador siguiente que siga en juego; la chica la pone el que está justo antes que él, y el botón queda en el anterior. Así nadie se salva de la ciega grande ni la pone dos veces seguidas (TDA 36). En una mesa real, a veces el botón queda en un lugar vacío (TDA 34); la app no lo hace.
5. El que no llega a la ciega pone todo lo que tiene. Para los demás, la apuesta a igualar sigue siendo la ciega grande entera (práctica común).
6. Las ciegas suben: 10/20, 15/30, 25/50, 40/80, 60/120, 100/200, 150/300, 250/500, 400/800, 600/1200, 1000/2000, y de ahí en más se duplican. **Opción:** cada 4, 8 o 12 manos. El nivel nuevo vale desde la mano siguiente (TDA 25).

## H3. Reparto y rondas

1. Cada jugador recibe dos cartas tapadas, de a una (Pagat).
2. Hay cuatro rondas de apuestas: con las dos cartas (preflop), con tres cartas en la mesa (flop), con la cuarta (turn) y con la quinta (river). Las cartas de la mesa son de todos (Pagat).
3. En una mesa se quema una carta antes de cada calle (Pagat). La app no quema: con el mazo mezclado al azar, da lo mismo.
4. Antes del flop habla primero el que sigue a la ciega grande; ella habla última y todavía puede subir. En las otras rondas habla primero el que sigue al botón, si sigue en la mano (Pagat). Mano a mano, entonces, el botón habla primero antes del flop y último después.

## H4. Las jugadas

1. **Pasar:** seguir sin poner nada, si no hay nada que igualar.
2. **Igualar:** poner lo que falta para llegar a la apuesta más alta.
3. **Apostar o subir:** poner más, para que los demás tengan que igualar.
4. **Irse:** dejar la mano y lo que ya se puso. El que puede pasar no necesita irse, así que la app no se lo ofrece.
5. **All-in:** poner todas las fichas que quedan. El que no llega a igualar puede poner todo y seguir en la mano por la parte del pozo que cubrió.
6. La ronda termina cuando todos los que pueden hablar hablaron y pusieron lo mismo.

## H5. Cuánto se puede apostar

1. Sin límite: se puede poner cualquier cantidad de fichas, hasta todas.
2. La primera apuesta de una ronda es, por lo menos, la ciega grande.
3. Una suba es, por lo menos, tan grande como la última apuesta o suba completa de esa ronda (TDA 45).
4. El que no llega al mínimo puede ir all-in igual. Si con eso no completa una suba, los que ya hablaron pueden igualar o irse, pero no volver a subir. Sí pueden si, entre varios all-in, lo que les falta igualar llega a una suba completa (TDA 49).
5. Si todos los demás están all-in, no se puede subir: nadie podría contestar.
6. Lo que nadie llegó a igualar vuelve a quien lo puso.

## H6. El pozo

1. Si alguien está all-in, solo juega por lo que cubrió: con el resto se hace un pozo aparte, entre los que pusieron más.
2. Cada pozo se gana por separado (TDA 23).
3. En un empate se reparte en partes iguales, en fichas de 5. Las que sobran van, de a una, a los ganadores que siguen al botón (TDA 21).

## H7. Mostrar las cartas

1. Si todos menos uno se van, ese gana el pozo y no muestra sus cartas (TDA 18).
2. Si quedan dos o más después del river, gana la mejor mano de cinco cartas entre las dos propias y las cinco de la mesa. Se pueden usar las dos propias, una o ninguna (Pagat).
3. Si alguien está all-in y ya no queda nada que apostar, todos los que siguen muestran sus cartas en el momento, y después salen las cartas que faltan (TDA 17).
4. Si no, muestra primero el último que apostó o subió en el river. Si nadie apostó, el primero después del botón (TDA 18). Los demás siguen en orden y muestran solo si empatan o ganan; las otras manos quedan tapadas.

## H8. Las manos, de mayor a menor

1. **Escalera de color:** cinco cartas seguidas del mismo palo. La que llega al as se llama **escalera real**.
2. **Póker:** cuatro cartas del mismo número.
3. **Full:** tres de un número y dos de otro.
4. **Color:** cinco cartas del mismo palo.
5. **Escalera:** cinco cartas seguidas.
6. **Pierna:** tres cartas del mismo número.
7. **Doble par.**
8. **Par.**
9. **Carta alta:** nada de lo anterior.
10. Entre dos manos iguales gana la de cartas más altas: primero las que forman la jugada, después las que acompañan. Si las cinco valen lo mismo, es empate (Pagat).

## H9. La partida

1. El que se queda sin fichas queda afuera. Si dos quedan afuera en la misma mano, termina más arriba el que la empezó con más fichas (TDA 22).
2. Gana el que se queda con todas las fichas.
3. Si ya no queda ninguna persona en juego, la partida termina ahí y los bots que siguen se ordenan por sus fichas (regla de la app, para no mirar jugar a los bots).
