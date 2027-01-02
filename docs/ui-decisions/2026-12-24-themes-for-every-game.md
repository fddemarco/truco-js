# Four themes that dress every game, each only a set of values

Besides classic, a player can pick Tavern (a checked tablecloth), Pitch (a football pitch), Chalkboard (a school blackboard) or Neon (dark violet with lit lines), in Settings > Estilo or at any table. A theme reaches every page of every game: homes, setup, rooms, lessons, rules and tables. The hub and the settings keep their own look.

In the picker each one is its picture and its name, with nothing to read: the picture is a small table drawn with the look's own variables. Arcade isn't offered at the table of a game without cards, where it does nothing.

The walnut, felt and brass were written by hand in each game's table, so a new look meant overriding every game one by one, as arcade does for the card games. Now they are variables with one classic value each (`frontend/src/lib/look/table.css`), and a theme is only another value for each (`themes.css`): no rule of its own, no game named, and a test that keeps it so. A new theme is a block of values and a name, and a new game has all of them by using the shared classes. Classic looks as it did.

What a game is played with (cards, tiles, dice, boards, racks) is the same in every theme, because it has to be recognised at a glance, and so are the 3D scenes, which are lit and painted in another way; their panels and buttons do follow the theme. The accent is always a yellow or a gold, because it is also truco's colour in the action panel: a blue or a violet one would read as envido or quiero.

Arcade stays as it is, for the card games only: its paint, letter and moving cards are more than values. Where it doesn't reach, a game stays classic.
