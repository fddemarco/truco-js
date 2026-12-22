# Conga: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/conga/`) y sus tests las citen como `(K6.2)`. La conga es hermana del chinchón (así se la llama en la Argentina y el Uruguay) y no tiene reglamento oficial: cada mesa juega la suya. Estas salen de cómo la cuentan cuatro fuentes, y cada regla dice de cuál viene:

- **CG:** [Reglas de la Conga, Conecta Games](https://conectagamesblog.wordpress.com/2015/12/18/reglas-de-la-conga/); lo mismo publica [Diario Popular](https://www.diariopopular.com.ar/suerte/quien-se-trepa-la-conga-n349414).
- **TPMP:** [Datos útiles: la conga, Todo Por La Misma Plata](http://todoporlamismaplata.blogspot.com/2018/01/nueva-seccion-datos-utiles-hoy-la-conga.html).
- **WP:** la conga uruguaya en [Chinchón, Wikipedia](https://en.wikipedia.org/wiki/Chinch%C3%B3n_(card_game)).
- **CGG:** [Reglas de la Conga y el Chinchón, Cartas.gg](https://cartas.gg/reglas/chinchon).

Lo que ninguna dice se juega como en el [chinchón](reglamento-chinchon.md) de la app, citado como `(C4.4)`. Lo que se elige al crear la partida está marcado como **opción**.

En qué se distingue del chinchón de la app: el as de oros es el comodín, el mano arranca con ocho cartas, no se corta en la primera vuelta, y al que corta con todo en juegos nadie le agrega cartas.

## K1. Mazo y valores

1. Se juega con las 40 cartas españolas (sin ochos ni nueves), y el **as de oros es el comodín** (CG). **Opciones** (CG): 48 cartas, con ochos y nueves y el mismo comodín; o 50, con dos comodines pintados, y ahí el as de oros es una carta como las demás.
2. Para las escaleras, las cartas siguen su número; con 40 cartas, después del 7 viene el 10. El as va solo abajo, antes del 2 (C1.2).
3. Al final de cada mano, cada carta suelta suma su número: la sota 10, el caballo 11 y el rey 12 (CG, TPMP). Un comodín suelto suma 25 (CG y CGG; en otras mesas, 50).

## K2. Jugadores

1. Se juega de 2 a 4, cada uno para sí (CG, TPMP). Gana el último que queda en juego.

## K3. Reparto

1. El que reparte da siete cartas a cada jugador, de a una, empezando por el siguiente, que es el **mano** (TPMP). El primer repartidor se sortea, y en cada mano nueva reparte el siguiente que sigue en juego (C3.2).
2. El mano recibe una octava carta (TPMP, WP). No hay carta dada vuelta: el mano abre tirando la que menos le sirva, y con ella empieza el pozo. Las demás quedan boca abajo: el mazo.

## K4. El turno

1. Después del mano, cada jugador en su turno levanta una carta, la de arriba del mazo o la de arriba del pozo (CG, TPMP), y tira una al pozo o corta (K6).
2. No puede tirar la misma carta que acaba de levantar del pozo (C4.3).
3. Un comodín no se tira (C4.4).

## K5. Juegos

1. Un juego es una **escalera**, tres o más cartas seguidas del mismo palo, o una **pierna**, tres o cuatro del mismo número (CG, TPMP).
2. Un comodín reemplaza cualquier carta, pero cada juego lleva uno como mucho (Conecta Games, en su aplicación), y nunca se agrega a los juegos de otro (C5.4).
3. El as de oros comodín es siempre comodín, también en una escalera de oros: 1, 2 y 3 de oros es un juego con comodín.

## K6. Cortar

1. Un jugador puede cortar en vez de tirar si, apartando una carta boca abajo, las que le quedan sueltas suman 5 o menos (CG, TPMP). Cortar no es obligatorio (CG).
2. En la **primera vuelta** no se corta: hay que esperar a que todos hayan tirado una carta (TPMP).
3. No se corta con los **dos comodines** en la mano (CG). Solo puede pasar con 50 cartas.
4. No se corta si con lo que queda suelto uno **pasa el límite** (WP: con 96 puntos o más, solo se puede con lo que no lleve a pasar de 100).
5. El que corta baja sus juegos. Después, cada uno de los demás, en orden, baja los suyos y puede agregar cartas a los ya bajados, de cualquiera (CG, TPMP). La app lo hace por todos, de la forma que menos puntos le deja a cada uno.
6. Si el que cortó no dejó ninguna carta suelta, **nadie agrega cartas**: los demás solo bajan sus propios juegos (CG).

## K7. Los puntos de cada mano

1. Cada uno suma lo que le quedó suelto, también el que cortó (CG, TPMP).
2. **Menos diez:** quien corta con sus siete cartas en juegos resta 10 (todas). No hay mínimo: se puede quedar por debajo de cero (TPMP).
3. **Conga:** quien corta con las siete cartas en una sola escalera, sin comodín, gana la partida en el acto (todas). Con comodín, vale como menos diez (TPMP).
4. Si se acaba el mazo, el pozo, menos su carta de arriba, se mezcla y pasa a ser el mazo; si se acaba otra vez, la mano termina sin corte y cada uno suma lo suelto (C7.4).

## K8. Quedar afuera y reengancharse

1. El que pasa de 100 puntos queda afuera (CG; TPMP: a los 101). **Opciones** (CGG): 70 o 150.
2. **Reenganche:** el que queda afuera vuelve una vez, con los puntos del que más tiene entre los que siguen, si siguen al menos dos (TPMP, WP, CGG). **Opción:** sin reenganche.

## K9. Fin de la partida

1. La partida termina cuando queda un solo jugador (CG), o en el acto con una conga (K7.3).
2. Si en una mano sin corte quedan todos afuera, gana el que menos puntos tiene (CGG); si empatan, el que está sentado primero.
