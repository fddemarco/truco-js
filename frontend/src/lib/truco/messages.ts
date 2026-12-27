/** The texts that are only this game's ($lib/messages/game). Game terms stay in Spanish. */
import { gameMessages, type Keys } from "$lib/messages/game";

const messages = gameMessages({
  es: {
    "hub.truco": "Con un cuatro en la mano y cara de tener el ancho.",
    "truco.comic.title": "Historieta",
    "truco.comic.skip": "Saltar",
    "truco.comic.next": "Seguir",
    "truco.comic.back": "Atrás",
    "truco.comic.end": "A jugar",
    "truco.comic.again": "Ver la historieta",
    "truco.comic.opening.arrives": "Recién llegás al barrio.",
    "truco.comic.opening.light": "Una sola luz en toda la cuadra.",
    "truco.comic.opening.warned": "Con él nadie juega.",
    "truco.comic.opening.accepts": "¡QUIERO!",
    "truco.comic.opening.loses": "22 a 0",
    "truco.comic.opening.loses_more": "29 a 0",
    "truco.comic.opening.always": "Como todos.",
    "truco.comic.opening.truco": "¡TRUCO!",
    "truco.comic.opening.no": "No quiero.",
    "truco.comic.opening.laughs": "¡Ja, ja, ja!",
    "truco.comic.opening.again": "Otra. Ahora te miro.",
    "truco.comic.opening.points": "Quiero. Te mordés el labio.",
    "truco.comic.opening.umbrella": "¿Y a mí no me enseña?",
    "truco.comic.opening.arrives.alt":
      "De noche y con lluvia, un colectivo te deja en una esquina con una valija y una caja.",
    "truco.comic.opening.bus.alt":
      "El colectivo se va. Mirás un edificio viejo, con una llave en la mano.",
    "truco.comic.opening.room.alt": "Abrís la puerta de una pieza a oscuras.",
    "truco.comic.opening.shuffles.alt":
      "Sentado en la valija, bajo una lamparita, mezclás un mazo en el aire.",
    "truco.comic.opening.light.alt":
      "Desde la ventana, la única luz de la calle es la del club. Corrés hacia ella.",
    "truco.comic.opening.entrance.alt":
      "La puerta verde del club. Detrás del vidrio empañado, sombras que juegan a las cartas.",
    "truco.comic.opening.window.alt": "Pegás la cara al vidrio y sonreís.",
    "truco.comic.opening.club.alt":
      "El club está lleno. Al fondo, Roca, solo, con su mate y una silla vacía.",
    "truco.comic.opening.warned.alt": "Vas para esa mesa. Una chica te tira de la manga.",
    "truco.comic.opening.deals.alt": "Roca reparte mientras se ceba un mate, sin mirarte.",
    "truco.comic.opening.accepts.alt":
      "Aceptás todo, encantado. Roca ya tiene 11 tantos en fósforos.",
    "truco.comic.opening.loses.alt":
      "Dos manos más. Los fósforos de Roca llenan la mesa y vos no tenés ninguno.",
    "truco.comic.opening.sighs.alt": "Roca tira un doce sin mirarlo y empieza a levantarse.",
    "truco.comic.opening.cards.alt":
      "Tus cartas: el cinco de oros, el cuatro de espadas y el cuatro de copas.",
    "truco.comic.opening.lip.alt": "Te mordés el labio.",
    "truco.comic.opening.truco.alt":
      "De pie, golpeás la mesa. Todo el club se da vuelta y un mate vuela por el aire.",
    "truco.comic.opening.folds.alt": "Roca deja sus cartas boca abajo y te pasa un fósforo.",
    "truco.comic.opening.four.alt": "Das vuelta tu carta: el cuatro de copas.",
    "truco.comic.opening.trembles.alt": "A Roca le tiembla el bigote.",
    "truco.comic.opening.laughs.alt":
      "Roca se ríe a carcajadas y el club lo mira con la boca abierta.",
    "truco.comic.opening.ring.alt":
      "Todos traen sus sillas y hacen una ronda alrededor de la mesa.",
    "truco.comic.opening.again.alt": "Roca reparte otra vez, y ahora te mira a los ojos.",
    "truco.comic.opening.bluff.alt": "Te mordés el labio otra vez.",
    "truco.comic.opening.points.alt":
      "El ancho de espadas está en la mesa. Roca te señala la boca.",
    "truco.comic.opening.hours.alt":
      "Pasan las horas. El club se vacía, las lámparas se apagan y ustedes dos siguen jugando.",
    "truco.comic.opening.coat.alt":
      "Sillas sobre las mesas. Roca busca su saco al lado de una foto vieja con un reflejo en la cara. Abajo dice 29-3.",
    "truco.comic.opening.photo.alt":
      "Mirás la foto de cerca. Detrás, la chica se guarda tu cuatro de copas.",
    "truco.comic.opening.leaves.alt": "Roca sostiene la puerta. Tres siluetas contra la lluvia.",
    "truco.comic.opening.umbrella.alt":
      "Te vas con Roca bajo un paraguas. La chica corre detrás, mojándose.",
    "truco.comic.opening.street.alt":
      "La esquina desde arriba. El paraguas se aleja y ella lo sigue.",
    "truco.story.title": "Historia",
    "truco.story.hint": "De la liga del barrio al Mundial, con Roca de maestro.",
    "truco.story.goOn": "Seguir la historia",
    "truco.story.final": "El último partido",
    "truco.story.final.roca":
      "La final del mundo la iba ganando yo, 29 a 3, y me fui porque me aburría. Con vos no me aburro. Sentate.",
    "truco.story.finalWon": "Le ganaste al verdadero campeón.",
    "truco.story.start.title": "¿Quién sos?",
    "truco.story.start.roca":
      "Soy Roca. Hace años que enseño truco en este club, y te vi jugar: tenés algo. Si querés llegar al Mundial, empezamos hoy por la liga del barrio.",
    "truco.story.start.name": "Tu nombre",
    "truco.story.start.go": "Empezar",
    "truco.story.barrial": "Liga barrial",
    "truco.story.provincial": "Liga provincial",
    "truco.story.nacional": "Liga nacional",
    "truco.story.mundial": "Mundial",
    "truco.story.format": "{rivals} rivales, a {target}",
    "truco.story.formatBest": "{rivals} rivales, al mejor de {best} a {target}",
    "truco.story.locked": "Se abre al ganar: {league}",
    "truco.story.barrial.roca":
      "Cuatro ligas, y en todas solo el primero pasa a la siguiente. Jugás una vez contra cada uno, con el campeón al final. Un partido perdido no se vuelve a jugar; la liga sí, las veces que quieras. Si hay empate pasa el de mejor diferencia de tantos, así que peleá hasta los partidos perdidos.",
    "truco.story.provincial.roca":
      "Ahora es a 30, con malas y buenas: da tiempo para remontar un partido, y también para perderlo.",
    "truco.story.nacional.roca":
      "En cada provincia se juega distinto, y contra cada rival se juega como en la suya. Es al mejor de tres: el primero puede ser para aprender.",
    "truco.story.mundial.roca":
      "Ocho partidos a 30 contra los mejores que hay. Ninguno te va a regalar nada, y al final está Tiburón.",
    "truco.story.leagues": "Las ligas",
    "truco.story.barrial.area": "Barrio",
    "truco.story.provincial.area": "Provincia",
    "truco.story.nacional.area": "País",
    "truco.story.mundial.area": "Mundo",
    "truco.story.map": "Mapa: {league}",
    "truco.story.map.won": "le ganaste",
    "truco.story.map.lost": "te ganó",
    "truco.story.travelling": "En viaje a {place}. Llegás en",
    "truco.story.resting": "La liga empieza en",
    "truco.story.arrive": "Llegar ya",
    "truco.story.startNow": "Empezar ya",
    "truco.story.purse": "Tenés",
    "truco.story.purseShort": "No te alcanza. Tenés",
    "truco.story.begin": "Empezar la liga",
    "truco.story.next": "Fecha {n} de {total}",
    "truco.story.playoff": "Desempate por el primer puesto",
    "truco.story.playoffText":
      "Terminaron con las mismas victorias y la misma diferencia de tantos. Un partido más, y el que gana pasa.",
    "truco.story.to": "A {target}",
    "truco.story.best": "Al mejor de {best}, a {target}",
    "truco.story.score": "{name} {mine}, {rival} {theirs}",
    "truco.story.version": "Truco {version}",
    "truco.story.play": "Jugar",
    "truco.story.resume": "Seguir el partido",
    "truco.story.others": "Se juegan los otros partidos…",
    "truco.story.elsewhere":
      "Tenés un partido empezado en: {league}. Terminalo antes de jugar otro.",
    "truco.story.goneTitle": "Ese partido se dio por perdido",
    "truco.story.gone": "Quedó sin terminar tanto tiempo que ya no está.",
    "truco.story.out": "Ya no podés terminar primero. Podés jugar lo que falta o empezar de nuevo.",
    "truco.story.lostTitle": "Terminaste en el puesto {place} de {teams}",
    "truco.story.lost": "Solo pasa el primero. La próxima ya sabés cómo juega cada uno.",
    "truco.story.wonTitle": "¡Saliste primero!",
    "truco.story.wonNext": "Se abrió: {league}.",
    "truco.story.wonAll": "Ganaste el Mundial.",
    "truco.story.prizes": "Ganaste estos avatares. Tocá uno para usarlo en todos los juegos.",
    "truco.story.goNext": "Ir a: {league}",
    "truco.story.again": "Empezar la liga de nuevo",
    "truco.story.againText":
      "Se borran los resultados de esta liga. Lo que ya ganaste no se pierde.",
    "truco.story.againYes": "Empezar de nuevo",
    "truco.story.cancel": "Cancelar",
    "truco.story.table": "Tabla de posiciones",
    "truco.story.team": "Jugador",
    "truco.story.played": "Jugados",
    "truco.story.playedShort": "J",
    "truco.story.won": "Ganados",
    "truco.story.wonShort": "G",
    "truco.story.lostColumn": "Perdidos",
    "truco.story.lostShort": "P",
    "truco.story.difference": "Diferencia de tantos",
    "truco.story.differenceShort": "Dif",
    "truco.story.champion": "Campeón de la liga",
    "truco.story.you": "Vos",
    "truco.story.series": "Serie contra {name}",
    "truco.story.seriesText":
      "Ganaste la liga: ahora {name} quiere una serie. Al mejor de {best}, a {target}: gana el primero que llega a {need}.",
    "truco.story.seriesWon": "Le ganaste la serie a {name}, {mine} a {theirs}.",
    "truco.story.seriesLost": "{name} ganó la serie {theirs} a {mine}. Podés pedirle otra.",
    "truco.story.seriesAgain": "Jugar otra serie",
  },
  en: {
    "hub.truco": "Holding a four and looking like it's the ace of swords.",
    "truco.comic.title": "Comic",
    "truco.comic.skip": "Skip",
    "truco.comic.next": "Next",
    "truco.comic.back": "Back",
    "truco.comic.end": "Let's play",
    "truco.comic.again": "See the comic",
    "truco.comic.opening.arrives": "New in the neighbourhood.",
    "truco.comic.opening.light": "One light in the whole street.",
    "truco.comic.opening.warned": "Nobody plays with him.",
    "truco.comic.opening.accepts": "¡QUIERO!",
    "truco.comic.opening.loses": "22 to 0",
    "truco.comic.opening.loses_more": "29 to 0",
    "truco.comic.opening.always": "Like everyone.",
    "truco.comic.opening.truco": "¡TRUCO!",
    "truco.comic.opening.no": "No quiero.",
    "truco.comic.opening.laughs": "Ha, ha, ha!",
    "truco.comic.opening.again": "Again. I'm watching.",
    "truco.comic.opening.points": "Quiero. You bite your lip.",
    "truco.comic.opening.umbrella": "What about me?",
    "truco.comic.opening.arrives.alt":
      "A rainy night. A bus leaves you on a corner with a suitcase and a box.",
    "truco.comic.opening.bus.alt":
      "The bus drives away. You look up at an old building, with a key in your hand.",
    "truco.comic.opening.room.alt": "You open the door of a dark room.",
    "truco.comic.opening.shuffles.alt":
      "Sitting on the suitcase under a bare bulb, you shuffle a deck in the air.",
    "truco.comic.opening.light.alt":
      "From the window, the club is the only light in the street. You run towards it.",
    "truco.comic.opening.entrance.alt":
      "The club's green door. Behind the misted glass, shadows play cards.",
    "truco.comic.opening.window.alt": "You press your face to the glass and smile.",
    "truco.comic.opening.club.alt":
      "The club is full. At the back Roca sits alone, with his mate and an empty chair.",
    "truco.comic.opening.warned.alt": "You head for that table. A girl pulls your sleeve.",
    "truco.comic.opening.deals.alt": "Roca deals while he fills his mate, without looking at you.",
    "truco.comic.opening.accepts.alt":
      "You accept everything, delighted. Roca already has 11 points in matches.",
    "truco.comic.opening.loses.alt":
      "Two more manos. Roca's matches fill the table and you have none.",
    "truco.comic.opening.sighs.alt":
      "Roca throws a twelve without looking at it and starts to get up.",
    "truco.comic.opening.cards.alt":
      "Your cards: the five of oros, the four of espadas and the four of copas.",
    "truco.comic.opening.lip.alt": "You bite your lip.",
    "truco.comic.opening.truco.alt":
      "On your feet, you slam the table. The whole club turns round and a mate flies through the air.",
    "truco.comic.opening.folds.alt":
      "Roca leaves his cards face down and slides a match over to you.",
    "truco.comic.opening.four.alt": "You turn your card over: the four of copas.",
    "truco.comic.opening.trembles.alt": "Roca's moustache trembles.",
    "truco.comic.opening.laughs.alt":
      "Roca roars with laughter, and the club stares at him open-mouthed.",
    "truco.comic.opening.ring.alt": "Everyone brings a chair and makes a ring around the table.",
    "truco.comic.opening.again.alt": "Roca deals again, and this time he looks you in the eye.",
    "truco.comic.opening.bluff.alt": "You bite your lip again.",
    "truco.comic.opening.points.alt":
      "The ancho de espadas is on the table. Roca points at your mouth.",
    "truco.comic.opening.hours.alt":
      "Hours go by. The club empties, the lamps go out, and you two are still playing.",
    "truco.comic.opening.coat.alt":
      "Chairs on the tables. Roca gets his coat beside an old photo with a glare over its face. Under it, 29-3.",
    "truco.comic.opening.photo.alt":
      "You look closely at the photo. Behind you, the girl keeps your four of copas.",
    "truco.comic.opening.leaves.alt": "Roca holds the door. Three shapes against the rain.",
    "truco.comic.opening.umbrella.alt":
      "You leave with Roca under one umbrella. The girl runs behind, getting wet.",
    "truco.comic.opening.street.alt":
      "The corner from above. The umbrella goes away, and she follows it.",
    "truco.story.title": "Story",
    "truco.story.hint":
      "From the neighbourhood league to the World Cup, with Roca as your teacher.",
    "truco.story.goOn": "Go on with the story",
    "truco.story.final": "The last partido",
    "truco.story.final.roca":
      "I was winning the world final 29 to 3, and I left because I was bored. With you I'm not. Sit down.",
    "truco.story.finalWon": "You beat the true champion.",
    "truco.story.start.title": "Who are you?",
    "truco.story.start.roca":
      "I'm Roca. I've taught truco at this club for years, and I saw you play: you have something. If you want to reach the World Cup, we start today with the neighbourhood league.",
    "truco.story.start.name": "Your name",
    "truco.story.start.go": "Start",
    "truco.story.barrial": "Neighbourhood league",
    "truco.story.provincial": "Provincial league",
    "truco.story.nacional": "National league",
    "truco.story.mundial": "World Cup",
    "truco.story.format": "{rivals} rivals, to {target}",
    "truco.story.formatBest": "{rivals} rivals, best of {best} to {target}",
    "truco.story.locked": "Opens when you win: {league}",
    "truco.story.barrial.roca":
      "Four leagues, and in all of them only the first goes up. You play each rival once, with the champion last. A lost partido can't be played again; the league can, as many times as you want. A tie goes to the best difference of points, so fight even for the partidos you're losing.",
    "truco.story.provincial.roca":
      "Now it's to 30, with malas and buenas: there's time to turn a partido around, and to lose it too.",
    "truco.story.nacional.roca":
      "Each province plays its own way, and against each rival you play as they do in theirs. It's best of three: the first one can be for learning.",
    "truco.story.mundial.roca":
      "Eight partidos to 30 against the best there are. None of them will give you anything, and at the end there's Tiburón.",
    "truco.story.leagues": "The leagues",
    "truco.story.barrial.area": "Barrio",
    "truco.story.provincial.area": "Province",
    "truco.story.nacional.area": "Country",
    "truco.story.mundial.area": "World",
    "truco.story.map": "Map: {league}",
    "truco.story.map.won": "you won",
    "truco.story.map.lost": "you lost",
    "truco.story.travelling": "On the way to {place}. You arrive in",
    "truco.story.resting": "The league starts in",
    "truco.story.arrive": "Arrive now",
    "truco.story.startNow": "Start now",
    "truco.story.purse": "You have",
    "truco.story.purseShort": "Not enough. You have",
    "truco.story.begin": "Start the league",
    "truco.story.next": "Round {n} of {total}",
    "truco.story.playoff": "Tie-break for first place",
    "truco.story.playoffText":
      "You ended with as many wins and the same difference of points. One more partido, and whoever wins goes up.",
    "truco.story.to": "To {target}",
    "truco.story.best": "Best of {best}, to {target}",
    "truco.story.score": "{name} {mine}, {rival} {theirs}",
    "truco.story.version": "Truco {version}",
    "truco.story.play": "Play",
    "truco.story.resume": "Go on with the partido",
    "truco.story.others": "The other partidos are being played…",
    "truco.story.elsewhere":
      "You have a partido going in: {league}. Finish it before playing another.",
    "truco.story.goneTitle": "That partido counts as lost",
    "truco.story.gone": "It was left unfinished for so long that it is no longer there.",
    "truco.story.out": "You can't finish first any more. Play what is left, or start again.",
    "truco.story.lostTitle": "You finished {place} of {teams}",
    "truco.story.lost": "Only the first goes up. Next time you'll know how each of them plays.",
    "truco.story.wonTitle": "You finished first!",
    "truco.story.wonNext": "Now open: {league}.",
    "truco.story.wonAll": "You won the World Cup.",
    "truco.story.prizes": "You won these avatars. Tap one to use it in every game.",
    "truco.story.goNext": "Go to: {league}",
    "truco.story.again": "Start the league again",
    "truco.story.againText": "This league's results are erased. What you have already won stays.",
    "truco.story.againYes": "Start again",
    "truco.story.cancel": "Cancel",
    "truco.story.table": "League table",
    "truco.story.team": "Player",
    "truco.story.played": "Played",
    "truco.story.playedShort": "P",
    "truco.story.won": "Won",
    "truco.story.wonShort": "W",
    "truco.story.lostColumn": "Lost",
    "truco.story.lostShort": "L",
    "truco.story.difference": "Difference of points",
    "truco.story.differenceShort": "Diff",
    "truco.story.champion": "The league's champion",
    "truco.story.you": "You",
    "truco.story.series": "Series against {name}",
    "truco.story.seriesText":
      "You won the league: now {name} wants a series. Best of {best}, to {target}: the first to win {need} takes it.",
    "truco.story.seriesWon": "You won the series against {name}, {mine} to {theirs}.",
    "truco.story.seriesLost": "{name} won the series {theirs} to {mine}. You can ask for another.",
    "truco.story.seriesAgain": "Play another series",
  },
});
export default messages;

declare global {
  interface GameMessages extends Keys<typeof messages> {}
}
