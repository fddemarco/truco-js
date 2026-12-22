# Letrero: reglas del juego

Las reglas que sigue la app en su juego de palabras cruzadas, numeradas para que el motor (`backend/app/palabras/`) y sus tests las citen como `(P4.2)`. Poner palabras cruzadas en un tablero con letras que valen puntos es una idea vieja y de todos; el tablero, la cantidad de fichas, sus valores, el premio por usar las siete y el nombre son propios de esta app, y no los de ningún juego comercial. De dónde salen los diccionarios está en `docs/adr/0015-word-lists-with-free-licences.md`.

## P1. Las fichas

1. La bolsa tiene 84 fichas: 82 con una letra y su valor, y 2 comodines. Hay un juego de fichas por idioma, y se elige el idioma de la partida antes de empezar.
2. Las letras y los valores en español:

   | Valor | Letras                                                      |
   | ----- | ----------------------------------------------------------- |
   | 1     | A ×10, E ×9, O ×8, S ×6, R ×6, I ×5, N ×5, L ×4, U ×4, T ×4 |
   | 2     | D ×3, C ×3, M ×2, P ×2                                      |
   | 3     | B ×1, G ×1                                                  |
   | 4     | F ×1, H ×1, V ×1, Y ×1                                      |
   | 5     | Z ×1                                                        |
   | 6     | J ×1                                                        |
   | 7     | Q ×1                                                        |
   | 8     | Ñ ×1, X ×1                                                  |

3. Y en inglés:

   | Valor | Letras                                                |
   | ----- | ----------------------------------------------------- |
   | 1     | E ×10, A ×8, I ×6, O ×5, N ×5, R ×5, S ×5, T ×5, L ×4 |
   | 2     | D ×4, U ×3, C ×3, G ×2                                |
   | 3     | H ×2, M ×2, P ×2, Y ×2                                |
   | 4     | B ×1, F ×1, W ×1                                      |
   | 5     | K ×1, V ×1                                            |
   | 7     | X ×1                                                  |
   | 8     | J ×1                                                  |
   | 9     | Q ×1, Z ×1                                            |

4. En español no hay fichas de K ni de W: esas letras se ponen con un comodín. CH, LL y RR se escriben con dos fichas.
5. El comodín vale por la letra que elija quien lo pone. Vale 0 puntos y sigue siendo esa letra el resto de la partida.

## P2. El reparto

1. Se juega de 2 a 4, cada uno para sí. Quién empieza se sortea.
2. Cada jugador recibe siete fichas, que los demás no ven. El resto queda en la bolsa.

## P3. El tablero

1. El tablero tiene 13 por 13 casillas. Algunas multiplican: las redondas, el valor de la letra que se les pone encima (×2 o ×3); los rombos, el de la palabra entera (×2 o ×3).
2. La casilla del centro es el sol. La primera palabra tiene que pasar por ahí, y vale el doble.

## P4. El turno

1. En su turno, cada jugador pone una o más fichas en una sola línea, de izquierda a derecha o de arriba hacia abajo, sin dejar huecos: entre las fichas nuevas puede haber fichas que ya estaban.
2. La primera palabra tiene dos letras o más y pasa por el sol (P3.2).
3. Las demás tienen que tocar por un lado alguna ficha del tablero.
4. Todas las palabras de dos letras o más que se forman tienen que estar en el diccionario, también las que quedan cruzadas.
5. En lugar de jugar, se pueden cambiar fichas: se eligen las que no sirven, se saca la misma cantidad de la bolsa y se devuelven las elegidas. No se pueden cambiar más fichas que las que quedan en la bolsa. Cambiar ocupa el turno.
6. También se puede pasar.
7. Después de jugar se sacan de la bolsa tantas fichas como se pusieron, mientras queden.

## P5. El diccionario

1. La app mira cada palabra. Si alguna no está en el diccionario, la jugada vuelve al atril y el turno sigue: no se pierde nada por probar.
2. No valen los nombres propios, las siglas ni las abreviaturas.
3. En español valen los plurales, los femeninos y las conjugaciones, también con voseo (_jugás_, _tenés_). Los verbos con un pronombre pegado (_comerlo_) no valen, salvo los que el diccionario trae como palabra propia (_dale_).
4. Los acentos no cuentan: _CANCION_ es «canción». La Ñ sí es una letra distinta de la N.
5. El inglés es el de Norteamérica (_COLOR_), y acepta también la mayoría de las formas británicas.

## P6. Los puntos

1. Una palabra vale la suma de sus letras. El comodín vale 0.
2. Las casillas que multiplican cuentan una sola vez: para la jugada que les pone una ficha encima. Primero se multiplican las letras y después la palabra. Si una palabra ocupa dos rombos, se multiplica por los dos.
3. Se suman todas las palabras que la jugada forma o alarga. Una letra que queda en dos palabras cuenta en las dos.
4. Poner las siete fichas en una jugada suma 40 puntos más.

## P7. El final

1. La partida termina cuando la bolsa está vacía y alguien se queda sin fichas.
2. También termina si pasan dos vueltas seguidas sin que nadie ponga una palabra, entre pases y cambios.
3. Al terminar, cada uno resta el valor de las fichas que le quedaron. Si alguien se quedó sin fichas, suma lo que restan los demás.
4. Gana quien tiene más puntos. Con un empate, ganan todos los que empatan.
