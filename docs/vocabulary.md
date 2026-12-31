# The words we use

For whoever writes in this repository: one word for each thing, and what it means.
Use these words in the UI, the code, the docs and the notes, and when two words are possible, the one here.
The Spanish terms of a game are never translated (CLAUDE.md, rule 3).

A game's own words are defined by its reglamento, and truco's are in [chapter 2](reglamento-truco.md).
This page only points at them: what it adds is the words that no rule defines, and the ones we have mixed up.
To add a word, put it in its section, in alphabetical order. A word that means one thing in a single file belongs in that file's header.

## The game

- **buenas, malas:** the two halves of a partido (1.4). A team is *en malas* up to 15 points and *en buenas* from 16.
- **canto:** anything sung: envido, truco and their raises. In English a canto is *sung*, never "called" or "bet".
- **falta:** short for falta envido (11.9). *Out of nothing* when it opens the envido, and *a raise* when it answers one: they are measured apart.
- **farol:** a canto made with weak cards. Lying about the tanto, or with a seña, is *mentir* (14.2).
- **format:** how many play and how: `redonda`, `parejas`, `pica_pica`... Not to be confused with the *mode* or the *version*.
- **irse al mazo:** to leave the mano (8.3). In English, *go to the mazo*; "fold" is only for not wanting a canto.
- **mano:** what is played with one deal, up to three rondas. **El mano** is a player: the one who opens. In English, never "hand", which is the cards someone holds.
- **mode:** strict or interactive, *estricto* and *interactivo* in the UI.
- **partido:** the whole game, to 30 or to what the table says. In English, *partido* too: a "game" is truco, escoba or chinchón.
- **pica-pica:** a mano played in duelos of one against one (15). **Duelo:** each one of them.
- **redonda:** a mano that everyone plays together. It is also the name of the format of three against three with no pica-pica: say "a mano redonda" or "the redonda format" where it could be either.
- **ronda:** one card from each player. A mano is won with two. Never "baza", nor "round" in English.
- **seña:** a sign to a partner (14.4). Whoever sees one *reads* it.
- **tanto:** a player's envido number, 0 to 33 (11.1). **Punto:** what the score is made of. A tanto is never "points".
- **tell:** a seña that a rival of the story lets slip when nervous, true or not ([story-mode.md](story-mode.md#the-tells)). In Spanish, *una seña que se le escapa*.
- **version:** a named set of variants, such as Cordobés ([truco-variants.md](truco-variants.md)). **Variant:** each rule that changes.

## The table and the app

- **bot:** who plays by program, in any game. Never "la máquina", "IA" or "CPU".
- **compañero, rival:** who plays with you, and who plays against you. In English, *partner* and *rival*.
- **fósforos:** what is won in truco and spent in the shop. Never "monedas", nor "matches" in the code, where a match is something else.
- **modificador:** each twist of Modo Fiesta ([party-mode.md](party-mode.md)).
- **personaje:** the face a player chooses, *character* in English. It says nothing about how a bot plays.
- **place, seat:** a place is where someone sits, *lugar* in the UI. In the code it is a seat, numbered from 0.
- **playing for the whole team:** one person with every hand of their side, *jugar por todo el equipo*.
- **sala, partida local:** a table online that others join, and one on this device. A sala is a *room* in English.
- **table:** the screen where a game is played, and the group that plays it. *Mesa* in Spanish.

## The bots a player meets

- **atento, confiado, compañero, mentiroso, callado, solitario:** what a way of making señas adds to a style's name, as in *Sheriff mentiroso* (`teamBotName`). In the code they are the layers `live`, `lean`, `socio`, `liar`, `mute` and `alone`.
- **Campeón:** a level of the strongest bot, always with its title: *Campeón barrial*. With no title the word says nothing.
- **Campeón mundial:** the strongest bot at its whole strength. It has a group of its own, *Leyenda*, and is the only one in it.
- **Comparte cartas, Usa señas:** the two kinds of champion with partners. The first sees its whole team's cards, and the second only its own. They are words for us: a bot's card doesn't show them.
- **Elo:** a bot's strength, with the random bot at 1000. What players see is rounded.
- **former champion:** a net that had the title and is still on offer, under a name of how it plays: *Faltero*, *Clásico*, *Peleador*. Its name never says "ex campeón".
- **group:** *Leyenda*, *Maestros*, *Avanzados* and *Principiantes*, by Elo except the first. In the code, a *tier*.
- **level:** a weaker version of a bot, which forgets and misjudges and never moves at random. Not a *title*, which is the level's name.
- **style:** how a rule bot plays its cards: *Sheriff*, *Prolijo*. In the code, a *core*.

## The bot lab

- **bar:** the chance of winning from which a bot wants a falta.
- **champion:** the bot the lab measures against. Promoting one is what changes who the *Campeón* is.
- **held out:** rivals or deals that a bot never met in training. The only results worth quoting are against them.
- **net:** a trained bot. **Rule bot:** one whose decisions are written by hand.
- **pool:** the rivals a net trains against.
- **reader:** a rule bot that answers a falta by its chance of winning (`reads-falta/...`).
- **search bot:** the one that plays each decision out on many possible deals before choosing (`planner` in the code). Too slow to be on offer.
- **teacher:** a bot whose choices a net learns to copy.
- **verdict:** what an experiment's note ends with: keep, drop or iterate.
