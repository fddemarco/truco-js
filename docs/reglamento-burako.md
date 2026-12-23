# Burako: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/burako/`) y sus tests las citen como `(U5.2)`. Parten del reglamento de los Juegos Bonaerenses ([Burako, adultos mayores, 2026](https://juegos.gba.gob.ar/wp-content/uploads/2026/reglamentos/especificos/deportes_adultos_mayores/burako.pdf), citado como «Art. N»), que es para dos jugadores. El juego en parejas, y lo que ese reglamento no dice, sale de [Pagat](https://pagat.com/rummy/burako.html) («Pagat») y de la hoja que trae la caja de [Ruibal](https://ruibalgames.com/wp-content/uploads/2015/10/Reglas-de-juego-Burako.pdf) («Ruibal»). Cada regla dice de dónde viene. Lo que la app deja elegir al crear la partida está marcado como **opción**.

La app es el juez: no deja hacer jugadas ilegales, reparte los muertos y hace las cuentas.

## U1. Fichas y valores

1. Se juega con 106 fichas: del 1 al 13 en cuatro colores (negro, azul, rojo y amarillo), dos de cada una, y dos comodines (Pagat).
2. Los comodines son los dos con figura y los ocho doses (Art. 10.1).
3. Cada ficha vale: comodín, 50; dos, 20; uno, 15; del 8 al 13, 10; del 3 al 7, 5 (Pagat).

## U2. Jugadores

1. **Opción:** en parejas, dos contra dos con los compañeros enfrentados (Pagat), o mano a mano (Art. 1). En lo que sigue, «bando» es una pareja, o cada jugador cuando juega solo.
2. El turno pasa siempre al asiento siguiente. La primera mano la empieza uno al azar, y cada mano siguiente, el que sigue (Pagat).

## U3. Reparto

1. Cada jugador recibe 11 fichas en parejas (Pagat) y 12 mano a mano (reglamento bonaerense). En mano a mano hay mesas que reparten 15 (Pagat, Ruibal).
2. Se apartan dos **muertos** de 11 fichas, uno para cada bando (Pagat).
3. Las demás quedan boca abajo: el mazo, de 40 fichas en parejas y 60 mano a mano. El pozo empieza vacío (Pagat).

## U4. El turno

1. Primero se roba: una ficha del mazo, o el pozo entero (Art. 11.5). No hace falta usar ninguna ficha del pozo para llevárselo, ni que tenga una cantidad mínima (Art. 11.12).
2. El que empieza la mano puede tirar al pozo la primera ficha que robó y robar otra (Art. 11.4). Es solo en su primer turno, antes de bajar nada.
3. Después se puede bajar juegos y agregar fichas a los del bando (U5). No se pide un mínimo de puntos para bajar (ninguna fuente lo pide).
4. El turno termina tirando una ficha al pozo (Art. 11.8), que queda a la vista.
5. El que se lleva un pozo de una sola ficha no puede tirar esa misma ficha en ese turno, salvo que no tenga otra (de la app: si no, dos jugadores podrían pasarse la misma ficha sin fin).

## U5. Juegos

1. Una **escalera** son tres o más fichas seguidas del mismo color. El 1 va antes del 2 o después del 13, nunca en el medio (Art. 6.1).
2. Una **pierna** son tres o más fichas del mismo número, de cualquier color, repetidos o no (Art. 6.2, Pagat). También puede ser de doses: ahí los doses valen como doses.
3. Cada juego lleva **un comodín** como mucho (Pagat). El reglamento bonaerense permite dos si hay el doble de fichas (Art. 6.5); la app sigue la forma más común.
4. Un dos en su lugar, en una escalera de su color, no es comodín. Ese juego puede llevar además un comodín (Pagat).
5. El comodín de una escalera cambia de lugar si llega la ficha que reemplaza, pero no sale del juego (Art. 10.2 y 10.3). La app lo acomoda sola: tapa el hueco si hay uno y si no, va a una punta. Un dos que hacía de comodín y queda en su lugar deja de serlo (Art. 10.2).
6. Lo que baja cualquiera de los dos compañeros es del bando (Pagat). Un bando puede tener varios juegos del mismo número o color, que no se juntan entre sí (de la app).

## U6. Canastas

1. Un juego de siete fichas o más es una **canasta** (Pagat).
2. Es **pura** si no tiene comodines e **impura** si tiene (Art. 6.3). Un dos en su lugar no la ensucia (Art. 10.2).
3. Se le puede seguir agregando fichas. Una pura a la que se le agrega un comodín pasa a ser impura, y una impura cuyo comodín era un dos que queda en su lugar pasa a ser pura (consecuencia de U5.5).

## U7. El muerto

1. El primero de cada bando que se queda sin fichas se lleva un muerto: 11 fichas nuevas (Pagat).
2. **Compra directa:** baja todas sus fichas, toma el muerto y sigue jugando en el mismo turno (Art. 8.3).
3. **Compra indirecta:** se queda sin fichas al tirar la última. Toma el muerto y lo juega desde su próximo turno (Art. 8.4).

## U8. Cerrar

1. Cierra la mano el que se queda sin fichas cuando su bando ya se llevó el muerto y tiene al menos una canasta (Art. 12.2 y 12.3), contando las que baja en ese turno.
2. Se puede cerrar bajando todas las fichas o tirando la última, y esa última puede ser un comodín (Art. 11.12). Pagat aclara que las fuentes no coinciden en si hay que tirar una ficha para cerrar; en la app no hace falta.
3. Si todavía no se puede cerrar y el muerto ya se compró, no se puede quedar sin fichas: hay que guardar al menos dos, una para tirar y otra para seguir. La app no deja bajar fichas que lo impidan.

## U9. Se acaba el mazo

1. El que roba la última ficha del mazo termina su turno, y ahí se acaba la mano sin cierre (Pagat deja sin aclarar si el siguiente podría llevarse el pozo; en la app no).
2. Si ningún bando tiene una canasta, la mano no vale: nadie anota y se juega de nuevo, con el mismo jugador empezando (Art. 13.1).
3. Si alguno tiene, se cuenta como siempre, sin los puntos del cierre (Art. 14.1).

## U10. Los puntos de la mano

1. Cada bando suma el valor de las fichas que bajó y resta el de las que le quedaron en la mano (Pagat), las del muerto incluidas si se lo había llevado.
2. Suma 200 por cada canasta pura y 100 por cada impura (Art. 7.1 y 7.2).
3. Cerrar suma 100 (Pagat).
4. El bando que no se llevó el muerto resta 100 (Art. 9.1).

## U11. La partida

1. Se juega a 3000 puntos (Pagat, Ruibal). **Opción:** a 2000 o a 1500, que es a lo que se juega en los Juegos Bonaerenses.
2. Termina con la mano en la que algún bando llega. Gana el que más puntos tiene (Pagat). Si empatan arriba, se juega otra mano (de la app).
