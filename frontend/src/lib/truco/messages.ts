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
    "truco.comic.opening.accepts": "¡QUIERO!",
    "truco.comic.opening.loses": "22 a 0",
    "truco.comic.opening.loses_more": "29 a 0",
    "truco.comic.opening.truco": "¡TRUCO!",
    "truco.comic.teacher.truco": "¡TRUCO!",
    "truco.comic.opening.laughs": "¡Ja, ja, ja!",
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
    "truco.comic.country.canto": "¡TRUCO!",
    "truco.comic.country.whisper": "truco",
    "truco.comic.country.accepts": "Quiero.",
    "truco.comic.country.platform.0":
      "El Provincial ya es tuyo. El Nacional queda lejos, y el tren no espera.",
    "truco.comic.country.platform.1": "¡Cuidado con la funda!",
    "truco.comic.country.platform.alt":
      "De noche, desde un tren que ya sale, ayudás a Roca a subir. Él abraza una funda larga.",
    "truco.comic.country.train.0":
      "Rumbo al Nacional: cinco lugares, y en cada uno el truco es otro.",
    "truco.comic.country.train.alt":
      "Un tren con las ventanas encendidas cruza la llanura, al pie de montañas nevadas.",
    "truco.comic.country.map.0": "Montaña, azúcar, sierras, mar y nieve.",
    "truco.comic.country.map.1": "En cada lugar vas a jugar vos. Yo miro.",
    "truco.comic.country.map.alt":
      "Un mapa con dibujos, unidos por una fila de fósforos. La mano de Roca pone el último.",
    "truco.comic.country.dawn.0": "Cuando te despertás, afuera ya es Mendoza.",
    "truco.comic.country.dawn.alt":
      "Por la ventanilla del tren amanece sobre los viñedos y los picos nevados.",
    "truco.comic.country.mendoza.0": "Mendoza. Una mesa de cajones, en plena cosecha.",
    "truco.comic.country.mendoza.1": "Antes de cada carta, lo mirás a Roca.",
    "truco.comic.country.mendoza.2": "Están ricas, las uvas.",
    "truco.comic.country.mendoza.alt":
      "En un viñedo jugás con unos cosechadores, y buscás a Roca con la mirada. Él come uvas.",
    "truco.comic.country.truck.0": "Atrás quedan las viñas. De a poco, todo es caña de azúcar.",
    "truco.comic.country.truck.alt":
      "Vos y Roca viajan en la caja de un camión, entre cajones de uvas.",
    "truco.comic.country.tucuman.0": "Tucumán. Es la hora de la siesta, así que se canta bajito.",
    "truco.comic.country.tucuman.1": "Espiás a Roca. Duerme con un solo ojo.",
    "truco.comic.country.tucuman.alt":
      "En un patio todos duermen la siesta. Cantás truco en voz baja y mirás a Roca de reojo.",
    "truco.comic.country.tiptoe.0":
      "Acá, ganar es fácil. Lo difícil es irse sin despertar a nadie.",
    "truco.comic.country.tiptoe.alt":
      "Te vas en puntas de pie, con las zapatillas en la mano. Roca te abre el portón.",
    "truco.comic.country.cordoba.0": "Córdoba. Te cuentan chistes para que no pienses.",
    "truco.comic.country.cordoba.1": "Pero hay uno que no se ríe. Ese tiene cartas.",
    "truco.comic.country.cordoba.2": "Esta vez no lo mirás a Roca.",
    "truco.comic.country.cordoba.alt":
      "En una mesa en la vereda todos se ríen a carcajadas. Vos mirás al único que está serio.",
    "truco.comic.country.sea.0":
      "Las sierras se van achicando, hasta que no queda ninguna. Queda el mar.",
    "truco.comic.country.sea.alt":
      "En el micro mirás el mar con la nariz contra el vidrio. Roca duerme al lado.",
    "truco.comic.country.wind.0": "Mar del Plata. Con este viento, cada carta lleva su piedra.",
    "truco.comic.country.wind.1": "Traje churros. ¿Empezamos?",
    "truco.comic.country.wind.2": "Ya ganaste.",
    "truco.comic.country.wind.alt":
      "En la rambla festejás con los brazos en alto. Roca llega con una bolsa de churros, sorprendido.",
    "truco.comic.country.south.0": "Y después, el sur.",
    "truco.comic.country.south.alt":
      "Un micro va por la ruta en tres paisajes: la playa, la estepa y la nieve.",
    "truco.comic.country.snow.0":
      "La última parada antes del Nacional. No hay otra luz en kilómetros.",
    "truco.comic.country.snow.alt":
      "De noche, en la nieve, vos y Roca llegan a una casita roja con un farol encendido.",
    "truco.comic.country.window.alt":
      "Por una ventana con escarcha se ve un bar vacío, con una estufa y un televisor prendido.",
    "truco.comic.country.bar.0": "Una noche larga, un mazo y nieve. Esta vez jugás contra él.",
    "truco.comic.country.bar.1": "En la tele, un hombre levanta una copa. No sonríe.",
    "truco.comic.country.bar.2": "«Ese sí que es campeón», dice el del bar.",
    "truco.comic.country.bar.alt":
      "Vos y Roca juegan a las cartas en un bar. En el televisor, Tiburón sostiene una copa.",
    "truco.comic.country.still.0": "La mano de Roca se queda en el aire.",
    "truco.comic.country.still.alt":
      "Roca mira para arriba, hacia el televisor, con una mano quieta sobre la mesa.",
    "truco.comic.country.truco.0": "Dudó. Lo ves sin que nadie te lo diga al oído.",
    "truco.comic.country.truco.alt":
      "Te levantás de la silla y le gritás truco a Roca, con tus cartas en la mano.",
    "truco.comic.country.answer.0": "Roca abre la boca para contestarte.",
    "truco.comic.country.answer.1": "No le sale nada.",
    "truco.comic.country.answer.alt":
      "La cara de Roca, muy triste, mitad roja por la estufa y mitad azul por el televisor.",
    "truco.comic.country.facedown.0": "Deja las tres cartas boca abajo, al lado del mate.",
    "truco.comic.country.facedown.1": "Me voy a dormir.",
    "truco.comic.country.facedown.alt":
      "Desde arriba, la mano de Roca deja tres cartas boca abajo en la mesa.",
    "truco.comic.country.walks.0": "Nunca lo viste dejar una mano por la mitad.",
    "truco.comic.country.walks.alt":
      "Roca se va entre las mesas vacías. Frente a vos quedan sus cartas y su mate.",
    "truco.comic.country.doorway.0": "En la puerta, se detiene. Parece que va a decir algo.",
    "truco.comic.country.doorway.1": "No lo dice.",
    "truco.comic.country.doorway.alt":
      "La silueta de Roca, de espaldas, en una puerta muy iluminada.",
    "truco.comic.country.cup.0": "El del bar se durmió. Sus cartas están ahí, y nadie te ve.",
    "truco.comic.country.cup.1": "Les ponés una taza encima.",
    "truco.comic.country.cup.alt": "Ponés una taza dada vuelta sobre las tres cartas de Roca.",
    "truco.comic.country.lamp.alt":
      "Por la ventana, de noche: una sola lámpara prendida, y vos con la cabeza sobre la mesa.",
    "truco.comic.country.morning.0": "A la mañana, la taza sigue en su lugar.",
    "truco.comic.country.morning.alt":
      "Dormís sobre la mesa. Delante de vos, la taza sigue tapando las cartas.",
    "truco.comic.country.coffee.0": "Roca vuelve con dos cafés. El primero es para vos.",
    "truco.comic.country.coffee.alt":
      "De mañana, Roca te sirve un café. En la mesa, la taza sigue sobre las cartas.",
    "truco.comic.country.asks.0": "¿No las miraste?",
    "truco.comic.country.asks.1": "Le decís que no con la cabeza.",
    "truco.comic.country.asks.alt": "Roca te mira, sorprendido, y vos le sonreís.",
    "truco.comic.country.quiero.0": "Roca levanta sus cartas. Anoche le quedó algo sin contestar.",
    "truco.comic.country.quiero.alt": "Vos y Roca, con las cartas en la mano, se miran y se ríen.",
    "truco.comic.country.footprints.0": "Nadie pregunta quién ganó.",
    "truco.comic.country.footprints.1": "Abrigate.",
    "truco.comic.country.footprints.alt":
      "Vos y Roca se alejan por la nieve, y sus huellas van una al lado de la otra.",
    "truco.comic.country.theatre.0":
      "El Nacional. Llegó gente de todas partes, cada una con su truco.",
    "truco.comic.country.theatre.alt":
      "De noche, una multitud sube las escaleras de un gran teatro.",
    "truco.comic.country.rivals.0": "Chispa, Penumbra, Timbera, Cometa y Barracuda.",
    "truco.comic.country.rivals.1": "Cada lugar, su truco.",
    "truco.comic.country.rivals.alt":
      "Los cinco rivales en el escenario de un teatro, bajo un cartel que dice Ignitro.",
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
    "truco.lesson.title": "El partido con Roca",
    "truco.lesson.invite": "Otra. A quince. Pero ahora te miro.",
    "truco.lesson.skip": "Ya sé jugar",
    "truco.lesson.1.start.0": "A quince.",
    "truco.lesson.1.start.1": "Olvidate de los números. Acá el rey no manda.",
    "truco.lesson.1.lost.0": "El ancho de espadas. No hay otra más alta. Acordate de esa carta.",
    "truco.lesson.2.start.0":
      "Se gana con dos de tres. Y si empatamos la primera, decide la segunda.",
    "truco.lesson.2.won.0": "Empataste con el tres y guardaste el dos. Bien.",
    "truco.lesson.2.lost.0": "Mi tres se podía empatar. Mirá la primera: es la que más pesa.",
    "truco.lesson.3.start.0":
      "Dos del mismo palo: veinte, más lo que valen. Las figuras valen cero. Contá.",
    "truco.lesson.3.start.1": "Un seis y un dos de oros. Veintiocho.",
    "truco.lesson.3.envido.0":
      "Veintiocho son buenas. Eso ya es tuyo, pase lo que pase con las cartas.",
    "truco.lesson.3.refused.0": "Nunca digas que no sin contar.",
    "truco.lesson.4.start.0": "Ahora la mano soy yo.",
    "truco.lesson.4.envido.0": "Veintisiete los dos. A igual tanto, gana el mano.",
    "truco.lesson.4.refused.0": "Uno para mí. El miedo también se paga.",
    "truco.lesson.5.start.0": "Una mano callada vale uno. Cantada, dos. Si la tenés, cantá.",
    "truco.lesson.5.start.1": "El ancho de bastos. Una sola carta le gana.",
    "truco.lesson.5.sung.0": "Bien cantado. Dos tantos.",
    "truco.lesson.5.won.0": "Ganaste uno. Podían ser dos.",
    "truco.lesson.6.truco.0": "Perdí la primera. Truco.",
    "truco.lesson.6.truco.1": "Podés querer, no querer, o subirlo.",
    "truco.lesson.6.paid.0": "El que pierde la primera no perdió nada.",
    "truco.lesson.6.left.0": "Uno para mí. Y vos te quedás con la duda.",
    "truco.lesson.7.start.0": "No todas las manos se juegan. Algunas se pierden barato.",
    "truco.lesson.7.paid.0": "Con orgullo no se gana una mano.",
    "truco.lesson.7.left.0": "Perdiste uno. Podían ser dos. Eso también es jugar.",
    "truco.lesson.8.truco.0": "Todavía no contestaste. Y el envido va primero.",
    "truco.lesson.8.envido.0": "Treinta. Bien. Ahora contestame el truco.",
    "truco.lesson.8.hurried.0": "Te apuraste. El envido iba primero.",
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
      "La final del mundo la iba ganando yo, 29 a 3, y me fui porque me aburría. Con vos no me aburro. Sentate.",
    "truco.story.finalWon": "Le ganaste al verdadero campeón.",
    "truco.story.start.title": "¿Quién sos?",
    "truco.story.start.go": "Empezar",
    "truco.story.barrial": "Liga barrial",
    "truco.story.provincial": "Liga provincial",
    "truco.story.nacional": "Liga nacional",
    "truco.story.mundial": "Mundial",
    "truco.story.format": "{rivals} rivales, ida y vuelta, a {target}",
    "truco.story.formatBest": "{rivals} rivales, al mejor de {best} a {target}",
    "truco.story.barrial.roca":
      "Cuatro ligas, y en todas solo el primero pasa a la siguiente. Jugás dos veces contra cada uno: ida y vuelta. Un partido perdido no se vuelve a jugar; la liga sí, las veces que quieras. Si hay empate pasa el de mejor diferencia de tantos, así que peleá hasta los partidos perdidos.",
    "truco.story.provincial.roca":
      "Ahora es a 30, con malas y buenas: da tiempo para remontar un partido, y también para perderlo.",
    "truco.story.nacional.roca":
      "En cada provincia se juega distinto, y contra cada rival se juega como en la suya. Es al mejor de cinco: el primero puede ser para aprender.",
    "truco.story.mundial.roca":
      "Los ocho mejores que hay, ida y vuelta, y en cada partido te toca una versión de truco al azar. Si salís primero, te queda Tiburón: una serie contra el campeón.",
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
      "Son {rivals} rivales, y jugás dos veces contra cada uno, a {target}: ida y vuelta.",
    "truco.story.invite.format.1":
      "Pasa solo el primero. Un partido no se repite; la liga sí, las veces que quieras.",
    "truco.story.invite.format.2":
      "Si empatan, pasa el de mejor diferencia de tantos. Cada punto cuenta.",
    "truco.story.invite.okay":
      "Está bien. Mientras tanto, jugá un mano a mano con {name} o vení a mis clases.",
    "truco.story.invite.friendly": "Jugar con {name}",
    "truco.story.invite.classes": "Clases de Roca",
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
    "truco.comic.mute": "Mute",
    "truco.comic.end": "Let's play",
    "truco.comic.opening.accepts": "¡QUIERO!",
    "truco.comic.opening.loses": "22 to 0",
    "truco.comic.opening.loses_more": "29 to 0",
    "truco.comic.opening.truco": "¡TRUCO!",
    "truco.comic.teacher.truco": "¡TRUCO!",
    "truco.comic.opening.laughs": "Ha, ha, ha!",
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
    "truco.comic.opening.folds.1": "No quiero.",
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
    "truco.comic.teacher.points.0": "Quiero.",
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
    "truco.comic.road.choripan.1": "Good choripán, this.",
    "truco.comic.road.choripan.alt":
      "Roca eats a choripán, and you look at him from the corner of your eye.",
    "truco.comic.road.bell.0": "The bell. The questions will have to wait.",
    "truco.comic.road.bell.alt": "A hand rings a bell, and everybody gets up from the table.",
    "truco.comic.road.rivals.0": "Payador, Baqueano, Escribana and Promesera.",
    "truco.comic.road.rivals.1": "Now, to thirty.",
    "truco.comic.road.rivals.alt": "The four rivals, behind a table with green felt.",
    "truco.comic.country.canto": "¡TRUCO!",
    "truco.comic.country.whisper": "truco",
    "truco.comic.country.accepts": "Quiero.",
    "truco.comic.country.platform.0":
      "The Provincial is yours. The Nacional is far away, and the train won't wait.",
    "truco.comic.country.platform.1": "Careful with the bag!",
    "truco.comic.country.platform.alt":
      "At night, from a train that is already leaving, you pull Roca on board. He hugs a long suit bag.",
    "truco.comic.country.train.0":
      "On the way to the Nacional: five places, and in each one truco is a different game.",
    "truco.comic.country.train.alt":
      "A train with its windows lit crosses the plain, under mountains with snow.",
    "truco.comic.country.map.0": "Mountains, sugar, hills, sea and snow.",
    "truco.comic.country.map.1": "In each place, you play. I'll watch.",
    "truco.comic.country.map.alt":
      "A map with drawings, joined by a row of matches. Roca's hand lays the last one.",
    "truco.comic.country.dawn.0": "When you wake up, it's already Mendoza outside.",
    "truco.comic.country.dawn.alt":
      "Through the train's window, dawn over the vineyards and the snowy peaks.",
    "truco.comic.country.mendoza.0":
      "Mendoza. A table made of crates, in the middle of the harvest.",
    "truco.comic.country.mendoza.1": "Before each card, you look at Roca.",
    "truco.comic.country.mendoza.2": "Good grapes, these.",
    "truco.comic.country.mendoza.alt":
      "In a vineyard you play with some grape pickers, and look over at Roca. He is eating grapes.",
    "truco.comic.country.truck.0":
      "The vines stay behind. Little by little, everything is sugar cane.",
    "truco.comic.country.truck.alt":
      "You and Roca ride on the back of a truck, among crates of grapes.",
    "truco.comic.country.tucuman.0": "Tucumán. It's siesta time, so you sing it very quietly.",
    "truco.comic.country.tucuman.1": "You peek at Roca. He sleeps with one eye only.",
    "truco.comic.country.tucuman.alt":
      "In a yard, everybody is asleep. You sing truco in a whisper and peek at Roca.",
    "truco.comic.country.tiptoe.0":
      "Winning is easy here. The hard part is leaving without waking anybody.",
    "truco.comic.country.tiptoe.alt":
      "You leave on tiptoe with your shoes in your hand. Roca holds the gate open.",
    "truco.comic.country.cordoba.0": "Córdoba. They tell you jokes so that you can't think.",
    "truco.comic.country.cordoba.1": "But one of them isn't laughing. That one has cards.",
    "truco.comic.country.cordoba.2": "This time, you don't look at Roca.",
    "truco.comic.country.cordoba.alt":
      "At a table in the street everybody roars with laughter. You watch the only one who doesn't.",
    "truco.comic.country.sea.0":
      "The hills get smaller and smaller, until there are none left. Only the sea.",
    "truco.comic.country.sea.alt":
      "On the bus you look at the sea with your nose against the glass. Roca sleeps beside you.",
    "truco.comic.country.wind.0": "Mar del Plata. In this wind, every card has its stone.",
    "truco.comic.country.wind.1": "I've brought churros. Shall we start?",
    "truco.comic.country.wind.2": "You've already won.",
    "truco.comic.country.wind.alt":
      "On the promenade you celebrate with your arms up. Roca arrives with a bag of churros, surprised.",
    "truco.comic.country.south.0": "And then, the south.",
    "truco.comic.country.south.alt":
      "A bus on the road in three landscapes: the beach, the steppe and the snow.",
    "truco.comic.country.snow.0":
      "The last stop before the Nacional. There's no other light for miles.",
    "truco.comic.country.snow.alt":
      "At night, in the snow, you and Roca reach a small red house with a lamp lit.",
    "truco.comic.country.window.alt":
      "Through a frosted window, an empty bar with a stove and a television on.",
    "truco.comic.country.bar.0": "A long night, a deck and snow. This time you play against him.",
    "truco.comic.country.bar.1": "On the television, a man holds up a cup. He isn't smiling.",
    "truco.comic.country.bar.2": "“Now that's a champion,” says the man at the bar.",
    "truco.comic.country.bar.alt":
      "You and Roca play cards in a bar. On the television, Tiburón holds a cup.",
    "truco.comic.country.still.0": "Roca's hand stays in the air.",
    "truco.comic.country.still.alt":
      "Roca looks up, towards the television, with one hand still over the table.",
    "truco.comic.country.truco.0": "He hesitated. You see it, with nobody whispering in your ear.",
    "truco.comic.country.truco.alt":
      "You rise from your chair and shout truco at Roca, your cards in your hand.",
    "truco.comic.country.answer.0": "Roca opens his mouth to answer you.",
    "truco.comic.country.answer.1": "Nothing comes out.",
    "truco.comic.country.answer.alt":
      "Roca's face, very sad, half red from the stove and half blue from the television.",
    "truco.comic.country.facedown.0": "He leaves his three cards face down, beside the mate.",
    "truco.comic.country.facedown.1": "I'm going to bed.",
    "truco.comic.country.facedown.alt":
      "From above, Roca's hand leaves three cards face down on the table.",
    "truco.comic.country.walks.0": "You've never seen him leave a mano halfway.",
    "truco.comic.country.walks.alt":
      "Roca walks away between the empty tables. In front of you are his cards and his mate.",
    "truco.comic.country.doorway.0": "At the door, he stops. He seems about to say something.",
    "truco.comic.country.doorway.1": "He doesn't.",
    "truco.comic.country.doorway.alt": "Roca's silhouette, from behind, in a very bright doorway.",
    "truco.comic.country.cup.0":
      "The man at the bar is asleep. Roca's cards are right there, and nobody can see you.",
    "truco.comic.country.cup.1": "You put a cup on top of them.",
    "truco.comic.country.cup.alt": "You put a cup upside down on Roca's three cards.",
    "truco.comic.country.lamp.alt":
      "Through the window, at night: only one lamp on, and you with your head on the table.",
    "truco.comic.country.morning.0": "In the morning, the cup is where it was.",
    "truco.comic.country.morning.alt":
      "You sleep at the table. In front of you, the cup still covers the cards.",
    "truco.comic.country.coffee.0": "Roca comes back with two coffees. The first one is for you.",
    "truco.comic.country.coffee.alt":
      "In the morning, Roca serves you a coffee. On the table, the cup still covers the cards.",
    "truco.comic.country.asks.0": "You didn't look?",
    "truco.comic.country.asks.1": "You shake your head.",
    "truco.comic.country.asks.alt": "Roca looks at you, surprised, and you smile at him.",
    "truco.comic.country.quiero.0":
      "Roca picks up his cards. Last night he left something unanswered.",
    "truco.comic.country.quiero.alt": "You and Roca, cards in hand, look at each other and laugh.",
    "truco.comic.country.footprints.0": "Nobody asks who won.",
    "truco.comic.country.footprints.1": "Wrap up warm.",
    "truco.comic.country.footprints.alt":
      "You and Roca walk away through the snow, your footprints side by side.",
    "truco.comic.country.theatre.0":
      "The Nacional. People have come from everywhere, each with their own truco.",
    "truco.comic.country.theatre.alt": "At night, a crowd goes up the steps of a grand theatre.",
    "truco.comic.country.rivals.0": "Chispa, Penumbra, Timbera, Cometa and Barracuda.",
    "truco.comic.country.rivals.1": "Every place has its truco.",
    "truco.comic.country.rivals.alt":
      "The five rivals on the stage of a theatre, under a sign that says Ignitro.",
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
    "truco.lesson.title": "The partido with Roca",
    "truco.lesson.invite": "Another one. To fifteen. But now I'm watching you.",
    "truco.lesson.skip": "I can play already",
    "truco.lesson.1.start.0": "To fifteen.",
    "truco.lesson.1.start.1": "Forget the numbers. The king doesn't rule here.",
    "truco.lesson.1.lost.0": "The ancho de espadas. Nothing beats it. Remember that card.",
    "truco.lesson.2.start.0": "Two out of three wins. And if we tie the first, the second decides.",
    "truco.lesson.2.won.0": "You tied with the 3 and kept the 2. Good.",
    "truco.lesson.2.lost.0":
      "My 3 could be tied. Watch the first ronda: it's the one that counts most.",
    "truco.lesson.3.start.0":
      "Two of the same suit: twenty, plus what they're worth. Figures are worth zero. Count.",
    "truco.lesson.3.start.1": "A 6 and a 2 of oros. Twenty-eight.",
    "truco.lesson.3.envido.0":
      "Twenty-eight is good. That's yours now, whatever happens with the cards.",
    "truco.lesson.3.refused.0": "Never say no without counting.",
    "truco.lesson.4.start.0": "Now I'm the mano.",
    "truco.lesson.4.envido.0": "Twenty-seven each. When it's a tie, the mano wins.",
    "truco.lesson.4.refused.0": "One for me. Fear costs points too.",
    "truco.lesson.5.start.0": "A quiet mano is worth one. With truco, two. If you have it, sing.",
    "truco.lesson.5.start.1": "The ancho de bastos. Only one card beats it.",
    "truco.lesson.5.sung.0": "Well sung. Two points.",
    "truco.lesson.5.won.0": "You won one. It could have been two.",
    "truco.lesson.6.truco.0": "I lost the first one. Truco.",
    "truco.lesson.6.truco.1": "You can say quiero, no quiero, or raise it.",
    "truco.lesson.6.paid.0": "Losing the first one isn't losing.",
    "truco.lesson.6.left.0": "One for me. And you'll never know.",
    "truco.lesson.7.start.0": "Not every mano is worth playing. Some you lose cheaply.",
    "truco.lesson.7.paid.0": "Pride never won a mano.",
    "truco.lesson.7.left.0": "You lost one. It could have been two. That's playing too.",
    "truco.lesson.8.truco.0": "You haven't answered yet. And the envido goes first.",
    "truco.lesson.8.envido.0": "Thirty. Good. Now answer my truco.",
    "truco.lesson.8.hurried.0": "Too fast. The envido went first.",
    "truco.lesson.9.start.0": "That's all I'll teach you. Now we play.",
    "truco.lesson.9.lost.0": "Patience.",
    "truco.lesson.last": "A five and two fours. Again.",
    "truco.story.title": "Story",
    "truco.story.hint":
      "From the neighbourhood league to the World Cup, with Roca as your teacher.",
    "truco.story.goOn": "Go on with the story",
    "truco.story.opened": "New rival in Local game: {bots}.",
    "truco.story.opensLocal": "It opens after you play with Roca.",
    "truco.story.final": "The last partido",
    "truco.story.final.roca":
      "I was winning the world final 29 to 3, and I left because I was bored. With you I'm not. Sit down.",
    "truco.story.finalWon": "You beat the true champion.",
    "truco.story.start.title": "Who are you?",
    "truco.story.start.go": "Start",
    "truco.story.barrial": "Neighbourhood league",
    "truco.story.provincial": "Provincial league",
    "truco.story.nacional": "National league",
    "truco.story.mundial": "World Cup",
    "truco.story.format": "{rivals} rivals, twice each, to {target}",
    "truco.story.formatBest": "{rivals} rivals, best of {best} to {target}",
    "truco.story.barrial.roca":
      "Four leagues, and in all of them only the first goes up. You play each rival twice: once round, and then again. A lost partido can't be played again; the league can, as many times as you want. A tie goes to the best difference of points, so fight even for the partidos you're losing.",
    "truco.story.provincial.roca":
      "Now it's to 30, with malas and buenas: there's time to turn a partido around, and to lose it too.",
    "truco.story.nacional.roca":
      "Each province plays its own way, and against each rival you play as they do in theirs. It's best of five: the first one can be for learning.",
    "truco.story.mundial.roca":
      "The eight best there are, twice each, and every partido is a version of truco drawn at random. Finish first, and Tiburón is left: a series against the champion.",
    "truco.story.leagues": "The leagues",
    "truco.story.barrial.area": "Barrio",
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
      "I'm Roca. I've taught truco in this club for years, and I saw you play.",
    "truco.story.invite.potential":
      "You have potential. You lack experience, but that comes from playing.",
    "truco.story.invite.ask":
      "There's an open tournament in the barrio, the neighbourhood league. Are you in?",
    "truco.story.invite.askAgain": "You can still join the neighbourhood league. Are you in?",
    "truco.story.invite.yes": "¡Quiero!",
    "truco.story.invite.no": "No quiero",
    "truco.story.invite.format.0": "{rivals} rivals, and you play each of them twice, to {target}.",
    "truco.story.invite.format.1":
      "Only the first goes up. You can't replay a partido, but you can replay the league.",
    "truco.story.invite.format.2":
      "On a tie, the best difference of points goes up. Every point counts.",
    "truco.story.invite.okay":
      "That's okay. In the meantime, play {name} one on one, or come to my classes.",
    "truco.story.invite.friendly": "Play {name}",
    "truco.story.invite.classes": "Roca's classes",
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
