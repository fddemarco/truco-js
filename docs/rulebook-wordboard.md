# Wordboard: rules of the game

The rules the app plays by in its game of crossing words, numbered so that the engine (`backend/app/wordboard/`) and its tests can cite them as `(P4.2)`. Putting crossing words on a board with letters that are worth points is an old idea and everyone's; the board, the number of tiles, their values, the prize for using all seven and the name are this app's own, and not those of any commercial game. Where the dictionaries come from is in `docs/adr/0015-word-lists-with-free-licences.md`.

## P1. The tiles

1. The bag has 84 tiles: 82 with a letter and its value, and 2 blanks (jokers). Each language has its own set, and you choose the match's language before it starts.
2. Letters and values in English:

   | Value | Letters                                               |
   | ----- | ----------------------------------------------------- |
   | 1     | E ×10, A ×8, I ×6, O ×5, N ×5, R ×5, S ×5, T ×5, L ×4 |
   | 2     | D ×4, U ×3, C ×3, G ×2                                |
   | 3     | H ×2, M ×2, P ×2, Y ×2                                |
   | 4     | B ×1, F ×1, W ×1                                      |
   | 5     | K ×1, V ×1                                            |
   | 7     | X ×1                                                  |
   | 8     | J ×1                                                  |
   | 9     | Q ×1, Z ×1                                            |

3. And in Spanish:

   | Value | Letters                                                     |
   | ----- | ----------------------------------------------------------- |
   | 1     | A ×10, E ×9, O ×8, S ×6, R ×6, I ×5, N ×5, L ×4, U ×4, T ×4 |
   | 2     | D ×3, C ×3, M ×2, P ×2                                      |
   | 3     | B ×1, G ×1                                                  |
   | 4     | F ×1, H ×1, V ×1, Y ×1                                      |
   | 5     | Z ×1                                                        |
   | 6     | J ×1                                                        |
   | 7     | Q ×1                                                        |
   | 8     | Ñ ×1, X ×1                                                  |

4. In Spanish there are no tiles for K or W: a joker stands for them. CH, LL and RR take two tiles.
5. A joker is whatever letter its player says. It is worth 0 points and stays that letter for the rest of the match.

## P2. The deal

1. 2 to 4 players, each for themselves. Who starts is drawn.
2. Each player gets seven tiles, which the others don't see. The rest stay in the bag.

## P3. The board

1. The board has 13 by 13 squares. Some multiply: the round ones, the value of the letter put on them (×2 or ×3); the diamonds, the whole word's (×2 or ×3).
2. The square in the centre is the sun. The first word has to cross it, and is worth double.

## P4. A turn

1. On their turn, a player puts down one or more tiles in a single line, left to right or top to bottom, with no gaps: tiles already on the board can sit between the new ones.
2. The first word has two letters or more and crosses the sun (P3.2).
3. Every later play has to touch a tile on the board along one side.
4. Every word of two letters or more that is made has to be in the dictionary, the crossing ones too.
5. Instead of playing you can change tiles: choose the ones you don't want, draw as many from the bag, and put the chosen ones back. You can't change more tiles than there are left in the bag. Changing takes your turn.
6. You can also pass.
7. After playing you draw as many tiles as you put down, while there are any.

## P5. The dictionary

1. The app looks every word up. If one isn't in the dictionary the play comes back to your rack and it is still your turn: trying costs nothing.
2. Names, acronyms and abbreviations don't count.
3. In Spanish, plurals, feminines and verb forms count, voseo included (_jugás_, _tenés_). Verbs with a pronoun attached (_comerlo_) don't, except those the dictionary lists as words of their own (_dale_).
4. Accents don't matter: _CANCION_ is "canción". Ñ is a letter of its own, not an N.
5. English is North American (_COLOR_), and most British forms are accepted too.

## P6. Points

1. A word is worth the sum of its letters. A joker is worth 0.
2. Multiplying squares count once: for the play that puts a tile on them. Letters are multiplied first, then the word. A word on two diamonds is multiplied by both.
3. Every word the play makes or extends is added up. A letter in two words counts in both.
4. Putting down all seven tiles in one play adds 40 points.

## P7. The end

1. The match ends when the bag is empty and someone runs out of tiles.
2. It also ends after two rounds in a row without anyone putting down a word, whether they passed or changed tiles.
3. At the end, everyone loses the value of the tiles they are left with. If someone ran out, they gain what the others lose.
4. The most points win. On a tie, everyone tied wins.
