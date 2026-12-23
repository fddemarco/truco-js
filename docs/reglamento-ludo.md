# Ludo: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/ludo/`) y sus tests las citen como `(L4.2)`. No hay un reglamento oficial argentino, y el de la caja de [Ruibal](https://ruibalgames.com/wp-content/uploads/2015/01/Reglas-LUDO-Linea-Azul-6117-3.pdf) («Ruibal») es de otro juego, con dados de corona y pluma. Estas son las del ludo clásico de un dado, como las cuenta [Wikipedia](https://en.wikipedia.org/wiki/Ludo) («Wikipedia»), con lo que Wikipedia deja abierto tomado de la práctica común. Cada regla dice de dónde viene. Lo que la app deja elegir al crear la partida está marcado como **opción**.

La app es el juez: tira el dado, no deja hacer un movimiento prohibido y pasa el turno sola. El número de cada tiro lo sortea la partida antes de que el dado se mueva (`docs/adr/0017-dice-results-from-the-server.md`).

## L1. Elementos

1. Un tablero en cruz con un recorrido de 52 casillas y cuatro colores. Cada color tiene su casa, su casilla de salida, una recta final de cinco casillas y la meta, en el centro (Wikipedia; las 52 casillas, práctica común).
2. Cuatro fichas por jugador, que empiezan en la casa (Wikipedia). **Opción:** dos fichas, para una partida más corta.
3. Un dado común, del 1 al 6.
4. Ocho casillas son seguras: las cuatro salidas y las cuatro con estrella, ocho casillas después de cada salida (la estrella, de las variantes que cuenta Wikipedia; las salidas, práctica común).

## L2. Jugadores

1. De dos a cuatro, cada uno para sí. Si son dos, juegan con colores enfrentados (práctica común).
2. Empieza uno al azar y el turno pasa en el sentido del recorrido, el de las agujas del reloj. Con un dado de verdad empieza el que saca el número más alto (Wikipedia).

## L3. El turno

1. El jugador tira el dado y mueve una sola ficha, tantas casillas como salió (Wikipedia).
2. Para sacar una ficha de la casa hace falta un 6. La ficha queda en la casilla de salida (Wikipedia).
3. Si puede mover, tiene que mover. Si no puede mover ninguna ficha, pasa (práctica común). Cuando hay un solo movimiento posible, la mesa lo hace.
4. Con un 6 se tira otra vez, después de mover o si no se pudo mover (Wikipedia).
5. Al tercer 6 seguido el turno se termina sin mover (Wikipedia).
6. **Opción:** el que come una ficha o llega a la meta con una tira otra vez (Wikipedia lo cuenta entre las reglas de la casa). Viene puesta. Nunca se gana más de un tiro por movimiento.

## L4. Comer

1. Una ficha que termina su movimiento en la casilla de una ficha rival la come: la rival vuelve a su casa (Wikipedia).
2. En una casilla segura no se come: las fichas de varios colores la comparten (práctica común).
3. En la recta final no entra nadie de otro color, así que ahí no se come (Wikipedia).
4. Pasar por encima de una ficha rival no la come (práctica común).

## L5. Barreras

1. **Opción:** dos o más fichas del mismo color en una casilla son una barrera, y ninguna ficha rival puede caer en ella ni pasarla (práctica común; en Wikipedia la ficha que cae en una barrera vuelve a su casa). Viene puesta. Sin ella, la ficha que cae sobre varias rivales las come a todas.
2. Las fichas propias pasan la barrera y se le suman (práctica común).
3. Una barrera en la salida de otro color no le impide sacar sus fichas (regla de la app, para que nadie quede encerrado).

## L6. La meta

1. Después de dar la vuelta, la ficha dobla en la recta final de su color: nunca pasa dos veces por su salida (Wikipedia).
2. A la meta se llega con el número exacto. Una ficha que se pasaría no puede mover (Wikipedia; en Ruibal retrocede lo que sobra).

## L7. Fin de la partida

1. Gana el primero que lleva todas sus fichas a la meta (Wikipedia). La partida termina ahí.
2. Los demás quedan ordenados por las fichas que llegaron y, si empatan, por las casillas que avanzaron las otras (regla de la app).
