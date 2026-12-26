# The versions of truco

The app plays the [Se Pica TSA reglamento](reglamento-truco-sepica.md) unless the table says otherwise.
People play truco in other ways too, so a one-off game can turn on the usual variants, one by one or as a named version, in **Personalizar**.
Tournaments always use the reglamento.
This page is the spec of those variants: `backend/app/truco/scoring.py` and `flor.py` implement it, in both rule modes and every format.

## Versions

| Version | What it changes |
|---|---|
| Reglamento | nothing |
| Cordobés | flor, and the falta envido is always what the leader lacks |
| Tucumano | the cantos of the envido don't add up, and the falta envido is always what the leader lacks |
| Bonaerense | to 40, flor, and 2 points when the rival goes to the mazo without playing or singing |
| Mendocino | the falta envido decides the partido |

Bonaerense and Mendocino are named after where their rules come from.
Cordobés and Tucumano are only names, chosen to go with them: no source says those rules belong to those provinces.
Only Bonaerense sets the partido's length.
The versions are sets of the variants below and live in the frontend only (`frontend/src/lib/setup/variants.ts`): the API gets the variants.

## Variants

### Flor (`flor`)

- Three cards of one suit are a flor, worth 20 plus their envido values (20 to 38).
- It is compulsory. It is sung before its player does anything else: on their first turn, or sooner if anyone sings an envido or a truco.
- It voids the envido of the mano, even one already sung.
- With no flor among the rivals, it pays 3 points per flor of the team.
- A rival with a flor answers it:

| Answer | Points |
|---|---|
| No quiero | 4 for the other team |
| Contraflor, querida | 6 for the best flor |
| Contraflor, refused | 4 |
| Contraflor al resto, querida | what a falta envido is worth at this table, plus 3 per flor in the mano |
| Contraflor al resto, refused | 4, or 6 when it raised a contraflor |

- A tie goes to whoever is closer to the mano, as in the envido (11.6).

The table knows the cards, so nobody can hide a flor or make one up, in the interactive mode either.

### Falta envido (`falta`)

| Value | A falta envido querido is worth |
|---|---|
| `reglamento` | the partido while both teams are in malas, then what the leader lacks (11.3) |
| `puntero` | always what the leader lacks: the target minus the leader's points |
| `partido` | always what its winner lacks, so it decides the partido |

In a duelo inside a pica-pica mano it is always 6 (15.8).

### Envido that doesn't add up

The highest canto is what the envido is worth: envido 2, real envido 3, envido envido 4.
So envido and real envido is 3 instead of 5, and envido, envido and real envido is 4 instead of 7.
It is not a field of its own: it is the points of those two chains (`chains`).

### Going to the mazo early (`early_mazo`)

A team that goes to the mazo before playing a card or singing, with nothing sung in the mano, gives 2 points instead of 1.

### Pica-pica by difference (`pica_pica`)

| Value | A pica-pica mano gives |
|---|---|
| `suma` | every point of its duelos, to whoever won them (the reglamento) |
| `diferencia` | only the difference: each team's duelos are added up, and the team with more scores what it has over the other |

- It is counted over the whole mano, not duelo by duelo: duelos of 4 to 0, 0 to 2 and 1 to 0 are 5 to 2, so 3 points.
- A tie scores nothing.
- The mano is scored when its last duelo ends, so every duelo is played: nobody wins the partido halfway through, because a later duelo can take the points back.
- The manos redondas don't change, and the formats without pica-pica manos ignore it: one against one, each mano is a single duelo.

## Where they come from

- Flor, its points, the partido to 40 and the early mazo: the [Torneos Bonaerenses' reglamento](https://juegos.gba.gob.ar/wp-content/uploads/2026/reglamentos/especificos/deportes_adultos_mayores/truco.pdf) (6.1, 6.13 to 6.16).
- The falta envido as what the leader lacks, and the contraflor al resto as that plus 3 per flor: [Pagat, Argentinean truco](https://pagat.com/put/truco_ar.html).
- The falta envido "a lo grande" of Mendoza: [Sitio Andino](https://www.sitioandino.com.ar/lifestyle/guia-definitiva-del-truco-argentino-reglamento-senas-universales-y-las-particularidades-mendoza-n5724727).
- The envido that doesn't add up: asked for by the project's owner. No written reglamento was found for it; reading a chain as its highest canto is ours.
- The pica-pica by difference: asked for by the project's owner too, with no written reglamento found for it. Playing every duelo before scoring is ours.

In the Torneos Bonaerenses, the contraflor al resto wins the chico. Here it is worth the same formula at every table.

## Left out

- The Uruguayan truco with muestra, and the Brazilian ones: other decks, ranks or cantos, so another game.
- Gallo (three players), pedir flor, and three figures worth 30: rare, or only for one place.
