# Casita robada: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/casita/`) y sus tests las citen como `(R4.2)`. La casita robada es un juego familiar sin reglamento oficial: estas reglas recogen la forma común de jugarlo en Argentina, según tres fuentes, y completan lo que ninguna dice:

- **Córdoba:** la ficha [La casita robada](https://hacemosescuela.cba.gov.ar/wp-content/uploads/2023/07/primaria-matematica-lacasitarobada.pdf) del Ministerio de Educación de Córdoba.
- **Naipes:** el blog [Reglamento de juegos de naipes](http://reglamentodejuegosdenaipes.blogspot.com/).
- **Pagat:** [Stealing Bundles](https://www.pagat.com/fishing/bundle.html), que cuenta la casita robada como su versión argentina.

Cada regla dice de dónde viene. Lo que la app deja elegir al crear la partida está marcado como **opción**.

## R1. Mazo

1. Se juega con la baraja española de 40 cartas: del 1 al 7, sota, caballo y rey de cada palo (Naipes y Pagat: 40 o 48 cartas).
2. Solo importa el número: dos cartas son iguales si tienen el mismo, sean del palo que sean (Pagat).

## R2. Jugadores

1. Juegan de 2 a 4, cada uno para sí (Naipes, Pagat).

## R3. Reparto

1. El que reparte da tres cartas a cada jugador y pone cuatro boca arriba en la mesa (Córdoba, Naipes).
2. Cuando todos jugaron sus tres cartas, el mismo repartidor da otras tres a cada uno, sin poner cartas en la mesa, hasta que se acaba el mazo (Naipes, Pagat). Con dos jugadores hay seis repartos por mano; con tres, cuatro; con cuatro, tres.
3. El primer repartidor se sortea, y en cada mano nueva reparte el siguiente (práctica común).
4. Se juega hacia la derecha (Pagat). En la app, «la derecha» es el asiento siguiente. Empieza el que sigue al repartidor.

## R4. La jugada

En su turno, cada uno juega **una** carta de su mano, y con ella hace **una** de estas cosas:

1. **Levantar.** Si en la mesa hay cartas de su número, se las lleva todas junto con la que jugó (Pagat).
2. **Robar.** Si la carta de arriba de la casita de otro jugador es de su número, se lleva la casita entera (Córdoba, Naipes, Pagat).
3. **Agregar.** Si la carta de arriba de su propia casita es de su número, la pone encima (práctica común: algunas mesas lo juegan y otras no).
4. **Tirar.** La deja boca arriba en la mesa. Solo se tira cuando con ninguna carta de la mano se puede levantar, robar ni agregar (Naipes: el que no puede llevarse nada deja una carta).
5. Si la carta sirve para más de una cosa, el jugador elige una: la casita ajena cuenta «como una carta más de la mesa» (Naipes).

## R5. La casita

1. Las cartas que se lleva cada jugador se apilan boca arriba a su lado: esa es su casita (Córdoba).
2. La carta con la que se jugó queda arriba de todo (Pagat). Es la única que se ve, y la que los demás necesitan igualar para robar.
3. Lo robado va debajo de la carta jugada y encima de la casita que ya se tenía (Pagat). El robado se queda sin casita, y arma otra con lo próximo que se lleve.

## R6. Fin de la mano

1. La mano termina cuando se acabó el mazo y todos jugaron sus cartas.
2. Las cartas que quedan en la mesa se las lleva el último que levantó o robó (Córdoba, Pagat). Si nadie lo hizo, no son de nadie.
3. Gana la mano el que tiene más cartas en su casita (Córdoba, Naipes, Pagat).
4. Si empatan los que más tienen, la mano no es de nadie y se juega otra (ninguna fuente lo aclara: es una regla de la app).

## R7. Fin de la partida

1. **Opción:** cuántas manos hay que ganar. La partida se juega a una mano ganada (lo de siempre), a dos o a tres.
