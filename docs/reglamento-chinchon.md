# Chinchón: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/chinchon/`) y sus tests las citen como `(C5.2)`. Parten del reglamento de los Juegos Bonaerenses ([Chin-Chón, adultos mayores](https://juegos.gba.gob.ar/wp-content/uploads/2026/reglamentos/especificos/deportes_adultos_mayores/chin_chon.pdf), citado como «Art. N») y completan lo que ese reglamento no dice con la práctica común. Cada regla dice de dónde viene. Lo que la app deja elegir al crear la partida está marcado como **opción**.

El reglamento oficial es para mesas de cuatro con jueces. La app es el juez: no deja hacer jugadas ilegales y acomoda sola los juegos al cortar, así que las faltas y sus penalidades (Art. 9) no se aplican.

## C1. Mazo y valores

1. Por defecto se juega con 50 cartas: la baraja española de 48 (del 1 al 12 en los cuatro palos) y dos comodines (Art. 5.1). **Opción:** 48 cartas sin comodines, o 40 sin ochos, nueves ni comodines (práctica común).
2. Para las escaleras, las cartas siguen su número: 1, 2, 3... 12. En la baraja de 40, después del 7 viene el 10 (práctica común). El as va solo abajo, antes del 2: no hay escalera que siga del rey al as (Art. 7.4).
3. Al final de cada mano, cada carta suelta suma su número (práctica común); un comodín suelto suma 20 (Art. 5.5).

## C2. Jugadores

1. Se juega de 2 a 4, cada uno para sí (el reglamento pide mesas de cuatro, Art. 6.1; menos jugadores es práctica común). Gana el que termina con menos puntos (Art. 3).

## C3. Reparto

1. El que reparte da siete cartas a cada jugador, de a una, empezando por el de su derecha. Da vuelta la carta siguiente: es el primer pozo. Las demás quedan boca abajo: el mazo (Art. 7.1 y 7.2).
2. El primer repartidor se sortea (Art. 6.4). En cada mano nueva reparte el siguiente jugador que sigue en juego (práctica común).
3. En la app, «la derecha» es el asiento siguiente: el que sigue al repartidor empieza, y el juego avanza de asiento en asiento entre los que siguen en juego.

## C4. El turno

1. En su turno, cada jugador levanta una carta: la de arriba del mazo o la de arriba del pozo (Art. 7.6).
2. Después tira una carta al pozo, para volver a tener siete (Art. 7.6), o corta (C6).
3. No puede tirar la misma carta que acaba de levantar del pozo (práctica común).
4. Los comodines no se tiran (Art. 5.4).

## C5. Juegos

1. Un juego es una escalera o una pierna, de tres cartas o más (Art. 7.3).
2. Escalera: cartas seguidas del mismo palo (C1.2).
3. Pierna: cartas del mismo número; tres o cuatro (Art. 7.5).
4. Un comodín reemplaza cualquier carta, pero cada juego lleva un comodín como mucho (Art. 5.3), y nunca se agrega a los juegos de otro (Art. 5.4).

## C6. Cortar

1. Un jugador puede cortar en vez de tirar si, apartando una carta, las que le quedan sueltas suman 5 o menos (Art. 7.7).
2. Corta poniendo esa carta boca abajo y baja sus juegos (Art. 7.8). La app los acomoda de la forma que menos puntos le deja.
3. Después, cada uno de los demás, en orden desde el siguiente al que cortó, baja sus juegos y puede agregar cartas a los juegos ya bajados, de cualquiera (Art. 7.9 y 7.10). La app lo hace por todos, de la forma que menos puntos le deja a cada uno.
4. Un comodín ya bajado no se cambia por otra carta (la app no lo permite).

## C7. Los puntos de cada mano

1. Cada uno suma lo que le quedó suelto (Art. 8.2).
2. Quien corta sin cartas sueltas (con sus siete cartas en juegos) se anota **menos diez**: resta 10 (Art. 8.4). **Opción:** sin menos diez, suma 0.
3. **Chinchón:** quien corta con las siete cartas en una sola escalera, sin comodín, gana la partida en el acto (Art. 8.8). Con comodín, vale como menos diez (Art. 8.8).
4. Si se acaba el mazo, el pozo, menos su carta de arriba, se mezcla y pasa a ser el mazo (Art. 7.12). Si se acaba otra vez, la mano termina sin corte: cada uno baja sus juegos, en orden desde el que tenía que levantar, y suma sus cartas sueltas (Art. 7.12).

## C8. Quedar afuera y reengancharse

1. El que pasa de 100 puntos queda afuera (Art. 7.13 y 8.1, que juegan a 101). **Opción:** 101.
2. **Opción, reenganche** (práctica común; el reglamento no lo permite, Art. 7.13): el que queda afuera vuelve una vez, con los puntos del que más tiene entre los que siguen. Solo hay reenganche si siguen al menos dos jugadores.

## C9. Fin de la partida

1. La partida termina cuando queda un solo jugador en juego: es el ganador (Art. 3).
2. Si en la misma mano quedan todos afuera, gana el que menos puntos tiene; si empatan, el que cortó (Art. 8.5 y 8.6).
3. Un chinchón la termina en el acto (C7.3).
