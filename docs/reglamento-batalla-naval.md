# Batalla naval: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/naval/`) y sus tests las citen como `(N4.2)`. No hay un reglamento oficial argentino: la batalla naval no está entre los juegos de los Juegos Bonaerenses. Se juega con caja o con lápiz y papel, y las dos versiones difieren, así que la app deja elegir. Las fuentes son la caja de [Ruibal](https://ruibalgames.com/wp-content/uploads/2015/11/Reglas-Batalla-Naval.pdf) («Ruibal»), la hoja del juego de papel de la [Junta de Andalucía](https://blogsaverroes.juntadeandalucia.es/hudeca1/files/2020/05/3.-HUNDIR-LA-FLOTA.pdf) («papel») y [Wikipedia](https://en.wikipedia.org/wiki/Battleship_(game)) («Wikipedia»). Lo que ninguna dice viene de la práctica común. Cada regla dice de dónde sale. Lo que se elige al crear la partida está marcado como **opción**.

La app es el juez: contesta agua, tocado o hundido por cada jugador, así que nadie puede equivocarse ni mentir.

## N1. Elementos

1. Juegan dos, cada uno con su mar: un tablero de 10 por 10. Las filas van de la A a la J y las columnas del 1 al 10 (Wikipedia).
2. Cada uno ve sus barcos y sus tiros sobre el mar del rival, nunca los barcos del rival (Ruibal, papel).
3. **Opción:** la flota, igual para los dos. La clásica son cinco barcos: portaaviones de 5 casillas, acorazado de 4, crucero de 3, submarino de 3 y destructor de 2 (Wikipedia). La de cuaderno son diez: un acorazado de 4, dos cruceros de 3, tres destructores de 2 y cuatro lanchas de 1 (papel; los nombres son de la app).

## N2. Ubicar la flota

1. Antes de empezar, cada jugador ubica todos los barcos de su flota (Ruibal, papel).
2. Los barcos van derechos, a lo ancho o a lo largo, nunca en diagonal, y enteros dentro del tablero (Ruibal, papel).
3. Dos barcos no pueden ocupar la misma casilla (Wikipedia).
4. **Opción:** los barcos no se tocan, ni de costado ni por la punta: queda agua alrededor de cada uno (papel). Viene así; se puede permitir que se toquen.
5. Los dos ubican a la vez. Cuando un jugador dice «Listo» ya no puede mover sus barcos (Ruibal).

## N3. El turno

1. Empieza uno al azar. Con caja empieza el que dijo primero «Listo» (Ruibal); en la app eso premiaría al apurado, y una compu siempre está lista antes.
2. El que tiene el turno tira a una casilla del mar rival: una letra y un número (Ruibal, papel).
3. No se tira dos veces a la misma casilla (práctica común).

## N4. Los tiros

**Opción:** cuántos tiros tiene un turno. Viene puesto «Repite».

1. De a uno: un tiro por turno, pegue o no (Ruibal).
2. Repite: el que toca o hunde vuelve a tirar, y el turno pasa con el agua (papel).
3. Salva: tantos tiros por turno como barcos propios a flote. Se eligen todos y salen juntos, y recién ahí se sabe qué pasó con cada uno (Wikipedia).
4. Si en una salva quedan menos casillas que tiros, se tira a las que quedan (práctica común).

## N5. Agua, tocado y hundido

1. Cada tiro se contesta: agua si no había nada, tocado si había una parte de un barco (Ruibal, papel).
2. El tocado no dice qué barco es (papel). En la caja de Ruibal sí se dice.
3. Un barco con todas sus casillas tocadas está hundido, y se dice cuál era (Ruibal).
4. Si los barcos no se tocan (N2.4), alrededor de un hundido solo hay agua: la app la marca sola y no deja tirar ahí (práctica común).
5. Los barcos a flote no los ve nadie más que su dueño, tampoco quien mira la partida. El navegador del rival no los recibe.

## N6. Fin de la partida

1. Gana el primero que hunde toda la flota rival (Ruibal, papel).
2. Termina en el acto: el otro no tiene un turno más, aunque haya empezado segundo (Ruibal, papel).
3. Al final se muestran las dos flotas (práctica común).
