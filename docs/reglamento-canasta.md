# Canasta: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/canasta/`) y sus tests las citen como `(K5.2)`. No hay un reglamento oficial argentino: la canasta no está entre los juegos de los Juegos Bonaerenses. El juego nació en Montevideo en 1939, y estas reglas son las de la canasta clásica como la describe [Pagat](https://www.pagat.com/rummy/canasta.html) («Pagat»). Lo que Pagat no dice sale de [Bicycle](https://bicyclecards.com/rules/canasta) («Bicycle») y de dos reglamentos argentinos: el de las [Olimpiadas Viales](https://olimpiadasviales2013.webnode.com.ar/disciplinas/canasta/) («Viales») y el de [El Dragón Azul](https://eldragonazul.com.ar/juegos/mazo-de-prototipado/juegos/canasta/) («Dragón»). Cada regla dice de dónde viene. Lo que la app deja elegir al crear la partida está marcado como **opción**.

La app es el juez: no deja hacer jugadas ilegales, baja sola los treses rojos y hace las cuentas.

## K1. Cartas y valores

1. Se juega con 108 cartas: dos barajas inglesas de 52 y cuatro jokers (Pagat).
2. Los comodines son los cuatro jokers y los ocho doses (Pagat). Las demás son cartas naturales.
3. Cada carta vale: joker, 50; dos y as, 20; del 8 al rey, 10; del 4 al 7 y el tres negro, 5 (Pagat).
4. Los treses rojos no se juegan: son premios (K4). Los treses negros solo tapan el pozo (K7.4) o se bajan al cortar (K8.5).

## K2. Jugadores

1. **Opción:** en parejas, dos contra dos con los compañeros enfrentados (Pagat), mano a mano (Pagat), o de a tres, cada uno para sí (Dragón). En lo que sigue, «bando» es una pareja, o cada jugador cuando juega solo.
2. En la app, el turno pasa siempre al asiento siguiente. Empieza el que sigue al que reparte, y en cada mano reparte el siguiente (Pagat).

## K3. Reparto

1. Cada jugador recibe 11 cartas en parejas, 15 mano a mano (Pagat) y 13 de a tres (Dragón).
2. Las demás quedan boca abajo: el mazo. Se da vuelta la de arriba: es el pozo (Pagat).
3. Si esa carta es un comodín o un tres rojo, se da vuelta otra encima, hasta que salga una que no lo sea. El pozo empieza congelado (K7.3) (Pagat).

## K4. Treses rojos

1. El que recibe un tres rojo lo pone en la mesa y levanta otra carta del mazo. La app lo hace por todos (Pagat).
2. Cada tres rojo vale 100 puntos. Si un bando tiene los cuatro, valen 800 (Pagat).
3. Si el bando no bajó ningún juego en la mano, esos puntos se restan (Pagat).
4. El tres rojo que quedó en el pozo al empezar es del que levanta el pozo, que no saca otra carta por él (Pagat).

## K5. El turno

1. Primero se levanta: una carta del mazo en parejas, dos mano a mano y de a tres (Pagat), o todo el pozo (K7). Si en el mazo queda una sola, se levanta esa.
2. Después se puede bajar juegos y agregar cartas a los del bando (K6).
3. El turno termina tirando una carta al pozo (Pagat).
4. Salvo que corte (K8), al jugador le tiene que quedar al menos una carta después de tirar (Pagat). La app no deja bajar cartas que lo impidan.

## K6. Juegos y canastas

1. Un juego son tres o más cartas del mismo número, del 4 al as (Pagat). No hay escaleras.
2. Lleva al menos dos cartas naturales y tres comodines como mucho (Pagat).
3. Cada bando tiene un solo juego de cada número. Lo que baja cualquiera de los dos compañeros es del bando (Pagat).
4. Un juego de siete cartas o más es una **canasta**: limpia si no tiene comodines, sucia si tiene (Pagat). Se le puede seguir agregando cartas. Una limpia a la que se le agrega un comodín pasa a ser sucia (Pagat).
5. **Abrir:** el primer juego que baja un bando en la mano pide un mínimo de puntos, según lo que tenía anotado al empezarla. Con menos de 0, 15; de 0 a 1495, 50; de 1500 a 2995, 90; con 3000 o más, 120 (Pagat; Viales para el 15).
6. Para llegar al mínimo se pueden bajar varios juegos a la vez. Cuentan los puntos de las cartas (K1.3), no los premios (Pagat).

## K7. Levantar el pozo

1. Se levanta entero, y la carta de arriba se usa en el momento (Pagat).
2. Si el pozo no está congelado, se la puede bajar con dos naturales de la mano del mismo número, con una natural y un comodín, o agregar a un juego del bando (Pagat).
3. El pozo está congelado si tiene un comodín o un tres rojo (Pagat). También lo está para el bando que todavía no abrió (Pagat). Congelado, solo se levanta con dos naturales de la mano del mismo número que la de arriba.
4. No se levanta si arriba hay un comodín o un tres negro (Pagat).
5. El que abre levantando el pozo tiene que llegar al mínimo con cartas de su mano y la de arriba. Las demás del pozo no cuentan (Pagat).
6. El que tiene una sola carta no puede levantar un pozo de una sola carta (Bicycle).

## K8. Cortar

1. Corta el que se queda sin cartas: las baja todas, o baja todas menos una y la tira (Pagat).
2. Su bando tiene que tener una canasta, contando las que baja en ese turno (Pagat). Mano a mano, dos (Pagat).
3. En parejas, antes de cortar se le puede preguntar al compañero «¿puedo cortar?», una vez por turno, después de levantar y antes de bajar. La respuesta obliga: con un sí hay que cortar en ese turno, y con un no, no se puede (Pagat). La app solo deja preguntar al que puede cortar.
4. **Mano oculta:** corta en oculta el que baja toda su mano en un solo turno, con una canasta entera suya, sin haber bajado nada antes en la mano ni agregar cartas a los juegos del compañero (Pagat).
5. Solo al cortar se pueden bajar tres o cuatro treses negros, sin comodines (Pagat).

## K9. Se acaba el mazo

1. Sin cartas en el mazo, se sigue jugando mientras cada jugador levante el pozo. Cuando el que tiene el turno no puede o no quiere, la mano termina sin corte (Bicycle).
2. Si la última carta del mazo es un tres rojo, el que la levantó la pone en la mesa y la mano termina ahí (Bicycle).

## K10. Los puntos de la mano

1. Cada bando suma el valor de las cartas que bajó y resta el de las que le quedaron en la mano, también las del que cortó o su compañero (Pagat).
2. Suma 500 por cada canasta limpia y 300 por cada sucia (Pagat).
3. Cortar suma 100, y en oculta, 100 más (Pagat).
4. Los treses rojos suman o restan según K4.

## K11. La partida

1. Se juega a 5000 puntos (Pagat). **Opción:** a 3000 o a 1500, para partidas más cortas (de la app).
2. Termina con la mano en la que algún bando llega. Gana el que más puntos tiene (Pagat). Si empatan arriba, se juega otra mano (de la app).
