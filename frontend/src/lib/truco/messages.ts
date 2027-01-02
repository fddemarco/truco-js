/** The texts that are only this game's ($lib/messages/game). Game terms stay in Spanish. */
import { gameMessages, type Keys } from "$lib/messages/game";

const messages = gameMessages({
  es: {
    "hub.truco": "Con un cuatro en la mano y cara de tener el ancho.",
    "truco.comic.title": "Historieta",
    "truco.comic.skip": "Saltar",
    "truco.comic.next": "Seguir",
    "truco.comic.back": "Atrás",
    "truco.comic.mute": "Sin sonido",
    "truco.comic.end": "A jugar",
    "truco.comic.theEnd": "Fin",
    "truco.comic.toMap": "Volver al mapa",
    "truco.comic.chapter": "Capítulo {n}",
    "truco.comic.chapter.1": "Un cuatro",
    "truco.comic.chapter.2": "Rumbo al Provincial",
    "truco.comic.chapter.3": "Rumbo al Nacional",
    "truco.comic.chapter.4": "Rumbo al Mundial",
    "truco.comic.chapter.5": "29 a 3",
    "truco.comic.chapter.6": "Otro cuatro",
    "truco.comic.chapterEnd": "Fin del capítulo {n}",
    "truco.comic.opening.accepts": "¡QUIERO!",
    "truco.comic.opening.loses": "22 a 0",
    "truco.comic.opening.loses_more": "29 a 0",
    "truco.comic.opening.truco": "¡TRUCO!",
    "truco.comic.teacher.truco": "¡TRUCO!",
    "truco.comic.opening.laughs": "¡Ja, ja, ja!",
    "truco.comic.equals.truco": "¡TRUCO!",
    "truco.comic.equals.laughs": "¡Ja, ja, ja!",
    "truco.comic.opening.arrives.0":
      "Recién llegás al barrio. Es de noche, llueve y no conocés a nadie.",
    "truco.comic.opening.arrives.1": "En tu pueblo ya no quedaba quien te ganara al truco.",
    "truco.comic.opening.bus.0":
      "Una valija, una caja y la llave de una pieza alquilada. Eso es todo.",
    "truco.comic.opening.room.0": "No es gran cosa. Pero es tuya.",
    "truco.comic.opening.shuffles.0": "Lo primero que sacás de la caja es el mazo.",
    "truco.comic.opening.shuffles.1": "Las manos te piden una partida, y acá no hay con quién.",
    "truco.comic.opening.light.0": "Una sola luz en toda la cuadra.",
    "truco.comic.opening.light.1":
      "Antes de pensarlo dos veces, ya estás corriendo bajo la lluvia.",
    "truco.comic.opening.entrance.0":
      "Un club de barrio. Adentro hay voces, risas y cartas que golpean la mesa.",
    "truco.comic.opening.window.0": "Truco. Justo lo que andabas buscando.",
    "truco.comic.opening.club.0": "Todas las mesas están llenas.",
    "truco.comic.opening.club.1": "Todas menos la del fondo.",
    "truco.comic.opening.warned.0": "¡Pará! ¿Vas a esa mesa?",
    "truco.comic.opening.warned.1": "Ese es Roca. Con él nadie juega.",
    "truco.comic.opening.alone.0": "Un mate, un mazo y una silla que nadie usa.",
    "truco.comic.opening.alone.1": "Hace años que Roca juega solo.",
    "truco.comic.opening.deals.0": "Te sentás igual. Él ceba un mate y reparte, sin mirarte.",
    "truco.comic.opening.deals.1": "A treinta.",
    "truco.comic.opening.accepts.0": "Primera mano. Te canta de todo, y a todo le decís que sí.",
    "truco.comic.opening.accepts.1": "Gana el envido y el vale cuatro. Once tantos de un saque.",
    "truco.comic.opening.loses.0": "Dos manos más, y la mesa se llena de fósforos. Todos de él.",
    "truco.comic.opening.loses.1": "A Roca le falta un tanto. A vos, treinta.",
    "truco.comic.opening.sighs.0": "Como todos.",
    "truco.comic.opening.sighs.1": "Tira su carta sin mirarla. Ya se está yendo.",
    "truco.comic.opening.cards.0": "Mirás tus cartas: un cinco y dos cuatros.",
    "truco.comic.opening.cards.1": "Con esto no se le gana a nadie.",
    "truco.comic.opening.lip.0": "Te mordés el labio.",
    "truco.comic.opening.lip.1": "Pero él no sabe lo que tenés.",
    "truco.comic.opening.truco.0": "Se callan todos. Hasta la radio, parece.",
    "truco.comic.opening.folds.0": "Roca vuelve a sentarse. Por primera vez en la noche, te mira.",
    "truco.comic.opening.folds.1": "No quiero.",
    "truco.comic.opening.folds.2": "Deja sus cartas y te pasa un fósforo: 29 a 1.",
    "truco.comic.opening.four.0": "No hace falta mostrar nada. Igual das vuelta tu carta.",
    "truco.comic.opening.four.1": "Un cuatro.",
    "truco.comic.opening.laughs.0": "Hacía años que nadie lo oía reírse.",
    "truco.comic.opening.ring.0":
      "Los demás dejan sus cartas y acercan las sillas. Esto no se lo pierde nadie.",
    "truco.comic.opening.again.0": "Otra.",
    "truco.comic.opening.again.1": "Pero ahora te miro.",
    "truco.comic.teacher.bluff.0": "La misma jugada. Y el mismo labio.",
    "truco.comic.teacher.points.0": "Quiero.",
    "truco.comic.teacher.points.1": "El ancho de espadas. Partido para Roca.",
    "truco.comic.teacher.points.2": "Cuando mentís, te mordés el labio.",
    "truco.comic.teacher.hours.0": "Jugás otra. Y otra. Y otra más.",
    "truco.comic.teacher.hours.1": "El club se vacía, y ustedes dos siguen en la mesa.",
    "truco.comic.teacher.coat.0": "Es tarde. Roca busca su saco, al lado de una foto vieja.",
    "truco.comic.teacher.coat.1": "Un reflejo tapa la cara. Abajo dice 29-3.",
    "truco.comic.teacher.photo.0": "¿Un partido que terminó 29 a 3? Nadie gana con 29.",
    "truco.comic.teacher.photo.1": "A tu espalda, alguien se guarda tu cuatro de copas.",
    "truco.comic.teacher.leaves.0": "Mañana, a la misma hora. Y cuidá ese labio.",
    "truco.comic.teacher.umbrella.0": "¡Esperen!",
    "truco.comic.teacher.umbrella.1": "¿Y a mí no me enseña?",
    "truco.comic.teacher.street.0": "Saliste a buscar una partida.",
    "truco.comic.teacher.street.1": "Y encontraste un maestro.",
    "truco.comic.road.quiero": "¡QUIERO!",
    "truco.comic.road.station.0": "Ganaste la liga del barrio. La próxima se juega lejos.",
    "truco.comic.road.station.1": "¡Traigan algo rico!",
    "truco.comic.road.station.alt":
      "Amanece en la terminal. Subís al micro con Roca, y una chica los saluda.",
    "truco.comic.road.leaves.0": "Atrás quedan las últimas casas. Adelante, puro campo.",
    "truco.comic.road.leaves.alt": "Un micro chiquito en una ruta recta, entre campos y vacas.",
    "truco.comic.road.suitcase.0": "Horas de viaje, una valija de mesa y un mazo.",
    "truco.comic.road.suitcase.1": "Los tantos van en el vidrio empañado. Todos de Roca.",
    "truco.comic.road.suitcase.2":
      "Al lado, una funda larga viaja con asiento propio. De eso no habla.",
    "truco.comic.road.suitcase.alt":
      "En el micro, vos y Roca juegan sobre una valija. En otro asiento, una funda larga con el cinturón puesto.",
    "truco.comic.road.reflection.0": "Practicás en el reflejo: cara seria y labio quieto.",
    "truco.comic.road.reflection.1": "Con un dedo se puede. Sin el dedo, todavía no.",
    "truco.comic.road.reflection.alt": "Tu reflejo en la ventanilla, con un dedo sobre el labio.",
    "truco.comic.road.crossing.0": "Es acá.",
    "truco.comic.road.crossing.1": "Acá no hay nada.",
    "truco.comic.road.crossing.alt":
      "El micro se va y los deja en un cruce de caminos de tierra, al atardecer.",
    "truco.comic.road.walk.0": "Donde hay humo, hay asado. Y donde hay asado, hay truco.",
    "truco.comic.road.walk.alt": "Caminan hacia un ombú enorme, con humo y luces abajo.",
    "truco.comic.road.ombu.0": "Una mesa larga, un ombú y fósforos para los tantos.",
    "truco.comic.road.ombu.1": "Nadie pregunta quiénes son. Preguntan si tienen hambre.",
    "truco.comic.road.ombu.alt":
      "De noche, los vecinos comen en una mesa larga bajo el ombú, al lado de un asado.",
    "truco.comic.road.bench.0": "Siéntense, que ya reparto.",
    "truco.comic.road.bench.1": "Yo miro.",
    "truco.comic.road.bench.alt": "Te hacen lugar en el banco. Payador reparte, y Roca toma mate.",
    "truco.comic.road.hesitates.0": "Payador te canta truco. Pero la mano se le queda en el aire.",
    "truco.comic.road.hesitates.1": "Dudó.",
    "truco.comic.road.hesitates.alt":
      "Payador duda con una carta en la mano. Roca te habla al oído.",
    "truco.comic.road.caught.0": "Vos también lo viste.",
    "truco.comic.road.caught.1": "Tenía un cinco. Y vos cerrás un cuadrado.",
    "truco.comic.road.caught.alt":
      "Payador muestra un cinco de copas, y vos ponés el fósforo que cierra un cuadrado.",
    "truco.comic.road.scratches.0": "Ahora canta Baqueano, y se rasca la barba.",
    "truco.comic.road.scratches.1": "Otro que duda. Ya aprendiste. Querés.",
    "truco.comic.road.scratches.alt": "Baqueano se rasca la barba, y vos sonreís.",
    "truco.comic.road.ancho.0": "El ancho de bastos.",
    "truco.comic.road.ancho.1": "Vuelan los fósforos, y tu sonrisa también.",
    "truco.comic.road.ancho.alt":
      "Baqueano golpea la mesa con el ancho de bastos, y los fósforos saltan.",
    "truco.comic.road.itches.0": "Me pica.",
    "truco.comic.road.itches.1": "A veces, una picazón es una picazón.",
    "truco.comic.road.itches.alt": "Baqueano se encoge de hombros, y vos te quedás de piedra.",
    "truco.comic.road.cardigan.0": "De la mesa quedan las brasas. Te dormís sin darte cuenta.",
    "truco.comic.road.cardigan.1":
      "A la mañana, el saco de Roca te tapa. Él dice que no sabe nada.",
    "truco.comic.road.cardigan.alt":
      "Dormís en el banco, sobre la valija, y Roca te tapa con su saco.",
    "truco.comic.road.town.0": "El pueblo entero está en la calle, y todos hablan de lo mismo.",
    "truco.comic.road.town.alt":
      "La calle de un pueblo con banderines, de mañana. Al fondo, la municipalidad, blanca y alta.",
    "truco.comic.road.queue.0": "La inscripción del Provincial. Hay cola desde temprano.",
    "truco.comic.road.queue.alt": "Vos y Roca hacen la cola frente a un edificio que dice Ignitro.",
    "truco.comic.road.stamp.0": "El que sigue.",
    "truco.comic.road.stamp.1": "Mira hacia la puerta, y el sello se le queda quieto.",
    "truco.comic.road.stamp.2": "No te mira a vos.",
    "truco.comic.road.stamp.alt":
      "Escribana, en su escritorio, mira hacia la puerta con sorpresa. A su lado, Promesera se pone triste.",
    "truco.comic.road.beret.0": "Roca se toca la boina. Ellas no se acercan.",
    "truco.comic.road.beret.1": "Dejalo. Si quiere hablar, sabe dónde estamos.",
    "truco.comic.road.beret.alt":
      "Roca saluda desde la puerta. Promesera sostiene a Escribana del brazo.",
    "truco.comic.road.grill.0": "Vamos, que se enfría.",
    "truco.comic.road.grill.1": "En todo el viaje no caminó tan rápido.",
    "truco.comic.road.grill.alt": "Roca va apurado hacia la parrilla, y vos mirás para atrás.",
    "truco.comic.road.choripan.0": "Lo conocen. Y él las conoce.",
    "truco.comic.road.choripan.1": "Está bueno el chori.",
    "truco.comic.road.choripan.alt": "Roca come un choripán, y vos lo mirás de reojo.",
    "truco.comic.road.bell.0": "La campana. Las preguntas quedan para después.",
    "truco.comic.road.bell.alt": "Una mano toca una campana, y todos se levantan de la mesa.",
    "truco.comic.road.rivals.0": "Payador, Baqueano, Escribana y Promesera.",
    "truco.comic.road.rivals.1": "Ahora, a treinta.",
    "truco.comic.road.rivals.alt": "Los cuatro rivales, detrás de una mesa con paño verde.",
    "truco.comic.ushuaia.canto": "¡TRUCO!",
    "truco.comic.tucuman.whisper": "truco",
    "truco.comic.ushuaia.accepts": "Quiero.",
    "truco.comic.country.platform.0": "El primer tren sale esa misma noche, y no espera.",
    "truco.comic.country.platform.1": "¡Cuidado con la funda!",
    "truco.comic.country.platform.alt":
      "De noche, desde un tren que ya sale, ayudás a Roca a subir. Él abraza una funda larga.",
    "truco.comic.country.train.0": "Cinco lugares, y en cada uno te espera una Flor.",
    "truco.comic.country.train.alt":
      "Un tren con las ventanas encendidas cruza la llanura, al pie de montañas nevadas.",
    "truco.comic.country.map.0": "Montaña, azúcar, sierras, mar y nieve.",
    "truco.comic.country.map.1":
      "En cada lugar, primero aprendés cómo se juega. Después jugás vos. Yo miro.",
    "truco.comic.country.map.alt":
      "Un mapa con dibujos, unidos por una fila de fósforos. La mano de Roca pone el último.",
    "truco.comic.mendoza.dawn.0": "Cuando te despertás, afuera ya es Mendoza.",
    "truco.comic.mendoza.dawn.alt":
      "Por la ventanilla del tren amanece sobre los viñedos y los picos nevados.",
    "truco.comic.mendoza.mendoza.0": "Mendoza. Una mesa de cajones, en plena cosecha.",
    "truco.comic.mendoza.mendoza.1": "Antes de cada carta, lo mirás a Roca.",
    "truco.comic.mendoza.mendoza.2": "Están ricas, las uvas.",
    "truco.comic.mendoza.mendoza.alt":
      "En un viñedo jugás con unos cosechadores, y buscás a Roca con la mirada. Él come uvas.",
    "truco.comic.mendoza.chispa.0": "Ya sabés cómo se juega acá. Ahora, la del escenario.",
    "truco.comic.mendoza.chispa.1": "Chispa, la Jarilla de Mendoza.",
    "truco.comic.mendoza.chispa.alt":
      "Entre las viñas, con las manos en la cintura, Chispa te espera junto a una jarilla en flor.",
    "truco.comic.tucuman.truck.0": "Atrás quedan las viñas. De a poco, todo es caña de azúcar.",
    "truco.comic.tucuman.truck.alt":
      "Vos y Roca viajan en la caja de un camión, entre cajones de uvas.",
    "truco.comic.tucuman.tucuman.0": "Tucumán. Es la hora de la siesta, así que se canta bajito.",
    "truco.comic.tucuman.tucuman.1": "Espiás a Roca. Duerme con un solo ojo.",
    "truco.comic.tucuman.tucuman.alt":
      "En un patio todos duermen la siesta. Cantás truco en voz baja y mirás a Roca de reojo.",
    "truco.comic.tucuman.penumbra.0": "En el patio queda una sola mesa despierta.",
    "truco.comic.tucuman.penumbra.1": "Es la de Penumbra, el Lapacho de Tucumán.",
    "truco.comic.tucuman.penumbra.alt":
      "En el patio, bajo unas flores rosadas, Penumbra te espera detrás de un mazo de cartas.",
    "truco.comic.cordoba.tiptoe.0": "De Tucumán hay que irse sin despertar a nadie.",
    "truco.comic.cordoba.tiptoe.alt":
      "Te vas en puntas de pie, con las zapatillas en la mano. Roca te abre el portón.",
    "truco.comic.cordoba.cordoba.0": "Córdoba. Te cuentan chistes para que no pienses.",
    "truco.comic.cordoba.cordoba.1": "Pero hay uno que no se ríe. Ese tiene cartas.",
    "truco.comic.cordoba.cordoba.2": "Esta vez no lo mirás a Roca.",
    "truco.comic.cordoba.cordoba.alt":
      "En una mesa en la vereda todos se ríen a carcajadas. Vos mirás al único que está serio.",
    "truco.comic.cordoba.timbera.0":
      "Los chistes eran para entrar en calor. Falta la que mejor los cuenta.",
    "truco.comic.cordoba.timbera.1": "Timbera, la Peperina de Córdoba.",
    "truco.comic.cordoba.timbera.alt":
      "Timbera se ríe y mezcla sin mirar, en una mesa con una maceta de peperina.",
    "truco.comic.mardel.sea.0":
      "Las sierras se van achicando, hasta que no queda ninguna. Queda el mar.",
    "truco.comic.mardel.sea.alt":
      "En el micro mirás el mar con la nariz contra el vidrio. Roca duerme al lado.",
    "truco.comic.mardel.wind.0": "Mar del Plata. Con este viento, cada carta lleva su piedra.",
    "truco.comic.mardel.wind.1": "Traje churros. ¿Empezamos?",
    "truco.comic.mardel.wind.2": "Ya ganaste.",
    "truco.comic.mardel.wind.alt":
      "En la rambla festejás con los brazos en alto. Roca llega con una bolsa de churros, sorprendido.",
    "truco.comic.mardel.cometa.0": "Un avión pasa bajito sobre la rambla, y aterriza.",
    "truco.comic.mardel.cometa.1": "Cometa, la Margarita de las Dunas.",
    "truco.comic.mardel.cometa.alt":
      "En la playa, delante de su avioneta, Cometa se levanta las antiparras y sonríe.",
    "truco.comic.ushuaia.south.0": "Y después, el sur.",
    "truco.comic.ushuaia.south.alt":
      "Un micro va por la ruta en tres paisajes: la playa, la estepa y la nieve.",
    "truco.comic.ushuaia.snow.0":
      "La última parada antes de Ushuaia. No hay otra luz en kilómetros.",
    "truco.comic.ushuaia.snow.alt":
      "De noche, en la nieve, vos y Roca llegan a una casita roja con un farol encendido.",
    "truco.comic.ushuaia.window.alt":
      "Por una ventana con escarcha se ve un bar vacío, con una estufa y un televisor prendido.",
    "truco.comic.ushuaia.bar.0": "Una noche larga, un mazo y nieve. Esta vez jugás contra él.",
    "truco.comic.ushuaia.bar.1": "En la tele, un hombre levanta una copa. No sonríe.",
    "truco.comic.ushuaia.bar.2": "«Quince años campeón», dice el del bar. «Ese sí que sabe.»",
    "truco.comic.ushuaia.bar.alt":
      "Vos y Roca juegan a las cartas en un bar. En el televisor, Tiburón sostiene una copa.",
    "truco.comic.ushuaia.still.0": "La mano de Roca se queda en el aire.",
    "truco.comic.ushuaia.still.alt":
      "Roca mira para arriba, hacia el televisor, con una mano quieta sobre la mesa.",
    "truco.comic.ushuaia.truco.0": "Dudó. Lo ves sin que nadie te lo diga al oído.",
    "truco.comic.ushuaia.truco.alt":
      "Te levantás de la silla y le gritás truco a Roca, con tus cartas en la mano.",
    "truco.comic.ushuaia.answer.0": "Roca abre la boca para contestarte.",
    "truco.comic.ushuaia.answer.1": "No le sale nada.",
    "truco.comic.ushuaia.answer.alt":
      "La cara de Roca, muy triste, mitad roja por la estufa y mitad azul por el televisor.",
    "truco.comic.ushuaia.facedown.0": "Deja las tres cartas boca abajo, al lado del mate.",
    "truco.comic.ushuaia.facedown.1": "Me voy a dormir.",
    "truco.comic.ushuaia.facedown.alt":
      "Desde arriba, la mano de Roca deja tres cartas boca abajo en la mesa.",
    "truco.comic.ushuaia.walks.0": "Nunca lo viste dejar una mano por la mitad.",
    "truco.comic.ushuaia.walks.alt":
      "Roca se va entre las mesas vacías. Frente a vos quedan sus cartas y su mate.",
    "truco.comic.ushuaia.doorway.0": "En la puerta, se detiene. Parece que va a decir algo.",
    "truco.comic.ushuaia.doorway.1": "No lo dice.",
    "truco.comic.ushuaia.doorway.alt":
      "La silueta de Roca, de espaldas, en una puerta muy iluminada.",
    "truco.comic.ushuaia.cup.0": "El del bar se durmió. Sus cartas están ahí, y nadie te ve.",
    "truco.comic.ushuaia.cup.1": "Les ponés una taza encima.",
    "truco.comic.ushuaia.cup.alt": "Ponés una taza dada vuelta sobre las tres cartas de Roca.",
    "truco.comic.ushuaia.lamp.alt":
      "Por la ventana, de noche: una sola lámpara prendida, y vos con la cabeza sobre la mesa.",
    "truco.comic.ushuaia.morning.0": "A la mañana, la taza sigue en su lugar.",
    "truco.comic.ushuaia.morning.alt":
      "Dormís sobre la mesa. Delante de vos, la taza sigue tapando las cartas.",
    "truco.comic.ushuaia.coffee.0": "Roca vuelve con dos cafés. El primero es para vos.",
    "truco.comic.ushuaia.coffee.alt":
      "De mañana, Roca te sirve un café. En la mesa, la taza sigue sobre las cartas.",
    "truco.comic.ushuaia.asks.0": "¿No las miraste?",
    "truco.comic.ushuaia.asks.1": "Le decís que no con la cabeza.",
    "truco.comic.ushuaia.asks.alt": "Roca te mira, sorprendido, y vos le sonreís.",
    "truco.comic.ushuaia.quiero.0": "Roca levanta sus cartas. Anoche le quedó algo sin contestar.",
    "truco.comic.ushuaia.quiero.alt": "Vos y Roca, con las cartas en la mano, se miran y se ríen.",
    "truco.comic.ushuaia.footprints.0": "Nadie pregunta quién ganó.",
    "truco.comic.ushuaia.footprints.1": "Abrigate.",
    "truco.comic.ushuaia.footprints.alt":
      "Vos y Roca se alejan por la nieve, y sus huellas van una al lado de la otra.",
    "truco.comic.ushuaia.barracuda.0": "Ushuaia. Se termina el mapa, y queda la última Flor.",
    "truco.comic.ushuaia.barracuda.1": "Barracuda, el Notro de Tierra del Fuego.",
    "truco.comic.ushuaia.barracuda.alt":
      "En el puerto, de brazos cruzados, Barracuda te mira desde arriba. Al lado florece un notro.",
    "truco.comic.country.theatre.0": "La inscripción del Nacional. Llegó gente de todas partes.",
    "truco.comic.country.theatre.1": "Son cinco regiones, y cada una tiene su campeonato.",
    "truco.comic.country.theatre.alt":
      "De noche, una multitud sube las escaleras de un gran teatro.",
    "truco.comic.country.desk.0": "«¿En cuál te anoto?», pregunta el empleado.",
    "truco.comic.country.desk.1": "Le señalás la primera planilla. Después, las otras cuatro.",
    "truco.comic.country.desk.2": "Se le cae la lapicera. «¿En las cinco?»",
    "truco.comic.country.desk.alt":
      "Señalás cinco pilas de planillas. Al empleado se le cae la lapicera, y Roca mira para otro lado.",
    "truco.comic.country.rivals.0": "En el escenario presentan a las Cinco Flores del truco.",
    "truco.comic.country.rivals.1": "Chispa, Penumbra, Timbera, Cometa y Barracuda.",
    "truco.comic.country.rivals.2": "A cada una la llaman como a una flor de su tierra.",
    "truco.comic.country.rivals.alt":
      "Las Cinco Flores en el escenario de un teatro, bajo un cartel que dice Ignitro.",
    "truco.comic.country.dare.0":
      "«Ningún retador se anotó nunca contra las cinco a la vez», dice el empleado.",
    "truco.comic.country.dare.1": "Y te sella las cinco planillas.",
    "truco.comic.country.dare.2": "Cada lugar, su truco. Vamos a aprenderlos.",
    "truco.comic.country.dare.alt": "Las Cinco Flores, de cerca, miran desde el escenario.",
    "truco.comic.world.packing.0": "La pieza ya no está vacía: cada viaje dejó algo.",
    "truco.comic.world.packing.1": "Cerrás la valija. Esta vez vas más lejos que nunca.",
    "truco.comic.world.packing.alt":
      "Cerrás la valija sobre la cama, en una pieza llena de recuerdos.",
    "truco.comic.world.taxi.0": "Abajo te espera un taxi. Y no es lo único que te espera.",
    "truco.comic.world.taxi.alt":
      "Desde tu ventana, de día: un taxi con el baúl abierto y los vecinos en la puerta del club.",
    "truco.comic.world.goodbye.0": "El club entero salió a despedirte.",
    "truco.comic.world.goodbye.1": "Tomá. Para la suerte.",
    "truco.comic.world.goodbye.2": "Es el cuatro de la primera noche. Lo guardó todo este tiempo.",
    "truco.comic.world.goodbye.alt":
      "Novata te da un cuatro de copas con una punta doblada. Detrás, el club entero saluda.",
    "truco.comic.world.wave.0": "El barrio se hace chiquito. El cuatro viaja en tu mano.",
    "truco.comic.world.wave.alt":
      "Por la ventana de atrás del taxi, con el cuatro en la mano, ves alejarse a todos.",
    "truco.comic.world.airport.0": "Tu valija se va sola por la cinta.",
    "truco.comic.world.airport.1": "La funda viaja conmigo.",
    "truco.comic.world.airport.alt":
      "En el aeropuerto, tu valija se va por la cinta y Roca abraza la funda de su traje.",
    "truco.comic.world.plane.0": "Rumbo al Mundial. Todo el avión duerme.",
    "truco.comic.world.plane.1": "Roca, no. Tiene la mano en el cierre de la funda.",
    "truco.comic.world.plane.alt":
      "De noche, en el avión, Roca tiene la mano en la funda del traje, y vos lo espiás.",
    "truco.comic.world.pretend.0": "Se da cuenta de que lo mirás. Los dos se hacen los dormidos.",
    "truco.comic.world.pretend.1": "Si no dormís, contestá.",
    "truco.comic.world.pretend.alt": "Vos y Roca cierran los ojos y se hacen los dormidos.",
    "truco.comic.world.landing.0": "Amanece. Allá abajo hay una ciudad que no termina nunca.",
    "truco.comic.world.landing.alt":
      "Dormís contra la ventana del avión. Afuera amanece sobre una ciudad enorme.",
    "truco.comic.world.palace.0": "El Mundial. Vinieron de todas partes, y nadie se saluda.",
    "truco.comic.world.palace.1": "Muchos escalones para jugar al truco.",
    "truco.comic.world.palace.alt":
      "Vos y Roca, muy chiquitos, frente a un palacio con banderas de muchos países. Arriba dice IGNITRO.",
    "truco.comic.world.corridor.0": "Cuanto más cerca está la puerta, más despacio camina Roca.",
    "truco.comic.world.corridor.alt":
      "Caminan por un pasillo larguísimo, hacia una puerta llena de luz.",
    "truco.comic.world.hall.0": "Cuarenta mesas y un solo reloj.",
    "truco.comic.world.hall.1": "Ni un mate, ni una risa. Nadie habla.",
    "truco.comic.world.hall.alt":
      "Un salón inmenso, con filas de mesas y un solo reloj. Los jugadores están quietos.",
    "truco.comic.world.doorman.0": "El portero ve a Roca y levanta la soga. No le pide el pase.",
    "truco.comic.world.doorman.alt": "Un portero muy viejo le abre la soga a Roca y se inclina.",
    "truco.comic.world.rope.0": "Vos ya cruzaste. Roca, no.",
    "truco.comic.world.rope.1": "Yo espero acá.",
    "truco.comic.world.rope.alt":
      "Vos, del lado del salón, le tirás de la manga a Roca. Él se queda detrás de la soga.",
    "truco.comic.world.hood.0": "Le tirás de la manga. Él te acomoda la capucha.",
    "truco.comic.world.hood.1": "Ya sabés.",
    "truco.comic.world.hood.alt": "Roca te acomoda la capucha con las dos manos.",
    "truco.comic.world.bench.0": "Se sienta en un banco, con la funda sobre las rodillas.",
    "truco.comic.world.bench.alt":
      "Desde el salón oscuro ves a Roca en su banco, con la funda sobre las rodillas.",
    "truco.comic.world.alone.0": "De este lado de la soga, nadie te habla al oído.",
    "truco.comic.world.alone.1": "Al fondo, algo brilla.",
    "truco.comic.world.alone.alt": "Caminás entre las mesas hacia una copa que brilla al fondo.",
    "truco.comic.world.cup.0": "La copa del mundo. En la chapa hay un resultado: 29-3.",
    "truco.comic.world.cup.alt": "Mirás la copa a través del vidrio. En su chapa dice 29-3.",
    "truco.comic.world.memory.0": "Ya viste esos números, en el club, debajo de una foto vieja.",
    "truco.comic.world.memory.1": "Un reflejo tapaba la cara.",
    "truco.comic.world.memory.alt":
      "La foto vieja del club, con un reflejo en la cara. Abajo dice 29-3.",
    "truco.comic.world.shark.0": "¿Te gusta?",
    "truco.comic.world.shark.1": "Es Tiburón, quince años campeón. Nadie le pudo ganar.",
    "truco.comic.world.shark.2": "El mismo mechón, la misma copa. El de la foto del club es él.",
    "truco.comic.world.shark.alt": "En el vidrio, detrás de tu reflejo, aparece Tiburón.",
    "truco.comic.world.loveless.0": "A mí tampoco.",
    "truco.comic.world.loveless.1": "Mira la copa como se mira una deuda.",
    "truco.comic.world.loveless.alt": "Tiburón mira la copa sin sonreír.",
    "truco.comic.world.clock.0":
      "El reloj da la hora. Tiburón se va, y todos se sientan a practicar.",
    "truco.comic.world.clock.alt":
      "Bajo el reloj, Tiburón se aleja entre las mesas, y los demás levantan sus cartas.",
    "truco.comic.world.nose.0": "Fanfarrón se rasca la nariz para hacerte reír.",
    "truco.comic.world.nose.1": "No te reís. Y no te mordés el labio.",
    "truco.comic.world.nose.alt":
      "Fanfarrón se toca la nariz con una sonrisa enorme. Vos no movés ni una ceja.",
    "truco.comic.world.glasses.0": "En los anteojos de Calculadora se reflejan sus cartas.",
    "truco.comic.world.glasses.1": "Mirás para otro lado.",
    "truco.comic.world.glasses.alt":
      "Las cartas de Calculadora se ven en sus anteojos. Vos te tapás los ojos.",
    "truco.comic.world.lamps.0": "Las luces se apagan, fila por fila. Queda una sola mesa.",
    "truco.comic.world.lamps.alt": "A oscuras, una sola mesa queda bajo la luz. Todos la miran.",
    "truco.comic.world.four.0": "Fanfarrón, Maníaca, Cazadora y Cabulera.",
    "truco.comic.world.four.alt":
      "Fanfarrón, Maníaca, Cazadora y Cabulera, de brazos cruzados bajo la luz.",
    "truco.comic.world.champion.0": "Sombra, Calculadora y Voltio. Y el último, Tiburón.",
    "truco.comic.world.champion.1": "Cada uno te espera en su ciudad. Y Roca, en la puerta.",
    "truco.comic.world.champion.alt":
      "Sombra, Calculadora, Voltio y Tiburón, de brazos cruzados bajo la luz.",
    "truco.comic.truth.stands.0": "La última mano del Mundial. Nadie respira.",
    "truco.comic.truth.stands.alt":
      "Desde la última grada, una sala llena mira una sola mesa bajo la luz.",
    "truco.comic.truth.card.0": "Tu última carta pega en la mesa. Sos campeón del mundo.",
    "truco.comic.truth.card.alt": "Tu mano golpea la última carta en la mesa, y cae papel picado.",
    "truco.comic.truth.smile.0": "Por fin.",
    "truco.comic.truth.smile.1": "Es la primera vez que lo ves sonreír.",
    "truco.comic.truth.smile.alt": "Tiburón sonríe bajo el papel picado.",
    "truco.comic.truth.emptied.0": "La gente se va. Quedan vos, él y la copa.",
    "truco.comic.truth.emptied.alt": "En la sala vacía quedan los dos, con la copa en la mesa.",
    "truco.comic.truth.plate.0": "¿Ves el resultado?",
    "truco.comic.truth.plate.1": "El tres soy yo.",
    "truco.comic.truth.plate.2": "Y el 29, mi maestro.",
    "truco.comic.truth.plate.alt": "Tiburón gira la copa. En la chapa dice 29-3.",
    "truco.comic.truth.sepia.alt":
      "La chapa de la copa se vuelve un tanteador de fósforos de hace quince años.",
    "truco.comic.truth.board.0": "Quince años atrás. A uno le faltaba un solo tanto.",
    "truco.comic.truth.board.alt":
      "Hace quince años. En el tanteador, 29 a 3. Dos manos sostienen tres cartas.",
    "truco.comic.truth.sweat.0": "Enfrente, un Tiburón muy joven ya no tenía nada que hacer.",
    "truco.comic.truth.sweat.1": "Todo lo que sabía se lo había enseñado el otro.",
    "truco.comic.truth.sweat.alt": "Tiburón, muy joven, transpira con sus cartas en la mano.",
    "truco.comic.truth.leaves.0": "Dejó las cartas sin mostrarlas.",
    "truco.comic.truth.leaves.1": "«Así no tiene gracia», dijo.",
    "truco.comic.truth.leaves.alt": "Las manos dejan tres cartas boca abajo, junto a un fósforo.",
    "truco.comic.truth.walkout.0": "Ella le guardaba la silla. Él pasó de largo.",
    "truco.comic.truth.walkout.alt":
      "Un hombre sale de la sala. Una mujer le tiende la mano y otra mira para otro lado.",
    "truco.comic.truth.judge.0": "«El que se va, pierde», dijo el juez.",
    "truco.comic.truth.judge.1": "Y Tiburón tapó las cartas, para que nadie las diera vuelta.",
    "truco.comic.truth.judge.alt":
      "El juez le levanta el brazo a Tiburón, que tapa las cartas con la otra mano.",
    "truco.comic.truth.years.0": "Desde ese día no las soltó.",
    "truco.comic.truth.years.1": "Quince años campeón. Y a él nunca le pude ganar.",
    "truco.comic.truth.years.alt":
      "La misma mano sobre las mismas cartas, mitad antes y mitad hoy.",
    "truco.comic.truth.string.0": "Le faltaba un tanto.",
    "truco.comic.truth.string.1": "El fósforo de ese tanto nunca llegó a la mesa.",
    "truco.comic.truth.string.alt":
      "Tiburón muestra tres cartas viejas atadas con un piolín, con un fósforo.",
    "truco.comic.truth.given.0": "Nunca las miré.",
    "truco.comic.truth.given.1": "Se las vas a devolver vos.",
    "truco.comic.truth.given.alt": "Tiburón te pone las cartas atadas en la mano.",
    "truco.comic.truth.remember.0": "Una taza sobre tres cartas. Una espalda en una puerta.",
    "truco.comic.truth.remember.1": "El maestro de él es el tuyo.",
    "truco.comic.truth.remember.alt":
      "Un recuerdo: la taza sobre las cartas, y Roca en la puerta del bar.",
    "truco.comic.truth.run.alt": "Corrés por la sala vacía con las cartas en la mano.",
    "truco.comic.truth.beret.0": "Corrés a la puerta. Roca no está, ni la funda.",
    "truco.comic.truth.beret.1": "En el banco queda la boina.",
    "truco.comic.truth.beret.alt": "Llegás al banco del pasillo. Solo queda la boina.",
    "truco.comic.truth.seat.0": "Volvés solo. La boina viaja en su asiento.",
    "truco.comic.truth.seat.alt": "En el avión, mirás la boina en el asiento de al lado.",
    "truco.comic.truth.bus.0": "El mismo colectivo de la primera noche.",
    "truco.comic.truth.bus.alt": "Solo en el colectivo, de noche, con la boina en las rodillas.",
    "truco.comic.truth.home.0": "De vuelta al barrio.",
    "truco.comic.truth.home.alt": "Bajo la lluvia, en la calle del club apagado.",
    "truco.comic.truth.door.0": "El club está a oscuras. La puerta, no del todo cerrada.",
    "truco.comic.truth.door.alt": "Por la puerta del club sale una línea de luz.",
    "truco.comic.truth.glass.alt":
      "Pegás la cara al vidrio: sillas arriba de las mesas y una lámpara prendida.",
    "truco.comic.truth.steps.0": "Alguien entró antes que vos, y venía mojado.",
    "truco.comic.truth.steps.alt": "Empujás la puerta. Hay huellas mojadas en el piso.",
    "truco.comic.truth.bag.0": "La funda está abierta. Y vacía.",
    "truco.comic.truth.bag.alt": "La funda del traje cuelga abierta y chorreando.",
    "truco.comic.truth.wipes.0": "Alguien limpia el vidrio de la foto.",
    "truco.comic.truth.wipes.alt":
      "Dos manos de mangas negras limpian la foto del club con un trapo. El reflejo todavía tapa media cara.",
    "truco.comic.truth.portrait.0": "Sin el reflejo, por fin se le ve la cara.",
    "truco.comic.truth.portrait.1": "Ganó con tres. Y no festeja.",
    "truco.comic.truth.portrait.alt":
      "La foto del club: Tiburón, muy joven, con la copa y cara de cansado. Abajo dice 29-3.",
    "truco.comic.truth.shuffle.0": "En el vidrio, dos manos mezclan un mazo.",
    "truco.comic.truth.shuffle.alt":
      "En el vidrio de la foto ves dos manos que mezclan. Te das vuelta.",
    "truco.comic.truth.sit.0": "Sentate.",
    "truco.comic.truth.sit.alt":
      "Roca, de traje y peinado para atrás, te espera en su mesa. La silla vacía es tuya.",
    "truco.comic.equals.rain.0": "Última mano, decís los dos. Y después otra.",
    "truco.comic.equals.rain.alt":
      "De noche y con lluvia, la ventana del club es la única encendida.",
    "truco.comic.equals.dawn.0": "Deja de llover. Siguen ahí.",
    "truco.comic.equals.dawn.alt": "La misma ventana al amanecer. Adentro siguen las dos sombras.",
    "truco.comic.equals.still.0": "El mate está frío y el mazo, gastado. Ninguno afloja.",
    "truco.comic.equals.still.1": "Al lado de la boina, el cuatro de copas de la primera noche.",
    "truco.comic.equals.still.alt":
      "Vos y Roca, frente a frente en la mesa, con tres cartas cada uno. Está aclarando.",
    "truco.comic.equals.canto.0": "No se te mueve ni una ceja.",
    "truco.comic.equals.canto.alt":
      "Con las cartas contra el pecho y la cara quieta, cantás truco.",
    "truco.comic.equals.studies.0": "Te busca el labio. Nada.",
    "truco.comic.equals.studies.1": "Quiero.",
    "truco.comic.equals.studies.alt": "Roca te estudia la cara por encima de la mesa.",
    "truco.comic.equals.ancho.0": "Lo tenías: el ancho de espadas. Él asiente, apenas.",
    "truco.comic.equals.ancho.alt": "Tu mano deja el ancho de espadas en la mesa. Roca lo mira.",
    "truco.comic.equals.deals.0": "Junta las cartas y reparte otra vez.",
    "truco.comic.equals.deals.alt": "Las manos de Roca deslizan tres cartas hacia vos.",
    "truco.comic.equals.cards.0": "Un cinco y dos cuatros.",
    "truco.comic.equals.cards.1": "Esta mano ya la viviste.",
    "truco.comic.equals.cards.alt":
      "En tus manos, el cinco de copas, el cuatro de espadas y el cuatro de oros.",
    "truco.comic.equals.lip.0": "Los dientes van solos al labio.",
    "truco.comic.equals.lip.alt": "Te mordés el labio.",
    "truco.comic.equals.mirror.0": "Y se frenan.",
    "truco.comic.equals.mirror.1": "Esa cara la conocés bien: es la de él.",
    "truco.comic.equals.mirror.alt":
      "Ponés la cara de Roca: una ceja levantada y los ojos a medio cerrar.",
    "truco.comic.equals.bluff.0": "La misma cara que recién. Exactamente la misma.",
    "truco.comic.equals.bluff.alt":
      "Otra vez con las cartas contra el pecho y la cara quieta, cantás truco.",
    "truco.comic.equals.looks.0": "Te mira el labio. Te mira las manos.",
    "truco.comic.equals.looks.1": "Y se acuerda del ancho.",
    "truco.comic.equals.looks.alt":
      "En tres partes: tu cara quieta, tus manos con las cartas y el ancho de espadas.",
    "truco.comic.equals.hesitates.0": "Dudó.",
    "truco.comic.equals.hesitates.alt": "La mano de Roca se queda en el aire, a mitad de camino.",
    "truco.comic.equals.folds.0": "No quiero.",
    "truco.comic.equals.folds.alt": "Roca deja sus tres cartas boca abajo.",
    "truco.comic.equals.four.0": "No hace falta mostrar nada. Igual das vuelta tu carta.",
    "truco.comic.equals.four.1": "Otro cuatro.",
    "truco.comic.equals.four.alt":
      "Das vuelta el cuatro de oros. Roca lo mira, con las manos quietas.",
    "truco.comic.equals.trembles.alt": "A Roca le tiembla el bigote.",
    "truco.comic.equals.laughs.0": "Esta vez se ríen los dos.",
    "truco.comic.equals.laughs.alt":
      "Vos y Roca se ríen a carcajadas, con el sol entrando por la ventana.",
    "truco.comic.equals.breaks.0": "Algo se rompe atrás del mostrador.",
    "truco.comic.equals.breaks.alt":
      "Desde atrás del mostrador, dos cabezas espían la mesa. Los dos se dan vuelta.",
    "truco.comic.equals.spies.0": "No estaban tan solos como creían.",
    "truco.comic.equals.spies.1": "¿Otra vez con un cuatro?",
    "truco.comic.equals.spies.alt":
      "Cantera, Novata, Escribana y Promesera, descubiertas detrás del mostrador, con una taza rota.",
    "truco.comic.equals.around.0":
      "Se acercan todas. Vos ya no te reís: queda algo en tu bolsillo.",
    "truco.comic.equals.around.alt":
      "Todas rodean la mesa. Mirás a Roca con una mano en el bolsillo.",
    "truco.comic.equals.parcel.0": "Tres cartas viejas y un fósforo, atados con un piolín.",
    "truco.comic.equals.parcel.1": "Tiburón las guardó quince años. Nunca las miró.",
    "truco.comic.equals.parcel.alt": "Dejás el paquetito de cartas frente a las manos de Roca.",
    "truco.comic.equals.turned.0": "Él sí puede darlas vuelta. Son suyas.",
    "truco.comic.equals.turned.1": "Los dos anchos y el siete de espadas. No podía perder.",
    "truco.comic.equals.turned.alt":
      "El ancho de espadas, el ancho de bastos y el siete de espadas, boca arriba. Al lado, el piolín y el fósforo.",
    "truco.comic.equals.missed.0": "Ganaba…",
    "truco.comic.equals.missed.1": "y me lo perdí.",
    "truco.comic.equals.missed.alt":
      "Roca mira sus cartas con los ojos mojados. Detrás, Promesera se tapa la boca.",
    "truco.comic.equals.keeps.0": "Las tres cartas se quedan en la mesa.",
    "truco.comic.equals.keeps.1": "La que se guarda es la tuya.",
    "truco.comic.equals.keeps.alt": "Roca se guarda tu cuatro de oros en el bolsillo del saco.",
    "truco.comic.equals.drop.0": "En el termo queda una sola gota.",
    "truco.comic.equals.drop.1": "Y en la mano, el fósforo de un tanto que nunca se anotó.",
    "truco.comic.equals.drop.alt":
      "Roca da vuelta el termo sobre el mate y mira el fósforo que tiene en la otra mano.",
    "truco.comic.equals.walks.0": "Le abren paso. Nadie dice nada.",
    "truco.comic.equals.walks.alt":
      "De espaldas, con IGNITRO en el saco, Roca va hacia la hornalla con el fósforo en alto.",
    "truco.comic.equals.match.0": "Hay fósforos que no son para contar.",
    "truco.comic.equals.match.alt": "Roca prende el fósforo, y la llama le ilumina la cara.",
    "truco.comic.equals.gas.alt": "Una mano abre el gas y la otra acerca el fósforo a la hornalla.",
    "truco.comic.equals.ring.0": "El último tanto de la final sirve para calentar agua.",
    "truco.comic.equals.ring.alt":
      "La hornalla prende con una corona de llamas azules. El fósforo se apaga.",
    "truco.comic.equals.kettle.0": "No se lo ve apurado. Ya no espera a nadie.",
    "truco.comic.equals.kettle.alt":
      "Roca pone la pava en el fuego, con el fósforo quemado en la otra mano.",
    "truco.comic.equals.mate.0": "Tomá. Este está caliente.",
    "truco.comic.equals.mate.alt": "Del otro lado del mostrador, Roca te alcanza un mate.",
    "truco.comic.equals.jacket.0": "Roca mira la foto vieja, un rato largo.",
    "truco.comic.equals.jacket.1": "Mi mejor alumno. Por eso está en la pared.",
    "truco.comic.equals.jacket.2": "Pero ni él me devolvió las ganas de jugar.",
    "truco.comic.equals.jacket.3": "Te mira, y se quita el saco.",
    "truco.comic.equals.jacket.alt": "Frente a la foto, Roca empieza a sacarse el saco de campeón.",
    "truco.comic.equals.big.0": "Y te lo cuelga en los hombros.",
    "truco.comic.equals.big.1": "Te queda grande.",
    "truco.comic.equals.big.alt":
      "Con el saco de Roca puesto, mirás el IGNITRO de tu espalda por encima del hombro.",
    "truco.comic.equals.camera.0": "¡Quietos! Nadie se queda quieto.",
    "truco.comic.equals.camera.alt":
      "Una cámara antigua dispara el flash. Todos se aprietan alrededor tuyo, riéndose.",
    "truco.comic.equals.photos.0": "En la foto vieja hay un campeón solo.",
    "truco.comic.equals.photos.1": "En la nueva no se sabe quién ganó.",
    "truco.comic.equals.photos.alt":
      "Dos fotos en la pared: la de Tiburón con la copa y la de todos riéndose. Del marco cuelga el cuatro de copas.",
    "truco.comic.equals.glass.0":
      "Otra noche, con la misma lluvia. En el vidrio se abre la puerta.",
    "truco.comic.equals.glass.alt":
      "En el vidrio de la foto nueva se refleja la puerta abierta del club.",
    "truco.comic.equals.tiburon.0": "Tiburón. Sin copa y sin paraguas.",
    "truco.comic.equals.tiburon.1": "Roca mira a su alumno. Quince años sin verse.",
    "truco.comic.equals.tiburon.alt":
      "Tiburón, empapado, está parado en la puerta del club lleno. Roca lo mira desde su mesa.",
    "truco.comic.equals.chair.alt": "El pie de Roca empuja una silla vacía hacia afuera.",
    "truco.comic.equals.hand.0": "No hace falta decir más.",
    "truco.comic.equals.hand.alt": "Una mano mojada agarra el respaldo de la silla.",
    "truco.comic.equals.everyone.0": "Con Roca no jugaba nadie.",
    "truco.comic.equals.everyone.1": "Ahora no alcanzan las sillas.",
    "truco.comic.equals.everyone.2": "Reparte él. Y te está mirando.",
    "truco.comic.equals.everyone.alt":
      "Desde la calle, por la ventana: Roca reparte en una mesa larga, con todos alrededor.",
    "truco.comic.teacher.waits.0":
      "La noche siguiente, Roca ya está en su mesa. La silla de enfrente es tuya.",
    "truco.comic.teacher.waits.1": "Paciencia.",
    "truco.comic.teacher.waits.alt": "Roca, otra vez solo en su mesa, esperando a alguien.",
    "truco.comic.opening.alone.alt": "Roca, solo en su mesa. Frente a él, una silla vacía.",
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
    "truco.comic.teacher.bluff.alt": "Te mordés el labio otra vez.",
    "truco.comic.teacher.points.alt":
      "El ancho de espadas está en la mesa. Roca te señala la boca.",
    "truco.comic.teacher.hours.alt":
      "Pasan las horas. El club se vacía, las lámparas se apagan y ustedes dos siguen jugando.",
    "truco.comic.teacher.coat.alt":
      "Sillas sobre las mesas. Roca busca su saco al lado de una foto vieja con un reflejo en la cara. Abajo dice 29-3.",
    "truco.comic.teacher.photo.alt":
      "Mirás la foto de cerca. Detrás, la chica se guarda tu cuatro de copas.",
    "truco.comic.teacher.leaves.alt": "Roca sostiene la puerta. Tres siluetas contra la lluvia.",
    "truco.comic.teacher.umbrella.alt":
      "Te vas con Roca bajo un paraguas. La chica corre detrás, mojándose.",
    "truco.comic.teacher.street.alt":
      "La esquina desde arriba. El paraguas se aleja y ella lo sigue.",
    "truco.class.end": "Listo",
    "truco.class.barrial": "Lo básico",
    "truco.class.provincial": "Los partidos a treinta",
    "truco.class.provincial.0":
      "Ahora es a treinta. ¿Cuándo salís de las malas y entrás en las buenas?",
    "truco.class.provincial.0.0": "Con 10 puntos",
    "truco.class.provincial.0.1": "Con 16 puntos",
    "truco.class.provincial.0.2": "Con 25 puntos",
    "truco.class.provincial.0.why": "Los primeros quince son las malas. Desde ahí, las buenas.",
    "truco.class.provincial.1": "Los dos en malas. ¿Qué se lleva el que gana la falta envido?",
    "truco.class.provincial.1.0": "El partido",
    "truco.class.provincial.1.1": "Tres puntos",
    "truco.class.provincial.1.2": "Un punto",
    "truco.class.provincial.1.why":
      "El partido entero. Si uno está en buenas, lo que le falta al que va ganando.",
    "truco.class.provincial.2": "Cantás retruco y te digo quiero. ¿Cuánto vale la mano?",
    "truco.class.provincial.2.0": "Dos",
    "truco.class.provincial.2.1": "Tres",
    "truco.class.provincial.2.2": "Cuatro",
    "truco.class.provincial.2.why": "Vale tres. Y si después alguien canta vale cuatro, cuatro.",
    "truco.class.provincial.3": "Hay un truco querido. ¿Quién puede cantar retruco?",
    "truco.class.provincial.3.0": "El que quiso",
    "truco.class.provincial.3.1": "El que cantó",
    "truco.class.provincial.3.2": "Cualquiera",
    "truco.class.provincial.3.why": "El que quiso. Podés guardarlo para más adelante en la mano.",
    "truco.class.nacional": "El truco de cada provincia",
    "truco.class.nacional.0": "En Córdoba y en Mar del Plata se juega con flor. ¿Cuál es flor?",
    "truco.class.nacional.0.why": "Tres cartas del mismo palo. Vale tres puntos y anula el envido.",
    "truco.class.nacional.1": "En Mendoza, ¿qué se lleva el que gana la falta envido?",
    "truco.class.nacional.1.0": "Dos puntos",
    "truco.class.nacional.1.1": "Lo que le falta al otro",
    "truco.class.nacional.1.2": "El partido",
    "truco.class.nacional.1.why": "Siempre el partido, también en buenas. Ojo al quererla.",
    "truco.class.nacional.2": "En Tucumán cantan envido y real envido, y hay quiero. ¿Cuánto vale?",
    "truco.class.nacional.2.0": "Tres",
    "truco.class.nacional.2.1": "Cinco",
    "truco.class.nacional.2.2": "Diez",
    "truco.class.nacional.2.why": "Tres. Allá los cantos no se suman: vale el más alto.",
    "truco.class.nacional.3":
      "En Mar del Plata te vas al mazo sin jugar ni una carta. ¿Cuánto pagás?",
    "truco.class.nacional.3.0": "Un punto",
    "truco.class.nacional.3.1": "Dos puntos",
    "truco.class.nacional.3.why": "Dos. Allá, antes de irte, jugá aunque sea una carta.",
    "truco.class.mundial": "Contra los mejores",
    "truco.class.mundial.0": "Si solo cantás truco con buenas cartas, ¿qué hace un buen rival?",
    "truco.class.mundial.0.0": "Te quiere siempre",
    "truco.class.mundial.0.1": "No te quiere",
    "truco.class.mundial.0.why": "No quiere, y ganás de a un punto. Cada tanto, cantá con nada.",
    "truco.class.mundial.1": "A tu rival le falta un punto y tenés malas cartas. ¿Te vas al mazo?",
    "truco.class.mundial.1.0": "No, juego igual",
    "truco.class.mundial.1.1": "Sí, me voy",
    "truco.class.mundial.1.why": "Irte le regala el partido. Ahí no tenés nada que perder: cantá.",
    "truco.class.mundial.2": "Ganás 28 a 10 y te cantan truco. ¿Cuándo lo querés?",
    "truco.class.mundial.2.0": "Con buenas cartas",
    "truco.class.mundial.2.1": "Siempre",
    "truco.class.mundial.2.why": "Con buenas cartas. El que va ganando no necesita arriesgar.",
    "truco.lesson.title": "El partido con Roca",
    "truco.lesson.invite": "Otra. A quince. Pero ahora te miro.",
    "truco.lesson.skip": "Ya sé jugar",
    "truco.lesson.right": "Eso es.",
    "truco.lesson.wrong": "No.",
    "truco.lesson.1.start.0": "A quince. Primero, una pregunta.",
    "truco.lesson.1.start.1": "¿Cuál de estas cartas gana?",
    "truco.lesson.1.start.1.why": "El tres. Acá el número no manda: el tres le gana al rey.",
    "truco.lesson.1.lost.0": "El ancho de espadas. Ninguna carta le gana. Acordate.",
    "truco.lesson.2.start.0": "La mano se gana con dos rondas de tres.",
    "truco.lesson.2.start.1": "Si empatamos la primera ronda, ¿quién gana la mano?",
    "truco.lesson.2.start.1.0": "El que gana la segunda",
    "truco.lesson.2.start.1.1": "El que repartió",
    "truco.lesson.2.start.1.2": "Nadie",
    "truco.lesson.2.start.1.why": "Decide la segunda ronda. Ese empate se llama parda.",
    "truco.lesson.2.won.0": "Empataste con el tres y guardaste el dos. Bien.",
    "truco.lesson.2.lost.0": "Podías empatar mi tres con otro tres, y ganar la segunda ronda.",
    "truco.lesson.3.start.0": "¿Con cuál de estas manos cantás envido?",
    "truco.lesson.3.start.0.why":
      "La que tiene dos copas. El envido se juega con dos cartas del mismo palo.",
    "truco.lesson.3.start.1": "Tenés dos oros: podés cantar envido.",
    "truco.lesson.3.envido.0": "Ganaste el envido. Esos puntos son tuyos aunque pierdas la mano.",
    "truco.lesson.3.refused.0":
      "No quisiste: un punto para mí. Con dos del mismo palo, conviene querer.",
    "truco.lesson.4.start.0": "Ahora el mano soy yo: juego primero.",
    "truco.lesson.4.start.1": "Si en el envido tenemos lo mismo, ¿quién gana?",
    "truco.lesson.4.start.1.0": "El que lo cantó",
    "truco.lesson.4.start.1.1": "El mano",
    "truco.lesson.4.start.1.2": "Nadie",
    "truco.lesson.4.start.1.why": "Gana el mano, que es el que juega primero.",
    "truco.lesson.4.envido.0": "Teníamos lo mismo. Gano yo, que soy mano.",
    "truco.lesson.4.refused.0": "No quisiste: un punto para mí.",
    "truco.lesson.5.start.0":
      "Sin cantar, la mano vale un punto. ¿Y si cantás truco y te digo quiero?",
    "truco.lesson.5.start.0.0": "Uno",
    "truco.lesson.5.start.0.1": "Dos",
    "truco.lesson.5.start.0.2": "Tres",
    "truco.lesson.5.start.0.why": "Vale dos. Si tenés buenas cartas, cantalo.",
    "truco.lesson.5.start.1": "Tenés el ancho de bastos. Solo le gana el de espadas.",
    "truco.lesson.5.sung.0": "Bien cantado. Dos puntos.",
    "truco.lesson.5.won.0": "Ganaste un punto. Con un truco eran dos.",
    "truco.lesson.6.truco.0": "Perdí la primera ronda. Truco.",
    "truco.lesson.6.truco.1": "Si canto truco y decís no quiero, ¿cuántos puntos me llevo?",
    "truco.lesson.6.truco.1.0": "Uno",
    "truco.lesson.6.truco.1.1": "Dos",
    "truco.lesson.6.truco.1.2": "Ninguno",
    "truco.lesson.6.truco.1.why":
      "Me llevo uno. Si querés, jugamos por dos. Si cantás retruco, por tres.",
    "truco.lesson.6.paid.0": "Perdí la primera ronda, pero gané las otras dos.",
    "truco.lesson.6.left.0": "Un punto para mí. Y te quedaste sin ver mis cartas.",
    "truco.lesson.7.start.0": "¿Con cuál de estas manos te vas al mazo?",
    "truco.lesson.7.start.0.why":
      "La del cuatro pierde casi siempre. Irte cuesta un punto; querer un truco y perderlo, dos.",
    "truco.lesson.7.paid.0": "Te salió más caro que irte al mazo.",
    "truco.lesson.7.left.0": "Perdiste un punto. Podían ser dos. Eso también es jugar.",
    "truco.lesson.8.truco.0": "Roca cantó truco y nadie cantó envido. ¿Todavía podés cantarlo?",
    "truco.lesson.8.truco.0.0": "No, ya es tarde",
    "truco.lesson.8.truco.0.1": "Sí, antes de contestar",
    "truco.lesson.8.truco.0.why": "El envido va primero. Cantalo, y después contestás el truco.",
    "truco.lesson.8.envido.0": "Ganaste el envido. Ahora contestame el truco.",
    "truco.lesson.8.hurried.0": "Te apuraste. Podías cantar envido antes de contestar.",
    "truco.lesson.9.start.0": "Hasta acá te enseñé. Ahora jugamos.",
    "truco.lesson.9.lost.0": "Paciencia.",
    "truco.lesson.last": "Un cinco y dos cuatros. Otra vez.",
    "truco.story.title": "Historia",
    "truco.story.hint": "De la liga del barrio al Mundial, con Roca de maestro.",
    "truco.story.goOn": "Seguir la historia",
    "truco.story.opened": "Nuevo rival en Partida local: {bots}.",
    "truco.story.opensLocal": "Se abre después de jugar con Roca.",
    "truco.story.final": "El último partido",
    "truco.story.final.roca":
      "Tiburón fue el mejor alumno que tuve. Esa final se la iba ganando yo, 29 a 3, y me fui: ni él pudo hacer que el truco me volviera a gustar. Con vos me gusta. Sentate.",
    "truco.story.finalWon": "Le ganaste al verdadero campeón.",
    "truco.story.seminar": "Se abrió el doctorado en truco.",
    "truco.story.start.title": "¿Quién sos?",
    "truco.story.start.go": "Empezar",
    "truco.story.barrial": "Liga barrial",
    "truco.story.provincial": "Liga provincial",
    "truco.story.nacional": "Liga nacional",
    "truco.story.mundial": "Mundial",
    "truco.story.barrial.roca":
      "En este barrio nadie regala nada. Yo tampoco. A cada uno lo vas a cruzar dos veces: el que te gane te debe la revancha. Pasa solo el primero, y si hay empate cuentan los tantos. Mirales la cara: al nervioso se le escapa una seña. Vamos, que se enfría el mate.",
    "truco.story.provincial.roca":
      "Ganaste en el barrio. Bien. No te agrandes. En la provincia se juega a treinta: hay tiempo para remontar, y también para confiarse. A cada uno lo vas a ver dos veces, y la segunda ya te conoce. También se les escapan señas, pero no las creas todas. Abrigate, que en la ruta refresca.",
    "truco.story.nacional.roca":
      "Cada provincia tiene su truco, y de visitante se juega como juega el dueño de casa. A cada rival hay que ganarle tres partidos. Si perdés el primero, aprendé. Si perdés el segundo, aprendé más rápido. De las señas que veas, creé la mitad. Yo llevo el termo.",
    "truco.story.mundial.roca":
      "Ya casi no me queda nada por enseñarte. No te emociones: dije casi. Acá están los maestros del truco. A cada uno lo vas a ver dos veces, y cada partido tiene sus propias reglas: escuchalas antes de sentarte. Si a uno de estos se le escapa una seña, no se le escapó. Si salís primero, te espera Tiburón: quince años campeón, y nadie se lo discute. Y cuidá ese labio.",
    "truco.story.leagues": "Las ligas",
    "truco.story.barrial.area": "Barrio",
    "truco.story.provincial.area": "Provincia",
    "truco.story.nacional.area": "País",
    "truco.story.mundial.area": "Mundo",
    "truco.story.map": "Mapa: {league}",
    "truco.story.map.won": "le ganaste",
    "truco.story.map.lost": "te ganó",
    "truco.story.travelling": "En viaje a",
    "truco.story.resting": "Empieza en",
    "truco.lesson.dealing": "Roca reparte…",
    "truco.story.invite.hello": "Soy Roca. Hace años que enseño truco en este club, y te vi jugar.",
    "truco.story.invite.potential":
      "Tenés potencial. Te falta oficio, pero eso se aprende jugando.",
    "truco.story.invite.ask": "Hay un torneo abierto en el barrio, la liga barrial. ¿Te animás?",
    "truco.story.invite.askAgain": "La inscripción de la liga barrial sigue abierta. ¿Te animás?",
    "truco.story.invite.yes": "¡Quiero!",
    "truco.story.invite.no": "No quiero",
    "truco.story.invite.format.0":
      "Son {rivals} rivales, y los vas a cruzar dos veces. El que te gane te debe la revancha.",
    "truco.story.invite.format.1":
      "Pasa solo el primero. ¿No sos vos? Empezás de nuevo. Yo no tengo apuro.",
    "truco.story.invite.format.2":
      "Si hay empate, cuentan los tantos. No es lo mismo perder por uno que por diez.",
    "truco.story.invite.format.3":
      "Y mirales la cara. Al que se pone nervioso se le escapa una seña, y en el barrio nadie sabe mentir con la cara.",
    "truco.story.invite.okay":
      "Está bien. Mientras tanto, jugá un mano a mano con {name} o vení a mi clase.",
    "truco.story.invite.friendly": "Jugar con {name}",
    "truco.story.invite.classes": "Clases de Roca",
    "truco.story.practice": "Practicar con {name}",
    "truco.story.invite.changed": "Mejor sí: ¡quiero!",
    "truco.story.invite.leave": "Volver al truco",
    "truco.story.invite.title": "Roca te invita",
    "truco.story.arrive": "Llegar ya",
    "truco.story.startNow": "Empezar ya",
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
    "truco.story.series": "Serie contra {name}",
    "truco.story.seriesText":
      "Saliste primero, y {name} te espera en la mesa. El que gane {need} partidos es el campeón del mundo.",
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
    "truco.comic.mute": "Mute",
    "truco.comic.end": "Let's play",
    "truco.comic.theEnd": "The end",
    "truco.comic.toMap": "Back to the map",
    "truco.comic.chapter": "Chapter {n}",
    "truco.comic.chapter.1": "A four",
    "truco.comic.chapter.2": "On to the Provincial",
    "truco.comic.chapter.3": "On to the Nacional",
    "truco.comic.chapter.4": "On to the Mundial",
    "truco.comic.chapter.5": "29 to 3",
    "truco.comic.chapter.6": "Another four",
    "truco.comic.chapterEnd": "End of chapter {n}",
    "truco.comic.opening.accepts": "¡QUIERO!",
    "truco.comic.opening.loses": "22 to 0",
    "truco.comic.opening.loses_more": "29 to 0",
    "truco.comic.opening.truco": "¡TRUCO!",
    "truco.comic.teacher.truco": "¡TRUCO!",
    "truco.comic.opening.laughs": "Ha, ha, ha!",
    "truco.comic.equals.truco": "¡TRUCO!",
    "truco.comic.equals.laughs": "Ha, ha, ha!",
    "truco.comic.opening.arrives.0":
      "You are new in the neighbourhood. It's night, it's raining, and you know nobody.",
    "truco.comic.opening.arrives.1": "Back home there was nobody left who could beat you at truco.",
    "truco.comic.opening.bus.0":
      "A suitcase, a box and the key to a rented room. That's all you have.",
    "truco.comic.opening.room.0": "It isn't much. But it's yours.",
    "truco.comic.opening.shuffles.0": "The first thing out of the box is the deck.",
    "truco.comic.opening.shuffles.1": "Your hands want a game, and there's nobody here to play.",
    "truco.comic.opening.light.0": "One light in the whole street.",
    "truco.comic.opening.light.1":
      "Before you think twice, you are already running through the rain.",
    "truco.comic.opening.entrance.0":
      "A neighbourhood club. Inside there are voices, laughter and cards slapping on tables.",
    "truco.comic.opening.window.0": "Truco. Just what you were looking for.",
    "truco.comic.opening.club.0": "Every table is full.",
    "truco.comic.opening.club.1": "Every table but the one at the back.",
    "truco.comic.opening.warned.0": "Wait! Are you going to that table?",
    "truco.comic.opening.warned.1": "That's Roca. Nobody plays with him.",
    "truco.comic.opening.alone.0": "A mate, a deck and a chair that nobody uses.",
    "truco.comic.opening.alone.1": "Roca has been playing alone for years.",
    "truco.comic.opening.deals.0":
      "You sit down anyway. He fills his mate and deals, without looking at you.",
    "truco.comic.opening.deals.1": "To thirty.",
    "truco.comic.opening.accepts.0":
      "The first mano. He sings everything, and you say yes to all of it.",
    "truco.comic.opening.accepts.1":
      "He wins the envido and the vale cuatro. Eleven points in one go.",
    "truco.comic.opening.loses.0": "Two more manos, and the table fills up with matches. All his.",
    "truco.comic.opening.loses.1": "Roca needs one more point. You need thirty.",
    "truco.comic.opening.sighs.0": "Just like everyone else.",
    "truco.comic.opening.sighs.1":
      "He throws his card without looking at it. He is already leaving.",
    "truco.comic.opening.cards.0": "You look at your cards: a five and two fours.",
    "truco.comic.opening.cards.1": "Nobody ever won with this.",
    "truco.comic.opening.lip.0": "You bite your lip.",
    "truco.comic.opening.lip.1": "But he doesn't know what you have.",
    "truco.comic.opening.truco.0": "Everybody goes quiet. Even the radio, it seems.",
    "truco.comic.opening.folds.0":
      "Roca sits down again. For the first time tonight, he looks at you.",
    "truco.comic.opening.folds.1": "**No quiero.**",
    "truco.comic.opening.folds.2": "He puts his cards down and slides you a match: 29 to 1.",
    "truco.comic.opening.four.0":
      "You don't have to show anything. You turn your card over anyway.",
    "truco.comic.opening.four.1": "A four.",
    "truco.comic.opening.laughs.0": "Nobody had heard him laugh in years.",
    "truco.comic.opening.ring.0":
      "The others leave their cards and bring their chairs. Nobody wants to miss this.",
    "truco.comic.opening.again.0": "Again.",
    "truco.comic.opening.again.1": "But this time I'm watching you.",
    "truco.comic.teacher.bluff.0": "The same trick. And the same lip.",
    "truco.comic.teacher.points.0": "**Quiero.**",
    "truco.comic.teacher.points.1": "The ancho de espadas. Roca wins.",
    "truco.comic.teacher.points.2": "When you lie, you bite your lip.",
    "truco.comic.teacher.hours.0": "You play another. And another. And one more.",
    "truco.comic.teacher.hours.1": "The club empties, and the two of you are still at the table.",
    "truco.comic.teacher.coat.0": "It's late. Roca gets his coat, beside an old photo.",
    "truco.comic.teacher.coat.1": "The light hides the face. Under it, it says 29-3.",
    "truco.comic.teacher.photo.0": "A partido that ended 29 to 3? Nobody wins with 29.",
    "truco.comic.teacher.photo.1": "Behind your back, somebody keeps your four of copas.",
    "truco.comic.teacher.leaves.0": "Tomorrow, at the same time. And mind that lip.",
    "truco.comic.teacher.umbrella.0": "Wait!",
    "truco.comic.teacher.umbrella.1": "Won't you teach me too?",
    "truco.comic.teacher.street.0": "You went out looking for a game.",
    "truco.comic.teacher.street.1": "And you found a teacher.",
    "truco.comic.road.quiero": "¡QUIERO!",
    "truco.comic.road.station.0": "You won the neighbourhood league. The next one is far away.",
    "truco.comic.road.station.1": "Bring back something tasty!",
    "truco.comic.road.station.alt":
      "Dawn at the bus station. You get on the bus with Roca, and a girl waves goodbye.",
    "truco.comic.road.leaves.0": "The last houses stay behind. Ahead, nothing but fields.",
    "truco.comic.road.leaves.alt": "A tiny bus on a straight road, among fields and cows.",
    "truco.comic.road.suitcase.0": "Hours on the road, a suitcase for a table and a deck.",
    "truco.comic.road.suitcase.1": "The score goes on the misty window. All of it is Roca's.",
    "truco.comic.road.suitcase.2":
      "Beside him, a long suit bag has a seat of its own. He won't talk about it.",
    "truco.comic.road.suitcase.alt":
      "On the bus, you and Roca play on a suitcase. On another seat, a long suit bag with its belt on.",
    "truco.comic.road.reflection.0":
      "You practise in the reflection: a straight face and a still lip.",
    "truco.comic.road.reflection.1": "With a finger, you can. Without it, not yet.",
    "truco.comic.road.reflection.alt": "Your reflection in the window, with a finger on your lip.",
    "truco.comic.road.crossing.0": "This is it.",
    "truco.comic.road.crossing.1": "There is nothing here.",
    "truco.comic.road.crossing.alt":
      "The bus drives off and leaves you both at a crossing of dirt roads, at sunset.",
    "truco.comic.road.walk.0":
      "Where there's smoke, there's an asado. And where there's an asado, there's truco.",
    "truco.comic.road.walk.alt":
      "You walk towards a huge ombú tree, with smoke and lights under it.",
    "truco.comic.road.ombu.0": "A long table, an ombú, and matches for the score.",
    "truco.comic.road.ombu.1": "Nobody asks who you are. They ask if you're hungry.",
    "truco.comic.road.ombu.alt":
      "At night, the neighbours eat at a long table under the tree, beside an asado.",
    "truco.comic.road.bench.0": "Sit down, I'm dealing.",
    "truco.comic.road.bench.1": "I'll watch.",
    "truco.comic.road.bench.alt":
      "They make room for you on the bench. Payador deals, and Roca drinks mate.",
    "truco.comic.road.hesitates.0": "Payador sings truco. But his hand stays in the air.",
    "truco.comic.road.hesitates.1": "He hesitated.",
    "truco.comic.road.hesitates.alt":
      "Payador hesitates with a card in his hand. Roca whispers in your ear.",
    "truco.comic.road.caught.0": "You saw it too.",
    "truco.comic.road.caught.1": "He had a five. And you close a square.",
    "truco.comic.road.caught.alt":
      "Payador shows a five of copas, and you lay the match that closes a square.",
    "truco.comic.road.scratches.0": "Now Baqueano sings, and he scratches his beard.",
    "truco.comic.road.scratches.1": "Another one who hesitates. You've learnt this. Quiero.",
    "truco.comic.road.scratches.alt": "Baqueano scratches his beard, and you smile.",
    "truco.comic.road.ancho.0": "The ancho de bastos.",
    "truco.comic.road.ancho.1": "The matches fly, and so does your smile.",
    "truco.comic.road.ancho.alt":
      "Baqueano slams the ancho de bastos on the table, and the matches jump.",
    "truco.comic.road.itches.0": "It itches.",
    "truco.comic.road.itches.1": "Sometimes an itch is only an itch.",
    "truco.comic.road.itches.alt": "Baqueano shrugs, and you just stare.",
    "truco.comic.road.cardigan.0": "Only the embers are left. You fall asleep before you know it.",
    "truco.comic.road.cardigan.1":
      "In the morning, Roca's cardigan is over you. He says he knows nothing about it.",
    "truco.comic.road.cardigan.alt":
      "You sleep on the bench, on the suitcase, and Roca puts his cardigan over you.",
    "truco.comic.road.town.0": "The whole town is out in the street, talking about the same thing.",
    "truco.comic.road.town.alt":
      "The street of a small town with bunting, in the morning. At the end, a tall white town hall.",
    "truco.comic.road.queue.0": "Sign-up for the Provincial. The queue started early.",
    "truco.comic.road.queue.alt":
      "You and Roca queue in front of a building with the name Ignitro.",
    "truco.comic.road.stamp.0": "Next.",
    "truco.comic.road.stamp.1": "She looks at the door, and her stamp stops.",
    "truco.comic.road.stamp.2": "It isn't you she's looking at.",
    "truco.comic.road.stamp.alt":
      "Escribana, at her desk, looks at the door in surprise. Beside her, Promesera turns sad.",
    "truco.comic.road.beret.0": "Roca touches his beret. They don't come over.",
    "truco.comic.road.beret.1": "Leave him. If he wants to talk, he knows where we are.",
    "truco.comic.road.beret.alt":
      "Roca greets them from the door. Promesera holds Escribana's arm.",
    "truco.comic.road.grill.0": "Come on, it's getting cold.",
    "truco.comic.road.grill.1": "He hasn't walked this fast on the whole trip.",
    "truco.comic.road.grill.alt": "Roca hurries towards the grill, and you look back.",
    "truco.comic.road.choripan.0": "They know him. And he knows them.",
    "truco.comic.road.choripan.1": "This choripán is good.",
    "truco.comic.road.choripan.alt":
      "Roca eats a choripán, and you look at him from the corner of your eye.",
    "truco.comic.road.bell.0": "The bell. The questions will have to wait.",
    "truco.comic.road.bell.alt": "A hand rings a bell, and everybody gets up from the table.",
    "truco.comic.road.rivals.0": "Payador, Baqueano, Escribana and Promesera.",
    "truco.comic.road.rivals.1": "Now we play to thirty.",
    "truco.comic.road.rivals.alt": "The four rivals, behind a table with green felt.",
    "truco.comic.ushuaia.canto": "¡TRUCO!",
    "truco.comic.tucuman.whisper": "truco",
    "truco.comic.ushuaia.accepts": "Quiero.",
    "truco.comic.country.platform.0": "The first train leaves that very night, and it won't wait.",
    "truco.comic.country.platform.1": "Careful with the bag!",
    "truco.comic.country.platform.alt":
      "At night, from a train that is already leaving, you pull Roca on board. He hugs a long suit bag.",
    "truco.comic.country.train.0": "Five places, and in each one a Flor is waiting for you.",
    "truco.comic.country.train.alt":
      "A train with its windows lit crosses the plain, under mountains with snow.",
    "truco.comic.country.map.0": "Mountains, sugar, hills, sea and snow.",
    "truco.comic.country.map.1":
      "In each place, first you learn how it's played. Then you play. I'll watch.",
    "truco.comic.country.map.alt":
      "A map with drawings, joined by a row of matches. Roca's hand lays the last one.",
    "truco.comic.mendoza.dawn.0": "When you wake up, it's already Mendoza outside.",
    "truco.comic.mendoza.dawn.alt":
      "Through the train's window, dawn over the vineyards and the snowy peaks.",
    "truco.comic.mendoza.mendoza.0":
      "Mendoza. A table made of crates, in the middle of the harvest.",
    "truco.comic.mendoza.mendoza.1": "Before each card, you look at Roca.",
    "truco.comic.mendoza.mendoza.2": "These grapes are good.",
    "truco.comic.mendoza.mendoza.alt":
      "In a vineyard you play with some grape pickers, and look over at Roca. He is eating grapes.",
    "truco.comic.mendoza.chispa.0": "You know how they play here. Now, the one from the stage.",
    "truco.comic.mendoza.chispa.1": "Chispa, the Jarilla of Mendoza.",
    "truco.comic.mendoza.chispa.alt":
      "Among the vines, hands on her hips, Chispa waits for you beside a jarilla in bloom.",
    "truco.comic.tucuman.truck.0":
      "The vines stay behind. Little by little, everything is sugar cane.",
    "truco.comic.tucuman.truck.alt":
      "You and Roca ride on the back of a truck, among crates of grapes.",
    "truco.comic.tucuman.tucuman.0": "Tucumán. It's siesta time, so you sing it very quietly.",
    "truco.comic.tucuman.tucuman.1": "You peek at Roca. He sleeps with one eye only.",
    "truco.comic.tucuman.tucuman.alt":
      "In a yard, everybody is asleep. You sing truco in a whisper and peek at Roca.",
    "truco.comic.tucuman.penumbra.0": "Only one table in the yard is still awake.",
    "truco.comic.tucuman.penumbra.1": "It's Penumbra's, the Lapacho of Tucumán.",
    "truco.comic.tucuman.penumbra.alt":
      "In the yard, under pink flowers, Penumbra waits for you behind a deck of cards.",
    "truco.comic.cordoba.tiptoe.0": "You have to leave Tucumán without waking anybody.",
    "truco.comic.cordoba.tiptoe.alt":
      "You leave on tiptoe with your shoes in your hand. Roca holds the gate open.",
    "truco.comic.cordoba.cordoba.0": "Córdoba. They tell you jokes so that you can't think.",
    "truco.comic.cordoba.cordoba.1": "But one of them isn't laughing. That one has cards.",
    "truco.comic.cordoba.cordoba.2": "This time, you don't look at Roca.",
    "truco.comic.cordoba.cordoba.alt":
      "At a table in the street everybody roars with laughter. You watch the only one who doesn't.",
    "truco.comic.cordoba.timbera.0":
      "The jokes were only a warm-up. The one who tells them best is still to come.",
    "truco.comic.cordoba.timbera.1": "Timbera, the Peperina of Córdoba.",
    "truco.comic.cordoba.timbera.alt":
      "Timbera laughs and shuffles without looking, at a table with a pot of peperina.",
    "truco.comic.mardel.sea.0":
      "The hills get smaller and smaller, until there are none left. Only the sea.",
    "truco.comic.mardel.sea.alt":
      "On the bus you look at the sea with your nose against the glass. Roca sleeps beside you.",
    "truco.comic.mardel.wind.0": "Mar del Plata. In this wind, every card has its stone.",
    "truco.comic.mardel.wind.1": "I've brought churros. Shall we start?",
    "truco.comic.mardel.wind.2": "You've already won.",
    "truco.comic.mardel.wind.alt":
      "On the promenade you celebrate with your arms up. Roca arrives with a bag of churros, surprised.",
    "truco.comic.mardel.cometa.0": "A plane flies low over the promenade, and lands.",
    "truco.comic.mardel.cometa.1": "Cometa, the Daisy of the Dunes.",
    "truco.comic.mardel.cometa.alt":
      "On the beach, in front of a small plane, Cometa pushes the goggles up and smiles.",
    "truco.comic.ushuaia.south.0": "And then, the south.",
    "truco.comic.ushuaia.south.alt":
      "A bus on the road in three landscapes: the beach, the steppe and the snow.",
    "truco.comic.ushuaia.snow.0": "The last stop before Ushuaia. There's no other light for miles.",
    "truco.comic.ushuaia.snow.alt":
      "At night, in the snow, you and Roca reach a small red house with a lamp lit.",
    "truco.comic.ushuaia.window.alt":
      "Through a frosted window, an empty bar with a stove and a television on.",
    "truco.comic.ushuaia.bar.0": "A long night, a deck and snow. This time you play against him.",
    "truco.comic.ushuaia.bar.1": "On the television, a man holds up a cup. He isn't smiling.",
    "truco.comic.ushuaia.bar.2":
      "“Fifteen years champion,” says the man at the bar. “Now he can play.”",
    "truco.comic.ushuaia.bar.alt":
      "You and Roca play cards in a bar. On the television, Tiburón holds a cup.",
    "truco.comic.ushuaia.still.0": "Roca's hand stays in the air.",
    "truco.comic.ushuaia.still.alt":
      "Roca looks up, towards the television, with one hand still over the table.",
    "truco.comic.ushuaia.truco.0": "He hesitated. You see it, with nobody whispering in your ear.",
    "truco.comic.ushuaia.truco.alt":
      "You rise from your chair and shout truco at Roca, your cards in your hand.",
    "truco.comic.ushuaia.answer.0": "Roca opens his mouth to answer you.",
    "truco.comic.ushuaia.answer.1": "Nothing comes out.",
    "truco.comic.ushuaia.answer.alt":
      "Roca's face, very sad, half red from the stove and half blue from the television.",
    "truco.comic.ushuaia.facedown.0": "He leaves his three cards face down, beside the mate.",
    "truco.comic.ushuaia.facedown.1": "I'm going to bed.",
    "truco.comic.ushuaia.facedown.alt":
      "From above, Roca's hand leaves three cards face down on the table.",
    "truco.comic.ushuaia.walks.0": "You've never seen him leave a mano halfway.",
    "truco.comic.ushuaia.walks.alt":
      "Roca walks away between the empty tables. In front of you are his cards and his mate.",
    "truco.comic.ushuaia.doorway.0": "At the door, he stops. He seems about to say something.",
    "truco.comic.ushuaia.doorway.1": "He doesn't.",
    "truco.comic.ushuaia.doorway.alt": "Roca's silhouette, from behind, in a very bright doorway.",
    "truco.comic.ushuaia.cup.0":
      "The man at the bar is asleep. Roca's cards are right there, and nobody can see you.",
    "truco.comic.ushuaia.cup.1": "You put a cup on top of them.",
    "truco.comic.ushuaia.cup.alt": "You put a cup upside down on Roca's three cards.",
    "truco.comic.ushuaia.lamp.alt":
      "Through the window, at night: only one lamp on, and you with your head on the table.",
    "truco.comic.ushuaia.morning.0": "In the morning, the cup is where it was.",
    "truco.comic.ushuaia.morning.alt":
      "You sleep at the table. In front of you, the cup still covers the cards.",
    "truco.comic.ushuaia.coffee.0": "Roca comes back with two coffees. The first one is for you.",
    "truco.comic.ushuaia.coffee.alt":
      "In the morning, Roca serves you a coffee. On the table, the cup still covers the cards.",
    "truco.comic.ushuaia.asks.0": "You didn't look?",
    "truco.comic.ushuaia.asks.1": "You shake your head.",
    "truco.comic.ushuaia.asks.alt": "Roca looks at you, surprised, and you smile at him.",
    "truco.comic.ushuaia.quiero.0":
      "Roca picks up his cards. Last night he left something unanswered.",
    "truco.comic.ushuaia.quiero.alt": "You and Roca, cards in hand, look at each other and laugh.",
    "truco.comic.ushuaia.footprints.0": "Nobody asks who won.",
    "truco.comic.ushuaia.footprints.1": "Wrap up warm.",
    "truco.comic.ushuaia.footprints.alt":
      "You and Roca walk away through the snow, your footprints side by side.",
    "truco.comic.ushuaia.barracuda.0": "Ushuaia. The map ends here, and one last Flor is left.",
    "truco.comic.ushuaia.barracuda.1": "Barracuda, the Notro of Tierra del Fuego.",
    "truco.comic.ushuaia.barracuda.alt":
      "At the port, arms folded, Barracuda looks down at you. Beside her, a notro is in bloom.",
    "truco.comic.country.theatre.0": "Sign-up for the Nacional. People have come from everywhere.",
    "truco.comic.country.theatre.1": "There are five regions, and each has its own championship.",
    "truco.comic.country.theatre.alt": "At night, a crowd goes up the steps of a grand theatre.",
    "truco.comic.country.desk.0": "“Which one shall I put you down for?” asks the clerk.",
    "truco.comic.country.desk.1": "You point at the first form. Then, at the other four.",
    "truco.comic.country.desk.2": "He drops his pen. “All five?”",
    "truco.comic.country.desk.alt":
      "You point at five piles of forms. The clerk drops his pen, and Roca looks away.",
    "truco.comic.country.rivals.0": "On the stage, they present the five Flores of truco.",
    "truco.comic.country.rivals.1": "Chispa, Penumbra, Timbera, Cometa and Barracuda.",
    "truco.comic.country.rivals.2": "Each is called after a flower of their land.",
    "truco.comic.country.rivals.alt":
      "The five Flores on the stage of a theatre, under a sign that says Ignitro.",
    "truco.comic.country.dare.0":
      "“No challenger has ever signed up against all five at once,” says the clerk.",
    "truco.comic.country.dare.1": "And he stamps your five forms.",
    "truco.comic.country.dare.2": "Every place has its truco. Let's go and learn them.",
    "truco.comic.country.dare.alt": "The five Flores, seen closer, look on from the stage.",
    "truco.comic.world.packing.0": "The room isn't bare any more: every trip left something.",
    "truco.comic.world.packing.1":
      "You close the suitcase. This time you're going farther than ever.",
    "truco.comic.world.packing.alt":
      "You close the suitcase on the bed, in a room full of keepsakes.",
    "truco.comic.world.taxi.0":
      "A taxi is waiting for you downstairs. And it isn't all that's waiting.",
    "truco.comic.world.taxi.alt":
      "From your window, by day: a taxi with its boot open and the neighbours at the door of the club.",
    "truco.comic.world.goodbye.0": "The whole club came out to say goodbye.",
    "truco.comic.world.goodbye.1": "Here. For luck.",
    "truco.comic.world.goodbye.2": "It's the four from the first night. She kept it all this time.",
    "truco.comic.world.goodbye.alt":
      "Novata gives you a four of copas with a bent corner. Behind you, the whole club waves.",
    "truco.comic.world.wave.0": "The neighbourhood gets smaller. The four travels in your hand.",
    "truco.comic.world.wave.alt":
      "Through the back window of the taxi, with the four in your hand, you see everyone get smaller.",
    "truco.comic.world.airport.0": "Your suitcase goes off on its own.",
    "truco.comic.world.airport.1": "The suit bag travels with me.",
    "truco.comic.world.airport.alt":
      "At the airport, your suitcase goes away on the belt and Roca hugs his suit bag.",
    "truco.comic.world.plane.0": "On the way to the Mundial. The whole plane is asleep.",
    "truco.comic.world.plane.1": "Not Roca. His hand is on the zip of the suit bag.",
    "truco.comic.world.plane.alt":
      "At night, on the plane, Roca has a hand on the suit bag, and you peek at him.",
    "truco.comic.world.pretend.0": "He notices you looking. You both pretend to sleep.",
    "truco.comic.world.pretend.1": "If you're not asleep, answer me.",
    "truco.comic.world.pretend.alt": "You and Roca close your eyes and pretend to sleep.",
    "truco.comic.world.landing.0": "Daybreak. Down there is a city that never ends.",
    "truco.comic.world.landing.alt":
      "You sleep against the window of the plane. Outside, the sun rises over a huge city.",
    "truco.comic.world.palace.0": "The Mundial. They came from everywhere, and nobody says hello.",
    "truco.comic.world.palace.1": "A lot of steps, for a game of truco.",
    "truco.comic.world.palace.alt":
      "You and Roca, very small, in front of a palace with flags of many countries. Over its doors it says IGNITRO.",
    "truco.comic.world.corridor.0": "The closer the door, the slower Roca walks.",
    "truco.comic.world.corridor.alt":
      "You walk down a very long corridor, towards a door full of light.",
    "truco.comic.world.hall.0": "Forty tables and only one clock.",
    "truco.comic.world.hall.1": "Not a mate, not a laugh. Nobody talks.",
    "truco.comic.world.hall.alt":
      "An immense hall, with rows of tables and only one clock. The players sit still.",
    "truco.comic.world.doorman.0":
      "The doorman sees Roca and lifts the rope. He doesn't ask for his pass.",
    "truco.comic.world.doorman.alt": "A very old doorman opens the rope for Roca and bows.",
    "truco.comic.world.rope.0": "You've already crossed. Roca hasn't.",
    "truco.comic.world.rope.1": "I'll wait here.",
    "truco.comic.world.rope.alt":
      "From the side of the hall, you pull at Roca's sleeve. He stays behind the rope.",
    "truco.comic.world.hood.0": "You pull at his sleeve. He straightens your hood.",
    "truco.comic.world.hood.1": "You know what to do.",
    "truco.comic.world.hood.alt": "Roca straightens your hood with both hands.",
    "truco.comic.world.bench.0": "He sits down on a bench, with the suit bag on his knees.",
    "truco.comic.world.bench.alt":
      "From the dark hall you see Roca on his bench, with the suit bag on his knees.",
    "truco.comic.world.alone.0": "On this side of the rope, nobody whispers in your ear.",
    "truco.comic.world.alone.1": "At the far end, something shines.",
    "truco.comic.world.alone.alt":
      "You walk between the tables towards a cup that shines at the end.",
    "truco.comic.world.cup.0": "The world's cup. On its plate there's a score: 29-3.",
    "truco.comic.world.cup.alt": "You look at the cup through the glass. Its plate says 29-3.",
    "truco.comic.world.memory.0":
      "You've seen those numbers before, in the club, under an old photo.",
    "truco.comic.world.memory.1": "A shine covered the face.",
    "truco.comic.world.memory.alt":
      "The old photo in the club, with a shine over the face. Below, it says 29-3.",
    "truco.comic.world.shark.0": "Do you like it?",
    "truco.comic.world.shark.1": "It's Tiburón, fifteen years champion. Nobody could beat him.",
    "truco.comic.world.shark.2":
      "The same strand of hair, the same cup. The one in the club's photo is him.",
    "truco.comic.world.shark.alt": "In the glass, behind your reflection, Tiburón appears.",
    "truco.comic.world.loveless.0": "Neither do I.",
    "truco.comic.world.loveless.1": "He looks at the cup the way you look at a debt.",
    "truco.comic.world.loveless.alt": "Tiburón looks at the cup without a smile.",
    "truco.comic.world.clock.0":
      "The clock strikes the hour. Tiburón leaves, and everyone sits down to practise.",
    "truco.comic.world.clock.alt":
      "Under the clock, Tiburón walks away between the tables, and the others pick up their cards.",
    "truco.comic.world.nose.0": "Fanfarrón scratches his nose to make you laugh.",
    "truco.comic.world.nose.1": "You don't laugh. And you don't bite your lip.",
    "truco.comic.world.nose.alt":
      "Fanfarrón touches his nose with a huge grin. You don't move an eyebrow.",
    "truco.comic.world.glasses.0": "Calculadora's cards are reflected in her glasses.",
    "truco.comic.world.glasses.1": "You look away.",
    "truco.comic.world.glasses.alt":
      "Calculadora's cards show in her glasses. You cover your eyes.",
    "truco.comic.world.lamps.0": "The lights go out, row by row. Only one table is left.",
    "truco.comic.world.lamps.alt":
      "In the dark, only one table is left in the light. Everyone looks at it.",
    "truco.comic.world.four.0": "Fanfarrón, Maníaca, Cazadora and Cabulera.",
    "truco.comic.world.four.alt":
      "Fanfarrón, Maníaca, Cazadora and Cabulera, with folded arms under the light.",
    "truco.comic.world.champion.0": "Sombra, Calculadora and Voltio. And the last one, Tiburón.",
    "truco.comic.world.champion.1":
      "Each of them is waiting in their own city. And Roca, at the door.",
    "truco.comic.world.champion.alt":
      "Sombra, Calculadora, Voltio and Tiburón, with folded arms under the light.",
    "truco.comic.truth.stands.0": "The last mano of the Mundial. Nobody breathes.",
    "truco.comic.truth.stands.alt": "From the last row, a full hall watches one lit table.",
    "truco.comic.truth.card.0": "Your last card hits the table. You are champion of the world.",
    "truco.comic.truth.card.alt": "Your hand slams the last card on the table, and confetti falls.",
    "truco.comic.truth.smile.0": "At last.",
    "truco.comic.truth.smile.1": "It's the first time you've seen him smile.",
    "truco.comic.truth.smile.alt": "Tiburón smiles under the confetti.",
    "truco.comic.truth.emptied.0": "The people leave. It's you, him and the cup.",
    "truco.comic.truth.emptied.alt":
      "The two of you are left in the empty hall, with the cup on the table.",
    "truco.comic.truth.plate.0": "See the score?",
    "truco.comic.truth.plate.1": "The three is me.",
    "truco.comic.truth.plate.2": "And the 29, my teacher.",
    "truco.comic.truth.plate.alt": "Tiburón turns the cup. The plate says 29-3.",
    "truco.comic.truth.sepia.alt":
      "The plate of the cup turns into a scoreboard of matches from fifteen years ago.",
    "truco.comic.truth.board.0": "Fifteen years back. One of them needed a single point.",
    "truco.comic.truth.board.alt":
      "Fifteen years ago. The scoreboard says 29 to 3. Two hands hold three cards.",
    "truco.comic.truth.sweat.0": "Across the table, a very young Tiburón had nothing left to do.",
    "truco.comic.truth.sweat.1": "Everything he knew, the other one had taught him.",
    "truco.comic.truth.sweat.alt": "A very young Tiburón sweats over his cards.",
    "truco.comic.truth.leaves.0": "He put his cards down without showing them.",
    "truco.comic.truth.leaves.1": "“There's no fun like this,” he said.",
    "truco.comic.truth.leaves.alt": "The hands leave three cards face down, next to a match.",
    "truco.comic.truth.walkout.0": "She was keeping him a chair. He walked past it.",
    "truco.comic.truth.walkout.alt":
      "A man leaves the hall. A woman reaches out to him and another looks away.",
    "truco.comic.truth.judge.0": "“Whoever leaves, loses,” said the judge.",
    "truco.comic.truth.judge.1":
      "And Tiburón covered the cards, so that nobody would turn them over.",
    "truco.comic.truth.judge.alt":
      "The judge lifts Tiburón's arm, while his other hand covers the cards.",
    "truco.comic.truth.years.0": "Since that day he hasn't let them go.",
    "truco.comic.truth.years.1": "Fifteen years champion. And I could never beat him.",
    "truco.comic.truth.years.alt": "The same hand on the same cards, half then and half now.",
    "truco.comic.truth.string.0": "He was one point short.",
    "truco.comic.truth.string.1": "The match for that point never reached the table.",
    "truco.comic.truth.string.alt": "Tiburón shows three old cards tied with string, with a match.",
    "truco.comic.truth.given.0": "I never looked at them.",
    "truco.comic.truth.given.1": "You're going to give them back.",
    "truco.comic.truth.given.alt": "Tiburón puts the tied cards in your hand.",
    "truco.comic.truth.remember.0": "A cup on top of three cards. A back in a doorway.",
    "truco.comic.truth.remember.1": "His teacher is yours.",
    "truco.comic.truth.remember.alt":
      "A memory: the cup on the cards, and Roca in the doorway of the bar.",
    "truco.comic.truth.run.alt": "You run through the empty hall with the cards in your hand.",
    "truco.comic.truth.beret.0": "You run to the door. Roca is gone, and so is the suit bag.",
    "truco.comic.truth.beret.1": "His beret is left on the bench.",
    "truco.comic.truth.beret.alt": "You reach the bench in the corridor. Only the beret is there.",
    "truco.comic.truth.seat.0": "You fly home alone. The beret travels in his seat.",
    "truco.comic.truth.seat.alt": "On the plane, you look at the beret in the next seat.",
    "truco.comic.truth.bus.0": "The same bus as on the first night.",
    "truco.comic.truth.bus.alt": "Alone on the bus at night, with the beret on your knees.",
    "truco.comic.truth.home.0": "Back in the neighbourhood.",
    "truco.comic.truth.home.alt": "In the rain, on the street of the dark club.",
    "truco.comic.truth.door.0": "The club is dark. The door isn't quite shut.",
    "truco.comic.truth.door.alt": "A line of light comes out of the club's door.",
    "truco.comic.truth.glass.alt":
      "Your face against the glass: chairs on the tables and one lamp on.",
    "truco.comic.truth.steps.0": "Somebody came in before you, soaking wet.",
    "truco.comic.truth.steps.alt": "You push the door. There are wet footprints on the floor.",
    "truco.comic.truth.bag.0": "The suit bag is open. And empty.",
    "truco.comic.truth.bag.alt": "The suit bag hangs open and dripping.",
    "truco.comic.truth.wipes.0": "Somebody is wiping the glass of the photo.",
    "truco.comic.truth.wipes.alt":
      "Two hands in black sleeves wipe the club's photo with a cloth. The glare still hides half of the face.",
    "truco.comic.truth.portrait.0": "Without the glare, you can see his face at last.",
    "truco.comic.truth.portrait.1": "He won with three. And he isn't celebrating.",
    "truco.comic.truth.portrait.alt":
      "The photo in the club: Tiburón, very young, holding the cup and looking tired. Under it, 29-3.",
    "truco.comic.truth.shuffle.0": "In the glass, two hands are shuffling a deck.",
    "truco.comic.truth.shuffle.alt":
      "In the glass of the photo you see two hands shuffling. You turn round.",
    "truco.comic.truth.sit.0": "Sit down.",
    "truco.comic.truth.sit.alt":
      "Roca, in a suit, hair combed back, waits at his table. The empty chair is yours.",
    "truco.comic.equals.rain.0": "Last mano, you both say. And then another.",
    "truco.comic.equals.rain.alt": "At night, in the rain, the club's window is the only one lit.",
    "truco.comic.equals.dawn.0": "The rain stops. You are still there.",
    "truco.comic.equals.dawn.alt": "The same window at dawn. The two shadows are still inside.",
    "truco.comic.equals.still.0": "The mate is cold and the deck is worn. Neither gives in.",
    "truco.comic.equals.still.1": "Beside the beret, the four of copas from the first night.",
    "truco.comic.equals.still.alt":
      "You and Roca, face to face at the table, three cards each. It is getting light.",
    "truco.comic.equals.canto.0": "Not even an eyebrow moves.",
    "truco.comic.equals.canto.alt": "Cards against your chest and your face still, you sing truco.",
    "truco.comic.equals.studies.0": "He looks for your lip. Nothing.",
    "truco.comic.equals.studies.1": "**Quiero.**",
    "truco.comic.equals.studies.alt": "Roca studies your face across the table.",
    "truco.comic.equals.ancho.0": "You had it: the ancho de espadas. He nods, just a little.",
    "truco.comic.equals.ancho.alt":
      "Your hand leaves the ancho de espadas on the table. Roca looks at it.",
    "truco.comic.equals.deals.0": "He gathers the cards and deals again.",
    "truco.comic.equals.deals.alt": "Roca's hands slide three cards towards you.",
    "truco.comic.equals.cards.0": "A five and two fours.",
    "truco.comic.equals.cards.1": "You have lived this mano before.",
    "truco.comic.equals.cards.alt":
      "In your hands, the five of copas, the four of espadas and the four of oros.",
    "truco.comic.equals.lip.0": "Your teeth go to your lip on their own.",
    "truco.comic.equals.lip.alt": "You bite your lip.",
    "truco.comic.equals.mirror.0": "And they stop.",
    "truco.comic.equals.mirror.1": "You know this face well: it's his.",
    "truco.comic.equals.mirror.alt": "You put on Roca's face: one eyebrow up, eyes half closed.",
    "truco.comic.equals.bluff.0": "The same face as before. Exactly the same.",
    "truco.comic.equals.bluff.alt":
      "Once more, cards against your chest and your face still, you sing truco.",
    "truco.comic.equals.looks.0": "He looks at your lip. He looks at your hands.",
    "truco.comic.equals.looks.1": "And he remembers the ancho.",
    "truco.comic.equals.looks.alt":
      "In three parts: your still face, your hands with the cards, and the ancho de espadas.",
    "truco.comic.equals.hesitates.0": "He hesitated.",
    "truco.comic.equals.hesitates.alt": "Roca's hand stops in the air, half way.",
    "truco.comic.equals.folds.0": "**No quiero.**",
    "truco.comic.equals.folds.alt": "Roca puts his three cards face down.",
    "truco.comic.equals.four.0": "You don't have to show anything. You turn your card over anyway.",
    "truco.comic.equals.four.1": "Another four.",
    "truco.comic.equals.four.alt":
      "You turn over the four of oros. Roca looks at it, his hands still.",
    "truco.comic.equals.trembles.alt": "Roca's moustache trembles.",
    "truco.comic.equals.laughs.0": "This time you both laugh.",
    "truco.comic.equals.laughs.alt":
      "You and Roca laugh out loud, with the sun coming in at the window.",
    "truco.comic.equals.breaks.0": "Something breaks behind the bar.",
    "truco.comic.equals.breaks.alt":
      "From behind the bar, two heads spy on the table. You both turn round.",
    "truco.comic.equals.spies.0": "You weren't as alone as you thought.",
    "truco.comic.equals.spies.1": "With a four again?",
    "truco.comic.equals.spies.alt":
      "Cantera, Novata, Escribana and Promesera, caught behind the bar, with a broken cup.",
    "truco.comic.equals.around.0":
      "They all come over. You aren't laughing any more: there is something left in your pocket.",
    "truco.comic.equals.around.alt":
      "Everyone stands around the table. You look at Roca, one hand in your pocket.",
    "truco.comic.equals.parcel.0": "Three old cards and a match, tied with a string.",
    "truco.comic.equals.parcel.1": "Tiburón kept them for fifteen years. He never looked at them.",
    "truco.comic.equals.parcel.alt": "You put the little parcel of cards in front of Roca's hands.",
    "truco.comic.equals.turned.0": "He can turn them over. They are his.",
    "truco.comic.equals.turned.1": "The two anchos and the siete de espadas. He couldn't lose.",
    "truco.comic.equals.turned.alt":
      "The ancho de espadas, the ancho de bastos and the siete de espadas, face up. Beside them, the string and the match.",
    "truco.comic.equals.missed.0": "I was winning…",
    "truco.comic.equals.missed.1": "and I missed it.",
    "truco.comic.equals.missed.alt":
      "Roca looks at his cards with wet eyes. Behind him, Promesera covers her mouth.",
    "truco.comic.equals.keeps.0": "The three cards stay on the table.",
    "truco.comic.equals.keeps.1": "The one he keeps is yours.",
    "truco.comic.equals.keeps.alt": "Roca puts your four of oros in the pocket of his jacket.",
    "truco.comic.equals.drop.0": "There is a single drop left in the thermos.",
    "truco.comic.equals.drop.1": "And in his hand, the match of a point that was never scored.",
    "truco.comic.equals.drop.alt":
      "Roca turns the thermos over his mate and looks at the match in his other hand.",
    "truco.comic.equals.walks.0": "They make way for him. Nobody says a word.",
    "truco.comic.equals.walks.alt":
      "From behind, IGNITRO across his jacket, Roca walks to the gas ring holding up the match.",
    "truco.comic.equals.match.0": "Some matches aren't for keeping score.",
    "truco.comic.equals.match.alt": "Roca strikes the match, and the flame lights his face.",
    "truco.comic.equals.gas.alt":
      "One hand opens the gas and the other brings the match to the ring.",
    "truco.comic.equals.ring.0": "The last point of the final heats some water.",
    "truco.comic.equals.ring.alt":
      "The ring catches in a crown of blue flames. The match goes out.",
    "truco.comic.equals.kettle.0": "He's in no hurry. He isn't waiting for anyone any more.",
    "truco.comic.equals.kettle.alt":
      "Roca puts the kettle on the fire, the burnt match in his other hand.",
    "truco.comic.equals.mate.0": "Here. This one is hot.",
    "truco.comic.equals.mate.alt": "From across the bar, Roca hands you a mate.",
    "truco.comic.equals.jacket.0": "Roca looks at the old photo for a long while.",
    "truco.comic.equals.jacket.1": "My best student. That's why he's on the wall.",
    "truco.comic.equals.jacket.2": "But not even he could make me want to play again.",
    "truco.comic.equals.jacket.3": "He looks at you, and takes off the jacket.",
    "truco.comic.equals.jacket.alt":
      "In front of the photo, Roca starts to take off his champion's jacket.",
    "truco.comic.equals.big.0": "And he hangs it on your shoulders.",
    "truco.comic.equals.big.1": "It's too big for you.",
    "truco.comic.equals.big.alt":
      "Wearing Roca's jacket, you look over your shoulder at the IGNITRO on your back.",
    "truco.comic.equals.camera.0": "Hold still! Nobody does.",
    "truco.comic.equals.camera.alt":
      "An old camera fires its flash. Everyone squeezes in around you, laughing.",
    "truco.comic.equals.photos.0": "In the old photo there is a champion, alone.",
    "truco.comic.equals.photos.1": "In the new one you can't tell who won.",
    "truco.comic.equals.photos.alt":
      "Two photos on the wall: Tiburón with the cup, and everybody laughing. The four of copas hangs from the frame.",
    "truco.comic.equals.glass.0":
      "Another night, with the same rain. In the glass, the door opens.",
    "truco.comic.equals.glass.alt":
      "The open door of the club is reflected in the glass of the new photo.",
    "truco.comic.equals.tiburon.0": "Tiburón. No cup, and no umbrella.",
    "truco.comic.equals.tiburon.1": "Roca looks at his student. Fifteen years without meeting.",
    "truco.comic.equals.tiburon.alt":
      "Tiburón, soaked, stands at the door of the full club. Roca looks at him from his table.",
    "truco.comic.equals.chair.alt": "Roca's foot pushes out an empty chair.",
    "truco.comic.equals.hand.0": "Nothing more needs to be said.",
    "truco.comic.equals.hand.alt": "A wet hand takes the back of the chair.",
    "truco.comic.equals.everyone.0": "Nobody used to play with Roca.",
    "truco.comic.equals.everyone.1": "Now there aren't enough chairs.",
    "truco.comic.equals.everyone.2": "He deals. And he is looking at you.",
    "truco.comic.equals.everyone.alt":
      "From the street, through the window: Roca deals at a long table, with everyone around it.",
    "truco.comic.teacher.waits.0":
      "The next night, Roca is already at his table. The chair in front of him is yours.",
    "truco.comic.teacher.waits.1": "Patience.",
    "truco.comic.teacher.waits.alt": "Roca, alone at his table again, waiting for somebody.",
    "truco.comic.opening.alone.alt": "Roca, alone at his table. In front of him, an empty chair.",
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
    "truco.comic.teacher.bluff.alt": "You bite your lip again.",
    "truco.comic.teacher.points.alt":
      "The ancho de espadas is on the table. Roca points at your mouth.",
    "truco.comic.teacher.hours.alt":
      "Hours go by. The club empties, the lamps go out, and you two are still playing.",
    "truco.comic.teacher.coat.alt":
      "Chairs on the tables. Roca gets his coat beside an old photo with a glare over its face. Under it, 29-3.",
    "truco.comic.teacher.photo.alt":
      "You look closely at the photo. Behind you, the girl keeps your four of copas.",
    "truco.comic.teacher.leaves.alt": "Roca holds the door. Three shapes against the rain.",
    "truco.comic.teacher.umbrella.alt":
      "You leave with Roca under one umbrella. The girl runs behind, getting wet.",
    "truco.comic.teacher.street.alt":
      "The corner from above. The umbrella goes away, and she follows it.",
    "truco.class.end": "Done",
    "truco.class.barrial": "The basics",
    "truco.class.provincial": "Partidos to thirty",
    "truco.class.provincial.0":
      "Now we play to thirty. When do you go from the *malas* to the *buenas*?",
    "truco.class.provincial.0.0": "At 10 points",
    "truco.class.provincial.0.1": "At 16 points",
    "truco.class.provincial.0.2": "At 25 points",
    "truco.class.provincial.0.why":
      "The first fifteen points are the *malas*. After that come the *buenas*.",
    "truco.class.provincial.1":
      "We're both in *malas*. What do you get for winning the **falta envido**?",
    "truco.class.provincial.1.0": "The *partido*",
    "truco.class.provincial.1.1": "Three points",
    "truco.class.provincial.1.2": "One point",
    "truco.class.provincial.1.why":
      "The whole *partido*. If either of us is in *buenas*, it's worth the points the leader still needs.",
    "truco.class.provincial.2":
      "You sing **retruco** and I say **quiero**. What is the *mano* worth?",
    "truco.class.provincial.2.0": "Two",
    "truco.class.provincial.2.1": "Three",
    "truco.class.provincial.2.2": "Four",
    "truco.class.provincial.2.why": "Three. And if somebody then sings **vale cuatro**, four.",
    "truco.class.provincial.3": "A **truco** was accepted. Who can sing **retruco**?",
    "truco.class.provincial.3.0": "Whoever said **quiero**",
    "truco.class.provincial.3.1": "Whoever sang it",
    "truco.class.provincial.3.2": "Anybody",
    "truco.class.provincial.3.why":
      "Whoever said **quiero**. You can save it for later in the *mano*.",
    "truco.class.nacional": "Each province's truco",
    "truco.class.nacional.0":
      "In Córdoba and Mar del Plata, they play with *flor*. Which of these hands is a *flor*?",
    "truco.class.nacional.0.why":
      "Three cards of the same suit. It's worth three points and cancels the **envido**.",
    "truco.class.nacional.1": "In Mendoza, what do you get for winning the **falta envido**?",
    "truco.class.nacional.1.0": "Two points",
    "truco.class.nacional.1.1": "What the other player needs",
    "truco.class.nacional.1.2": "The *partido*",
    "truco.class.nacional.1.why":
      "Always the *partido*, even in *buenas*. Think before you say **quiero**.",
    "truco.class.nacional.2":
      "In Tucumán, **envido** and **real envido** are sung, and then accepted. What are they worth?",
    "truco.class.nacional.2.0": "Three",
    "truco.class.nacional.2.1": "Five",
    "truco.class.nacional.2.2": "Ten",
    "truco.class.nacional.2.why":
      "Three. *Cantos* don't add up there: only the highest one counts.",
    "truco.class.nacional.3":
      "In Mar del Plata, you go to the *mazo* without playing a card. What does it cost you?",
    "truco.class.nacional.3.0": "One point",
    "truco.class.nacional.3.1": "Two points",
    "truco.class.nacional.3.why": "Two. There, play at least one card before you leave.",
    "truco.class.mundial": "Against the best",
    "truco.class.mundial.0":
      "If you only sing **truco** with good cards, what does a good rival do?",
    "truco.class.mundial.0.0": "Always says **quiero**",
    "truco.class.mundial.0.1": "Says **no quiero**",
    "truco.class.mundial.0.why":
      "They say **no quiero**, and you only win one point at a time. Now and then, sing with nothing.",
    "truco.class.mundial.1":
      "Your rival needs one point, and your cards are bad. Do you go to the *mazo*?",
    "truco.class.mundial.1.0": "No, I play on",
    "truco.class.mundial.1.1": "Yes, I leave",
    "truco.class.mundial.1.why":
      "Leaving gives them the *partido*. You have nothing to lose, so sing.",
    "truco.class.mundial.2":
      "You're winning 28 to 10, and your rival sings **truco**. When do you accept?",
    "truco.class.mundial.2.0": "With good cards",
    "truco.class.mundial.2.1": "Always",
    "truco.class.mundial.2.why": "With good cards. Whoever is winning doesn't need to take risks.",
    "truco.lesson.title": "The partido with Roca",
    "truco.lesson.invite": "Again. This time to fifteen, and I'm watching you.",
    "truco.lesson.skip": "I know how to play",
    "truco.lesson.right": "That's right.",
    "truco.lesson.wrong": "No.",
    "truco.lesson.1.start.0": "We're playing to fifteen. First, a question.",
    "truco.lesson.1.start.1": "Which of these cards wins?",
    "truco.lesson.1.start.1.why": "The 3. Here, the number doesn't decide: a 3 beats a king.",
    "truco.lesson.1.lost.0": "The *ancho de espadas*. No card beats it. Remember that.",
    "truco.lesson.2.start.0": "To win the *mano*, you win two *rondas* out of three.",
    "truco.lesson.2.start.1": "If we tie the first *ronda*, who wins the *mano*?",
    "truco.lesson.2.start.1.0": "Whoever wins the second",
    "truco.lesson.2.start.1.1": "Whoever dealt",
    "truco.lesson.2.start.1.2": "Nobody",
    "truco.lesson.2.start.1.why":
      "The second *ronda* decides. A tie like that is called a *parda*.",
    "truco.lesson.2.won.0": "You tied with the 3 and saved the 2. Good.",
    "truco.lesson.2.lost.0":
      "You could have tied my 3 with yours, and then won the second *ronda*.",
    "truco.lesson.3.start.0": "With which of these hands do you sing **envido**?",
    "truco.lesson.3.start.0.why":
      "The one with two *copas*. You play the **envido** with two cards of the same suit.",
    "truco.lesson.3.start.1": "You have two *oros*, so you can sing **envido**.",
    "truco.lesson.3.envido.0":
      "You won the **envido**. Those points are yours even if you lose the *mano*.",
    "truco.lesson.3.refused.0":
      "You said **no quiero**, so I get one point. With two cards of the same suit, it's better to accept.",
    "truco.lesson.4.start.0": "Now I'm the *mano*, so I play first.",
    "truco.lesson.4.start.1": "If we tie in the **envido**, who wins?",
    "truco.lesson.4.start.1.0": "Whoever sang it",
    "truco.lesson.4.start.1.1": "The *mano*",
    "truco.lesson.4.start.1.2": "Nobody",
    "truco.lesson.4.start.1.why": "The *mano* wins. That's whoever plays first.",
    "truco.lesson.4.envido.0": "We tied. I win because I'm the *mano*.",
    "truco.lesson.4.refused.0": "You said **no quiero**, so I get one point.",
    "truco.lesson.5.start.0":
      "If nobody sings, a *mano* is worth one point. What if you sing **truco** and I say **quiero**?",
    "truco.lesson.5.start.0.0": "One",
    "truco.lesson.5.start.0.1": "Two",
    "truco.lesson.5.start.0.2": "Three",
    "truco.lesson.5.start.0.why": "It's worth two. If you have good cards, sing it.",
    "truco.lesson.5.start.1":
      "You have the *ancho de bastos*. Only the *ancho de espadas* beats it.",
    "truco.lesson.5.sung.0": "Well sung. That's two points.",
    "truco.lesson.5.won.0": "You won one point. With a **truco**, it would have been two.",
    "truco.lesson.6.truco.0": "I lost the first *ronda*. **Truco.**",
    "truco.lesson.6.truco.1":
      "If I sing **truco** and you say **no quiero**, how many points do I get?",
    "truco.lesson.6.truco.1.0": "One",
    "truco.lesson.6.truco.1.1": "Two",
    "truco.lesson.6.truco.1.2": "None",
    "truco.lesson.6.truco.1.why":
      "I get one. If you say **quiero**, we play for two. If you sing **retruco**, we play for three.",
    "truco.lesson.6.paid.0": "I lost the first *ronda*, but I won the other two.",
    "truco.lesson.6.left.0": "One point for me, and you never saw my cards.",
    "truco.lesson.7.start.0": "With which of these hands do you go to the *mazo*?",
    "truco.lesson.7.start.0.why":
      "The one with the 4. It nearly always loses. Leaving costs one point; losing a **truco** costs two.",
    "truco.lesson.7.paid.0": "That cost you more than going to the *mazo*.",
    "truco.lesson.7.left.0":
      "You lost one point. It could have been two. Knowing when to leave is part of the game.",
    "truco.lesson.8.truco.0":
      "Roca sang **truco**, and nobody has sung **envido**. Can you still sing it?",
    "truco.lesson.8.truco.0.0": "No, it's too late",
    "truco.lesson.8.truco.0.1": "Yes, before answering",
    "truco.lesson.8.truco.0.why":
      "The **envido** goes first. Sing it, and then answer the **truco**.",
    "truco.lesson.8.envido.0": "You won the **envido**. Now answer my **truco**.",
    "truco.lesson.8.hurried.0": "Too fast. You could have sung **envido** before answering.",
    "truco.lesson.9.start.0": "That's all I'll teach you for now. Let's play.",
    "truco.lesson.9.lost.0": "Patience.",
    "truco.lesson.last": "A 5 and two 4s. Again.",
    "truco.story.title": "Story",
    "truco.story.hint":
      "From the neighbourhood league to the World Cup, with Roca as your teacher.",
    "truco.story.goOn": "Go on with the story",
    "truco.story.opened": "New rival in Local game: {bots}.",
    "truco.story.opensLocal": "It opens after you play with Roca.",
    "truco.story.final": "The last partido",
    "truco.story.final.roca":
      "Tiburón was the best student I ever had. I was beating him in that final, 29 to 3, and I left: not even he could make me enjoy truco again. With you, I do. Sit down.",
    "truco.story.finalWon": "You beat the true champion.",
    "truco.story.seminar": "The doctorate in truco is open.",
    "truco.story.start.title": "Who are you?",
    "truco.story.start.go": "Start",
    "truco.story.barrial": "Neighbourhood league",
    "truco.story.provincial": "Provincial league",
    "truco.story.nacional": "National league",
    "truco.story.mundial": "World Cup",
    "truco.story.barrial.roca":
      "Nobody gives anything away in this neighbourhood, and neither do I. You'll meet each rival twice: whoever beats you owes you a rematch. Only first place moves up, and if there's a tie, the points count. Watch their faces: when they're nervous, a *seña* slips out. Come on, the mate's getting cold.",
    "truco.story.provincial.roca":
      "You won in the neighbourhood. Good. Don't let it go to your head. In the province, we play to thirty: there's time to come back, and time to get careless too. You'll meet each rival twice, and the second time, they'll know you. *Señas* slip out here too, but don't believe them all. Wrap up warm: it gets cold on the road.",
    "truco.story.nacional.roca":
      "Every province has its own truco, and away from home, you play the way your host does. You have to win three *partidos* against each rival. If you lose the first, learn. If you lose the second, learn faster. Of the *señas* you see, believe half. I'll bring the thermos.",
    "truco.story.mundial.roca":
      "I have almost nothing left to teach you. Don't get emotional: I said almost. The masters of truco are here. You'll meet each of them twice, and every *partido* has its own rules: listen to them before you sit down. If one of these players lets a *seña* slip, it didn't slip. If you finish first, Tiburón is waiting for you: he's been champion for fifteen years, and nobody disputes it. And watch that lip.",
    "truco.story.leagues": "The leagues",
    "truco.story.barrial.area": "Local",
    "truco.story.provincial.area": "Province",
    "truco.story.nacional.area": "Country",
    "truco.story.mundial.area": "World",
    "truco.story.map": "Map: {league}",
    "truco.story.map.won": "you won",
    "truco.story.map.lost": "you lost",
    "truco.story.travelling": "On the way to",
    "truco.story.resting": "Starts in",
    "truco.lesson.dealing": "Roca is dealing…",
    "truco.story.invite.hello":
      "I'm Roca. I've been teaching truco at this club for years, and I saw you play.",
    "truco.story.invite.potential":
      "You have potential. You lack experience, but that comes with playing.",
    "truco.story.invite.ask": "There's an open tournament in the neighbourhood. Are you in?",
    "truco.story.invite.askAgain": "You can still join the neighbourhood tournament. Are you in?",
    "truco.story.invite.yes": "¡Quiero!",
    "truco.story.invite.no": "No quiero",
    "truco.story.invite.format.0":
      "There are {rivals} rivals, and you'll meet each of them twice. Whoever beats you owes you a rematch.",
    "truco.story.invite.format.1":
      "Only first place moves up. If that's not you, you start again. I'm in no hurry.",
    "truco.story.invite.format.2":
      "If there's a tie, the points count. Losing by one isn't the same as losing by ten.",
    "truco.story.invite.format.3":
      "And watch their faces. When they get nervous, a *seña* slips out, and nobody around here can lie with their face.",
    "truco.story.invite.okay":
      "That's all right. In the meantime, play {name} one on one, or come to my classes.",
    "truco.story.invite.friendly": "Play {name}",
    "truco.story.invite.classes": "Roca's classes",
    "truco.story.practice": "Practise with {name}",
    "truco.story.invite.changed": "Actually, ¡quiero!",
    "truco.story.invite.leave": "Back to truco",
    "truco.story.invite.title": "Roca invites you",
    "truco.story.arrive": "Arrive now",
    "truco.story.startNow": "Start now",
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
    "truco.story.series": "Series against {name}",
    "truco.story.seriesText":
      "You finished first, and {name} is waiting at the table. Whoever wins {need} partidos is the champion of the world.",
    "truco.story.seriesWon": "You won the series against {name}, {mine} to {theirs}.",
    "truco.story.seriesLost": "{name} won the series {theirs} to {mine}. You can ask for another.",
    "truco.story.seriesAgain": "Play another series",
  },
});
export default messages;

declare global {
  interface GameMessages extends Keys<typeof messages> {}
}
