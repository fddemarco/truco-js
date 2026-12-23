# ¿Dónde está la bolita?: reglas del juego

Las reglas que sigue la app, numeradas para que el código (`frontend/src/lib/bolita/`) y sus tests las citen como `(B2.1)`. No hay un reglamento oficial: el juego se conoce como estafa callejera, en la que la bolita se saca del vaso sin que se vea. Acá es un juego de atención, y B2 dice lo que la app promete para que siempre se pueda ganar mirando. Las velocidades, los largos, la partida (B3 y B4) y el Modo Fiesta (B7) son decisiones de la app.

La app muestra estas mismas reglas en `/bolita/rules`, en español y en inglés (`frontend/src/lib/bolita/rules/`). Si cambia una, cambian los tres textos.

La mezcla la decide el navegador, así que alguien que mire por dentro de la página puede saber dónde está la bolita. Alcanza para jugar solo; un ranking en línea necesitaría otra cosa (ADR 0016).

## B1. La mesa

1. De tres a siete vasos enlozados boca abajo, en fila, y una bolita.
2. La bolita entra en un vaso a la vista. Desde ahí **nunca sale de su vaso**: solo se mueve porque se mueve el vaso.
3. Cada ronda empieza con la bolita donde la dejó la anterior.

## B2. La mezcla

1. **La mezcla entera se decide antes del primer movimiento.** Nada de lo que hagas la cambia, y el lugar donde termina la bolita sale solo de seguir los cambios. Si seguís el vaso, ganás.
2. Un cambio: dos vasos se pasan el lugar, uno por delante y otro por detrás. Están a tres lugares como mucho, y un cambio nunca deshace el anterior.
3. **Dos a la vez:** con cuatro vasos o más se puede elegir que dos pares cambien juntos cada vez que hay lugar. Los pares no se cruzan.
4. Entre dos cuadros de la pantalla un vaso no avanza más de medio lugar, así que nunca se confunde con el de al lado. Si el dispositivo se traba, la mezcla va más lenta: no se saltea nada.
5. La cámara no se mueve mientras los vasos se mueven.

## B3. La velocidad

1. Se elige al empezar: Tranquila, Normal, Rápida o Relámpago. Cada una tiene una velocidad de arranque y un tope.
2. Durante la partida la velocidad sube con cada bolita que encontrás, en forma de S: al principio crece poco, después cada vez más, y se aplana al llegar al tope.
3. Cada mezcla hace lo mismo en chico: arranca más lenta y llega a la velocidad de la ronda.
4. Un cambio entre vasos alejados tarda más que uno entre vecinos.

## B4. La partida

1. Se eligen los vasos, la velocidad, el largo de la mezcla (Corta, Media o Larga) y si hay dos cambios a la vez.
2. Cada bolita encontrada suma uno. Con más bolitas, la mezcla también se alarga.
3. Un error no baja ni sube la velocidad. Al tercer error termina la partida.

## B5. La repetición en vidrio

1. Después de elegir se puede ver la misma mezcla otra vez con los vasos de vidrio: primero para atrás, hasta donde empezó, y después como fue.
2. No cuesta nada y no cambia la partida.

## B6. Lo que se guarda

1. La partida y el récord de cada combinación de opciones se guardan en este dispositivo.
2. Si salís en medio de una ronda, al volver se juega la misma mezcla desde el principio.

## B7. Modo Fiesta

1. Es una opción de la partida: en medio de la mezcla pasan cosas. Las sorpresas salen de un mazo mezclado con una de cada una, que se vuelve a armar cuando se termina. La primera ronda es normal; después hay una sorpresa por ronda, dos desde la sexta y tres desde la undécima. La que no entra en la mesa espera en el mazo.
2. **También las sorpresas se deciden antes del primer movimiento,** y pasan entre un cambio y otro, con los vasos quietos en su lugar. Nunca tocan un vaso con bolita, así que mirando siempre se gana. Cada una dice su nombre cuando aparece.
3. Las sorpresas:
   - **Más bolitas:** entran dos bolitas, o tres con seis vasos o más. Se eligen tantos vasos como bolitas; hasta elegir el último, tocar otra vez un vaso lo saca. Cada bolita encontrada suma uno, y si falta alguna es un solo error.
   - **Cambio de colores:** los vasos se pintan al empezar y dos veces más durante la mezcla, y cada uno queda siempre con otro color.
   - **Cerveza:** se cae un chopp sobre el paño y los vasos patinan: el resto de la mezcla va un 25 % más rápido.
   - **Patada:** un botín se lleva un vaso vacío y los demás se juntan. Con tres vasos llega después del último cambio.
   - **Otro vaso:** cae un vaso vacío en la fila. Con siete no hay lugar.
   - **Apagón:** se corta la luz hasta que termina la mezcla. Los vasos se siguen viendo, apenas.
4. Antes de la ronda siguiente la mesa se ordena a la vista: se van las otras bolitas, los colores y la cerveza, y la fila vuelve a tener los vasos elegidos. La bolita naranja se queda en su vaso. La repetición en vidrio muestra las bolitas y los vasos que entran y salen, y nada más.
5. Tiene su propio récord para cada combinación de opciones.
