# Generala: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/generala/`) y sus tests las citen como `(G4.2)`. No hay un reglamento oficial argentino: la generala no está entre los juegos de los Juegos Bonaerenses. Estas reglas son las de la generala clásica que trae la caja de [Ruibal](https://ruibalgames.com/wp-content/uploads/2015/10/Reglas-de-juego-–-Generala-Real.pdf) («Ruibal»), con lo que Ruibal no dice tomado de [Wikipedia](https://en.wikipedia.org/wiki/Generala) («Wikipedia») o de la práctica común. Cada regla dice de dónde viene. Lo que la app deja elegir al crear la partida está marcado como **opción**.

La app es el juez: tira los dados, cuenta los puntos y no deja anotar dos veces en la misma casilla. Los números de cada tiro los sortea la partida antes de que los dados se muevan; los dados que ruedan en la pantalla caen en esos números (`docs/adr/0017-dice-results-from-the-server.md`).

## G1. Elementos

1. Cinco dados comunes, del 1 al 6, y un cubilete (Ruibal).
2. Cada jugador tiene una columna en la planilla, con una casilla para cada juego: los seis números, escalera, full, póker y generala (Ruibal).
3. **Opción:** una casilla más, la doble generala (Ruibal: «es optativa»). Viene puesta.

## G2. Jugadores

1. De dos a seis, cada uno para sí. Ruibal dice dos o más; la mesa de la app tiene seis lugares.
2. Empieza uno al azar y el turno pasa siempre al asiento siguiente. Con dados de verdad empieza el que saca más puntos en un tiro (Ruibal).

## G3. El turno

1. El turno empieza con un tiro de los cinco dados (Ruibal).
2. Hay hasta tres tiros por turno (Ruibal). Después del primero y del segundo, el jugador aparta los dados que quiere guardar y vuelve a tirar los demás.
3. Un dado apartado se puede volver a tirar en el tiro siguiente (práctica común).
4. No hace falta usar los tres tiros: después de cualquiera se puede anotar (Wikipedia).

## G4. Los juegos

1. Números, del 1 al 6: se suman los dados de ese número. Tres cuatros anotados al 4 son 12 (Ruibal).
2. Escalera, 20 puntos: 1-2-3-4-5, 2-3-4-5-6 o 3-4-5-6-1 (Ruibal).
3. Full, 30 puntos: tres dados de un número y dos de otro (Ruibal). Cinco iguales no son full (práctica común).
4. Póker, 40 puntos: cuatro dados iguales (Ruibal). Cinco iguales también valen como póker (práctica común).
5. Generala, 50 puntos: cinco dados iguales (Ruibal).
6. Doble generala, 100 puntos (Wikipedia; Ruibal le da 50): otra generala, cuando la casilla de la generala ya está anotada con sus puntos. Si la generala está tachada, la doble no se puede hacer (práctica común).

## G5. Juegos servidos

1. Una escalera, un full o un póker que salen en el primer tiro del turno, con los cinco dados, son servidos y valen 5 puntos más (Ruibal).
2. La generala servida gana la partida en el acto, aunque la generala ya esté anotada (Ruibal).

## G6. Anotar

1. Cada turno termina anotando en una casilla libre de la columna propia. No se puede pasar sin anotar (práctica común).
2. Cada casilla se usa una sola vez (práctica común).
3. Si los dados no hacen el juego de la casilla elegida, la casilla queda tachada: vale 0 (práctica común). Un número que no salió también se anota con 0.
4. El jugador elige la casilla: no está obligado a usar la que más puntos da (práctica común).

## G7. Fin de la partida

1. La partida termina cuando todas las columnas están completas: diez turnos por jugador, u once con doble generala.
2. Gana el que suma más puntos (Ruibal).
3. En un empate ganan todos los que tienen el puntaje más alto. Ruibal desempata con otra partida.
