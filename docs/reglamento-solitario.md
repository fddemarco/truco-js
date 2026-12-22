# Solitario español: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`frontend/src/lib/solitario/`) y sus tests las citen como `(S3.1)`. Es el solitario clásico de siete columnas (Klondike) jugado con la baraja española. No tiene reglamento oficial. Lo que la app deja elegir está marcado como **opción**.

El Klondike se juega con cartas inglesas y alterna colores: una roja sobre una negra. La baraja española tiene cuatro palos sin dos colores, así que la regla de las columnas se adapta: cada carta va sobre una de **otro palo**. Es la adaptación que usan otros solitarios con esta baraja, como [Solitario Español](https://apps.apple.com/us/app/id568973804) y [iSolitario Español](https://apps.apple.com/es/app/isolitario-espa%C3%B1ol/id1331631805), que también juega con siete columnas, 40 o 48 cartas y el mazo de a una o de a tres. Partir los palos en dos colores (oros y copas contra espadas y bastos) habría obligado a recordar una división que las cartas no muestran.

## S1. La baraja

1. Se juega con la baraja española, sin comodines. Juega una sola persona.
2. Son 40 cartas, las del truco: cada palo va del as al siete y sigue con la sota (10), el caballo (11) y el rey (12). No hay ochos ni nueves, así que **después del siete viene la sota**.
3. **Opción:** 48 cartas, con los ochos y los nueves.

## S2. El reparto

1. Se arman siete columnas: la primera con una carta, la segunda con dos y así hasta la séptima, con siete. Solo la última carta de cada columna queda boca arriba.
2. Las cartas que sobran forman el **mazo**, boca abajo: 12 con la baraja de 40 y 20 con la de 48.
3. La app solo reparte solitarios que se pueden ganar: antes de repartir busca una forma de resolverlo, y si no la encuentra mezcla de nuevo.

## S3. Las columnas

1. En una columna las cartas van de mayor a menor, y cada una sobre una de **otro palo**: sobre el 7 de oros va un 6 de copas, de espadas o de bastos, pero no el 6 de oros.
2. Se puede mover la última carta de una columna o una escalera: una carta boca arriba con todas las que tiene encima.
3. Cuando una carta boca abajo queda última, se da vuelta.
4. En una columna vacía solo va un **rey**, solo o con su escalera.
5. La última carta de una pila puede volver a una columna, si ahí entra.
6. En la app, un toque lleva la carta al primer lugar donde entra: su pila, si no una columna, y si no una columna vacía. Arrastrándola elegís el lugar.

## S4. Las pilas

1. Arriba hay cuatro **pilas**, una por palo. Cada una empieza con el as y sube de a una, siempre del mismo palo, hasta el rey.

## S5. El mazo y el pozo

1. Las cartas del mazo se dan vuelta sobre el **pozo**, de a una. **Opción:** de a tres.
2. Del pozo solo se juega la última carta. Al jugarla queda libre la que estaba debajo.
3. Cuando se termina el mazo, el pozo se da vuelta entero, sin mezclar, y se empieza otra vez. No hay límite de vueltas.

## S6. El final

1. Se gana cuando las cuatro pilas llegan al rey.
2. Cuando ya no se puede destapar, subir a su pila ni jugar del pozo ninguna carta, ni siquiera acomodando antes las que están boca arriba, no queda nada útil por jugar. La app avisa, y se puede deshacer o empezar otra partida.
3. Cuando ya no quedan cartas boca abajo en las columnas y todo puede subir, el botón «Terminar» lleva las cartas a sus pilas.

## S7. Las ayudas

1. Se puede deshacer hasta el principio, las veces que quieras.
2. La pista es la próxima jugada de un camino que gana. La app lo busca mirando también las cartas tapadas, así que puede decirte que desde ahí ya no se puede ganar.
3. Podés volver a empezar el mismo reparto. Cuenta como la misma partida.
4. El tiempo corre desde la primera jugada y se detiene si dejás la página. Las partidas, el mejor tiempo y la menor cantidad de jugadas se guardan en este dispositivo, por separado para cada forma de jugar.

## Qué tan difícil es

Medido con el buscador de soluciones de la app (`solver.ts`), mirando hasta 5.000 posiciones por reparto, en 300 repartos al azar de cada forma de jugar. «Sin pensar» es un jugador que hace siempre la primera jugada que ve, en 400 repartos que se pueden ganar.

| Baraja | Mazo     | Repartos con solución encontrada | Gana sin pensar |
| ------ | -------- | -------------------------------- | --------------- |
| 40     | de a una | 95%                              | 28%             |
| 40     | de a 3   | 92%                              | 14%             |
| 48     | de a una | 94%                              | 23%             |
| 48     | de a 3   | 90%                              | 10%             |
