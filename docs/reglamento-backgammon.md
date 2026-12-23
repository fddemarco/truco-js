# Backgammon: reglas del juego

Las reglas que sigue la app, numeradas para que el motor (`backend/app/backgammon/`) y sus tests las citen como `(B4.2)`. No hay un reglamento oficial argentino: el backgammon no está entre los juegos de los Juegos Bonaerenses. Estas reglas son las internacionales, tal como las explica [Backgammon Galore](https://bkgm.com/rules.html) («Galore»), con lo que se juega distinto en un partido a varios puntos tomado del [manual de GNU Backgammon](https://gnubg.readthedocs.io/en/latest/rules.html) («GNU»). Cada regla dice de dónde viene. Lo que la app deja elegir al crear la mesa está marcado como **opción**.

La app es el juez: tira los dados, muestra a dónde puede ir cada ficha y no deja hacer una jugada que las reglas no permiten. Los números de cada tiro los sortea la partida antes de que los dados se muevan (`docs/adr/0017-dice-results-from-the-server.md`).

## B1. Elementos

1. Un tablero con 24 casillas en forma de triángulo, en cuatro cuadrantes de seis. La barra separa los dos cuadrantes de la derecha de los dos de la izquierda (Galore).
2. Cada jugador tiene quince fichas de su color, dos dados y un cubilete (Galore).
3. Cada jugador numera las casillas desde su lado, del 1 al 24. Las casillas 1 a 6 son su **casa**. La casilla 1 de uno es la 24 del otro (Galore).
4. **Opción:** el cubo de doblar, un dado grande con los números 2, 4, 8, 16, 32 y 64 (Galore).

## B2. Cómo empieza

1. Cada jugador pone dos fichas en su casilla 24, cinco en la 13, tres en la 8 y cinco en la 6 (Galore).
2. Cada uno tira un dado. Empieza el que saca más, y juega su primer turno con esos dos números. Si sacan lo mismo, tiran otra vez (Galore).
3. Después, el turno pasa de uno a otro, y cada uno tira sus dos dados (Galore).

## B3. Mover

1. Las fichas van siempre de las casillas altas a las bajas, hacia la casa de su dueño (Galore).
2. Cada dado es un movimiento: con un 5 y un 3 se mueve una ficha cinco casillas y otra tres, o la misma ficha las ocho, si puede apoyarse en el medio (Galore).
3. Una ficha puede ir a una casilla vacía, a una con fichas propias o a una con una sola ficha del rival. No puede apoyarse donde el rival tiene dos o más: esa casilla está **cerrada** (Galore).
4. Con un doble se juega cuatro veces el mismo número (Galore).
5. Hay que usar los dos dados si se puede, y los cuatro movimientos de un doble, o todos los que se pueda (Galore).
6. Si se puede jugar un dado o el otro pero no los dos, hay que jugar el mayor (Galore).
7. El que no puede mover nada pierde el turno (Galore).

## B4. Comer y entrar

1. Una ficha sola en una casilla está descubierta. Si una ficha del rival cae ahí, la come y la ficha comida va a la barra (Galore).
2. El que tiene fichas en la barra tiene que entrarlas antes de mover cualquier otra (Galore).
3. Una ficha entra por la casa del rival, en la casilla que dice el dado: con un 4, en la 21 propia, que es la 4 del rival. No entra si esa casilla está cerrada (Galore).
4. Si las seis casillas de la casa del rival están cerradas, ningún dado sirve para entrar, y el que tiene una ficha en la barra pierde el turno sin tirar (práctica común).

## B5. Sacar fichas

1. Con las quince fichas en su casa, el jugador puede empezar a sacarlas del tablero (Galore).
2. Un dado saca una ficha de la casilla de ese número (Galore).
3. Si no hay fichas en esa casilla ni en una más alta, saca una de la más alta que tenga fichas. Si hay fichas en una más alta, hay que mover una de esas (Galore).
4. Si a un jugador le comen una ficha mientras saca, no puede seguir sacando hasta que la traiga de vuelta a su casa (Galore).
5. Gana la partida el primero que saca sus quince fichas (Galore).

## B6. Cuánto vale una partida

1. Una partida ganada vale un punto (Galore).
2. **Gammon:** si el que pierde no sacó ninguna ficha, vale dos (Galore).
3. **Backgammon:** si además tiene alguna en la barra o en la casa del ganador, vale tres (Galore).

## B7. El partido

1. **Opción:** se juega hasta 1, 3, 5 o 7 puntos. Viene en 3.
2. Gana el partido el primero que llega a esos puntos. Los que sobran no cuentan (GNU).

## B8. El cubo de doblar

1. **Opción:** se juega con el cubo o sin él. Viene sin él.
2. La partida empieza valiendo 1, con el cubo en el medio. El jugador al que le toca, antes de tirar, puede proponer que valga el doble (Galore).
3. El rival puede rechazar, y entonces pierde la partida por lo que valía antes. O puede aceptar, y la partida sigue al doble (Galore).
4. El que acepta se queda con el cubo, y solo él puede volver a doblar (Galore).
5. El gammon y el backgammon valen dos y tres veces lo que dice el cubo (Galore).
6. **Regla Crawford:** cuando a un jugador le falta un solo punto, la partida siguiente se juega sin doblar. Después se puede otra vez (GNU).
7. El cubo llega hasta 64, y no puede doblar un jugador al que ya le alcanza con lo que vale la partida para ganar el partido: no ganaría nada (regla de la app).
8. No se usan los dobles automáticos, los «beavers» ni la regla Jacoby: son de las partidas por dinero (GNU).
