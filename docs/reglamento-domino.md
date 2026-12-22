# Dominó: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/domino/`) y sus tests las citen como `(D5.2)`. No hay un reglamento oficial argentino: el dominó no está entre los juegos de los Juegos Bonaerenses. Estas reglas parten de las que trae la caja de [Ruibal](https://ruibalgames.com/wp-content/uploads/2020/02/Reglas-Domino.pdf) («Ruibal»), que son para jugar cada uno para sí. El juego en parejas, que Ruibal no describe, sigue el dominó latino en parejas de [Pagat](https://www.pagat.com/domino/line/partnership.html) («Pagat»). Cada regla dice de dónde viene. Lo que la app deja elegir al crear la partida está marcado como **opción**.

La app es el juez: no deja jugar una ficha que no va, y pasa sola cuando no queda otra cosa que hacer.

## D1. Fichas

1. Se juega con las 28 fichas del doble seis: cada par de números del 0 (blanca) al 6, una vez (Ruibal).
2. Los puntos de una ficha son la suma de sus dos números. La blanca doble vale 0 (práctica común).

## D2. Jugadores

1. **Opción:** mano a mano, de a tres o de a cuatro, cada uno para sí (Ruibal), o en parejas, dos contra dos, con los compañeros enfrentados (Pagat).
2. En la app, el turno pasa siempre al asiento siguiente.

## D3. Reparto

1. Cada uno para sí: siete fichas a cada uno si son dos; si son más, ocho menos la cantidad de jugadores: cinco de a tres, cuatro de a cuatro (Ruibal). Las demás quedan boca abajo: el pozo.
2. En parejas: siete a cada uno. Se reparten todas y no hay pozo (Pagat).

## D4. La salida

1. Cada uno para sí: sale el que tiene el doble más alto, con esa ficha. Si nadie tiene un doble, sale el que tiene la ficha más alta: el 6-5, después el 6-4, y así (Ruibal).
2. En parejas: la primera mano la abre el que tiene el doble seis, con esa ficha. En las siguientes sale el jugador que sigue al que salió en la anterior, con la ficha que quiera (Pagat).

## D5. El turno

1. Cada jugador pone una ficha en una de las dos puntas de la fila, con el mismo número pegado al de la punta (Ruibal). Los dobles se ponen cruzados; no abren otras puntas (Pagat).
2. Si puede jugar, tiene que jugar (Pagat).
3. Si no puede, roba fichas del pozo, de a una, hasta sacar una que pueda jugar (Ruibal). El que puede jugar no roba (práctica común).
4. No se roba todo: en el pozo quedan siempre dos fichas si juegan dos, y una si juegan más (Ruibal).
5. Si no puede jugar ni robar, pasa (Ruibal: dice «¡paso!»).

## D6. Fin de la mano

1. Dominó: gana la mano el que pone su última ficha (Ruibal). En parejas, la gana su pareja (Pagat).
2. Cierre: si nadie puede jugar ninguna ficha, la mano se cierra (Ruibal). En la app se cierra apenas las dos puntas quedan sin fichas para jugar, aunque queden fichas en el pozo.
3. En un cierre gana el que tiene menos puntos en la mano (Ruibal). En parejas se suman los de los dos compañeros (Pagat).
4. Si hay empate en lo más bajo, nadie gana la mano ni anota (Pagat).

## D7. Puntos

1. Con dominó, el ganador anota los puntos de las fichas que les quedaron a los demás (Ruibal). En parejas, solo los de la pareja rival (Pagat).
2. En un cierre, cada uno para sí: el ganador anota la diferencia entre los puntos de cada rival y los suyos (Ruibal). En parejas, anota todos los puntos de la pareja rival (Pagat).

## D8. La partida

1. Gana el primero que llega a 100 puntos (Ruibal). **Opción:** a 50 puntos (Ruibal).
