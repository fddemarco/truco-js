# The words we use

For whoever writes in this repository: one word for each thing, and what it means.
Use these words in the UI, the code, the docs and the notes, and when two words are possible, the one here.

**English is the language of everything that has a single version:** code, ids, file names, routes, docs and the `/dev` page.
What a player reads is written in both, Spanish and English, and each one is whole in its language.
Only these words stay in Spanish everywhere (CLAUDE.md, rule 3):

- **The calls:** truco, retruco, vale cuatro, envido, real envido, falta envido, flor, contraflor, al resto, quiero, no quiero, son buenas.
- **A format and a card:** pica-pica, ancho.
- **Games:** escoba, chinchón, conga, burako, generala.

A game's own words are defined by its rulebook, and truco's are in [chapter 2](rulebook-truco.md).
This page only points at them: what it adds is the words that no rule defines, and the ones we have mixed up.
Where the Spanish UI has a word of its own, it is given in italics.
To add a word, put it in its section, in alphabetical order. A word that means one thing in a single file belongs in that file's header.

## The game

- **bluff** (*farol*): a call made with weak cards. Lying about the tally, or with a signal, is a *lie* (14.2).
- **call** (*canto*): anything sung: envido, truco and their raises. A call is *sung* or *called*, never "bet".
- **classic, quick** (*clásica, rápida*): in the story, a match to 30 and one to 15. A **friendly** (*amistosa*) is one that counts for nothing. The characters never say "a treinta" or "a quince", and the setup pages keep the numbers.
- **cover** (*tapar*): to turn one's cards face down and leave the hand, with the cards still on the table (8.1).
- **falta:** short for falta envido (11.9). *Out of nothing* when it opens the envido, and *a raise* when it answers one: they are measured apart.
- **fold** (*irse al mazo*): to leave the hand (8.3). Not wanting a call is a *no quiero*, never a fold.
- **format:** how many play and how: `full_table`, `pairs`, `pica_pica`... Not to be confused with the *mode* or the *version*.
- **full table** (*redonda*): a hand that everyone plays together. It is also the name of the format of three against three with no pica-pica: say "a full-table hand" or "the full-table format" where it could be either.
- **hand** (*mano*): what is played with one deal, up to three rounds, and also the cards someone holds. The player whom Spanish calls *mano* is the **opener**.
- **last** (*pie*): the last to play in a round (2).
- **match** (*partido*): the whole game, to 30 or to what the table says. A "game" is truco, escoba or chinchón.
- **mode:** strict or interactive.
- **opener** (*mano*): the player who opens the hand and wins the ties (2). Never "hand", which is what is played.
- **pica-pica:** a hand played in duels of one against one (15). **Duel:** each one of them.
- **round** (*ronda*): one card from each player. A hand is won with two. Never "trick".
- **signal** (*seña*): a sign to a partner (14.4). Whoever sees one *reads* it.
- **tally** (*tanto*): a player's envido number, 0 to 33 (11.1). **Point:** what the score is made of. A tally is never "points".
- **tell** (*una seña que se le escapa*): a signal that a rival of the story lets slip when nervous, true or not ([story-mode.md](story-mode.md#the-tells)).
- **tie** (*parda*): a round drawn between rivals.
- **upper half, lower half** (*buenas, malas*): the two halves of a match (1.4). A team is in the lower half up to 15 points and in the upper half from 16.
- **version:** a named set of variants, such as Cordobés ([truco-variants.md](truco-variants.md)). **Variant:** each rule that changes.

## The table and the app

- **bot:** who plays by program, in any game. Never "the machine", "AI" or "CPU", nor their Spanish.
- **character** (*personaje*): the face a player chooses. It says nothing about how a bot plays.
- **matchsticks** (*fósforos*): what is won in truco and spent in the shop. Never "coins", nor "matches", where a match is something else.
- **partner, rival** (*compañero, rival*): who plays with you, and who plays against you.
- **place, seat** (*lugar*): a place is where someone sits. In the code it is a seat, numbered from 0.
- **playing for the whole team** (*jugar por todo el equipo*): one person with every hand of their side.
- **room, local match** (*sala, partido local*): a table online that others join, and one on this device.
- **table** (*mesa*): the screen where a game is played, and the group that plays it.

## The bots a player meets

- **attentive, trusting, partner, bluffer, quiet, lone:** what a way of making signals adds to a style's name, as in *Sheriff bluffer* (`teamBotName`). In the code they are the layers `live`, `lean`, `partner`, `liar`, `mute` and `alone`.
- **Champion:** a level of the strongest bot, always with its title, as in *Local champion*. With no title the word says nothing.
- **Elo:** a bot's strength, with the random bot at 1000. What players see is rounded.
- **former champion:** a net that had the title and is still on offer, under a name of how it plays: *Falta lover*, *Classic*, *Brawler*. Its name never says "former champion".
- **group:** *Legend*, *Masters*, *Advanced* and *Beginners*, by Elo except the first. In the code, a *tier*.
- **level:** a weaker version of a bot, which forgets and misjudges and never moves at random. Not a *title*, which is the level's name.
- **shares cards, uses signals:** the two kinds of champion with partners. The first sees its whole team's cards, and the second only its own. They are words for us: a bot's card doesn't show them.
- **style:** how a rule bot plays its cards: *Sheriff*, *Tidy*. In the code, a *core*.
- **World champion:** the strongest bot at its whole strength. It has a group of its own, *Legend*, and is the only one in it.

## The bot lab

- **bar:** the chance of winning from which a bot wants a falta.
- **champion:** the bot the lab measures against. Promoting one is what changes who the *Champion* is.
- **held out:** rivals or deals that a bot never met in training. The only results worth quoting are against them.
- **net:** a trained bot. **Rule bot:** one whose decisions are written by hand.
- **pool:** the rivals a net trains against.
- **reader:** a rule bot that answers a falta by its chance of winning (`reads-falta/...`).
- **search bot:** the one that plays each decision out on many possible deals before choosing (`planner` in the code). Too slow to be on offer.
- **teacher:** a bot whose choices a net learns to copy.
- **verdict:** what an experiment's note ends with: keep, drop or iterate.
