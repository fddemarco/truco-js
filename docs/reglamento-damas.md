# Damas: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/damas/`) y sus tests las citen como `(D4.5)`. Son las damas que se juegan en la Argentina: la ficha come solo hacia adelante, la dama corre toda la diagonal y hay que comer lo más que se pueda. No son las americanas (checkers), donde la dama va de a una casilla, ni las internacionales, donde la ficha come para atrás.

No hay un reglamento oficial argentino para el tablero de 8 por 8. Las fuentes son la caja de Ruibal ([línea verde](https://ruibalgames.com/wp-content/uploads/2020/06/Reglas-Damas-Americanas-Li%CC%81nea-Verde.pdf) y [línea azul](https://ruibalgames.com/wp-content/uploads/2015/01/Reglas-DAMAS-LINEA-AZUL-6118.pdf), «Ruibal») y el reglamento de damas de los [Juegos Bonaerenses](https://juegos.gba.gob.ar/wp-content/uploads/2026/reglamentos/especificos/deportes_adultos_mayores/damas.pdf) («Bonaerenses»), que se juega en 10 por 10 pero con el mismo modo de comer. Lo que ninguna dice viene de la práctica común. Cada regla dice de dónde sale. Lo que se elige al crear la partida está marcado como **opción**.

## D1. Tablero y fichas

1. Juegan dos, en un tablero de 8 por 8 (práctica común). Los Bonaerenses usan uno de 10 por 10, con quince fichas cada uno.
2. Se juega solo en las casillas oscuras (Ruibal). El tablero se pone con la diagonal oscura más larga a la izquierda de cada jugador (Bonaerenses).
3. Cada uno tiene doce fichas, en las casillas oscuras de sus tres primeras filas (Ruibal).

## D2. Quién empieza

1. Los colores se sortean (Ruibal, Bonaerenses) y empiezan las blancas (práctica común). En la caja de Ruibal son rojas y negras, y empiezan las rojas.

## D3. Mover

1. Una ficha avanza en diagonal, una casilla, siempre hacia adelante (Ruibal, Bonaerenses).

## D4. Comer

1. Una ficha come a una rival que tiene al lado, en diagonal, saltando por encima a la casilla de atrás, que tiene que estar libre (Ruibal, Bonaerenses).
2. La ficha come solo hacia adelante (Ruibal).
3. Si desde donde cayó puede comer otra, sigue en la misma jugada, hasta que no pueda más (Ruibal, Bonaerenses).
4. Lo comido se saca del tablero al terminar la jugada, y no se puede saltar dos veces la misma ficha (Bonaerenses).
5. Es obligatorio comer. Si hay más de una forma, hay que elegir la que come más fichas (Ruibal). Si comen la misma cantidad, la que come más damas (Bonaerenses: la dama vale el doble). Y si sigue el empate y una es con una dama, se come con la dama (Ruibal, Bonaerenses).

## D5. La dama

1. La ficha que llega a la última fila se corona dama (Ruibal, Bonaerenses). Ahí termina la jugada: la dama se mueve recién en el turno siguiente (Bonaerenses).
2. La dama se mueve en diagonal, hacia adelante o hacia atrás, todas las casillas libres que quiera (Ruibal).
3. Come de lejos: a cualquier rival de su diagonal que tenga libre la casilla de atrás. Cae en cualquiera de las casillas libres que siguen y desde ahí puede doblar para seguir comiendo (Ruibal).

## D6. Soplar

**Opción:** «Con soplar», como en la mesa de casa. Los Bonaerenses no lo usan: ahí el rival exige que se corrija la jugada. Viene puesto «Es obligatorio», y la app no deja hacer otra cosa.

1. El que puede comer puede no hacerlo, o comer menos de lo que debía.
2. Entonces el rival, en su turno, puede soplarle una de las fichas que tenían que comer: la saca del tablero y después hace su jugada (Ruibal). Soplar no es jugar.
3. Si juega sin soplar, pierde el derecho (Ruibal).

## D7. Fin de la partida

1. Gana el que come todas las fichas del rival, o lo deja sin jugadas (Ruibal).
2. Una dama contra una dama es tablas, salvo que la que juega pueda comer a la otra. Dos damas contra una son tablas si no la comen en cinco jugadas (Ruibal).
3. Son tablas si cada uno hace veinte jugadas seguidas sin que nadie coma ni avance una ficha. Ruibal y los Bonaerenses cuentan veinte jugadas para tres damas contra una; la app las cuenta en cualquier final.
4. Son tablas si la misma posición, con el mismo jugador en turno, sale tres veces (práctica común).
