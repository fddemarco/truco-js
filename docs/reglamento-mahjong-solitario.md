# Mahjong solitario: reglas del juego

Las reglas que sigue la app, numeradas para que el código (`frontend/src/lib/mahjong/`) y sus tests las citen como `(M2.1)`. El mahjong solitario no tiene reglamento oficial: estas son las reglas de la versión más difundida, la de la figura de la tortuga ([Mahjong solitaire](https://en.wikipedia.org/wiki/Mahjong_solitaire) en Wikipedia describe las 144 fichas y cuándo una está libre, y cita un análisis de diez millones de tortugas repartidas al azar en el que cerca del 3% no se podía ganar). Las figuras, las ayudas y el tiempo (M3 a M6) son decisiones de la app.

La app muestra estas mismas reglas en `/mahjong/rules`, en español y en inglés (`frontend/src/lib/mahjong/rules/`). Si cambia una, cambian los tres textos.

## M1. Las fichas

1. El juego tiene 144 fichas. Tres palos con números del 1 al 9 (círculos, bambúes y caracteres), cuatro fichas de cada una.
2. Los cuatro vientos (este, sur, oeste y norte) y los tres dragones (rojo, verde y blanco), cuatro fichas de cada uno.
3. Cuatro flores y cuatro estaciones, una ficha de cada una.
4. El 1 de bambúes es un pájaro. El dragón blanco es un marco azul.

## M2. Cómo se saca un par

1. Una ficha está **libre** si no tiene ninguna encima, ni siquiera a medias, y su lado izquierdo o su lado derecho está abierto. Lo que tenga arriba o abajo en su misma capa no la traba.
2. Se sacan dos fichas libres que hacen par: dos iguales. Las flores hacen par entre sí aunque sean distintas, y las estaciones también.
3. Tocá una y después la otra. Si la segunda no hace par, pasa a ser la elegida.
4. Se gana cuando no queda ninguna ficha. Si quedan fichas y ningún par libre, la partida está trabada: se puede mezclar, deshacer o empezar de nuevo (M5).

## M3. Las figuras

1. Las fichas se apilan en una figura, en capas. La app tiene cinco: Tortuga (la clásica), Cancha y Mate, de 144 fichas; Sol de Mayo, de 100; y Obelisco, de 72.
2. En las figuras de menos de 144 fichas entran pares sacados al azar del juego completo.
3. La dificultad que dice cada figura sale de cuántas veces se limpia la mesa jugando al azar: más de la mitad en las fáciles, menos de un cuarto en las difíciles.

## M4. El reparto

1. **Todos los repartos se pueden ganar.** La app los arma al revés, desde la mesa vacía, de a pares.
2. Que se pueda no quiere decir que cualquier camino sirva: si sacás el par equivocado, la partida se puede trabar.

## M5. Las ayudas

1. **Pista:** marca un par libre. No es cualquiera: la app juega muchas veces lo que queda y elige el par con el que más veces se limpia la mesa.
2. **Mezclar:** las fichas que quedan cambian de lugar entre sí, y lo que queda se puede ganar otra vez. No se puede mezclar cuando las últimas están una encima de otra.
3. **Deshacer:** devuelve el último par, tantas veces como quieras, hasta la última mezcla.
4. **Empezar este reparto de nuevo:** las mismas fichas en los mismos lugares.
5. **Libres:** oscurece las fichas trabadas. Se puede apagar.

## M6. El tiempo

1. El reloj arranca con el primer toque y se detiene cuando la app no está a la vista.
2. El mejor tiempo de cada figura es el de una partida ganada sin pistas y sin mezclar, en un reparto nuevo. Deshacer y ver las libres no lo quitan.
3. La partida y los tiempos se guardan en este dispositivo.
