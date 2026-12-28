/**
 * Who each avatar is, for their card in the profile ($lib/profile): a line, and two or three
 * sentences. They are true for whoever wears the avatar: Novato and Novata are both the player and
 * the pupil, depending on who was chosen. Nothing here may tell what the story mode keeps for its
 * end or for its interludes (docs/story-script.md): who Roca was, or whose granddaughter Cantera is.
 */
import type { Locale } from "$lib/i18n.svelte";
import { wearerOf, type Character } from "./avatar";

/** An avatar, whatever they wear. */
export type Wearer = Exclude<Character, `${string}_${string}`>;
export interface Backstory {
  line: Record<Locale, string>;
  story: Record<Locale, string>;
}

export const BACKSTORIES: Record<Wearer, Backstory> = {
  tiburon: {
    line: { es: "Siempre una jugada adelante", en: "Always one move ahead" },
    story: {
      es: "Es el campeón del mundo y no levanta la voz. Juega con los ojos entrecerrados y un escarbadientes en la boca, y nunca apura una mano. Cuando te das cuenta de qué tenía, ya se anotó los tantos.",
      en: "The world champion never raises his voice. He plays with half-closed eyes and a toothpick in his mouth, and never hurries a mano. By the time you work out what he had, he has already scored.",
    },
  },
  maniaca: {
    line: { es: "Canta primero y mira después", en: "She calls first and looks later" },
    story: {
      es: "En Río aprendió a jugar a los gritos, contra toda la cuadra. Sube todo lo que se puede subir, con cartas o sin ellas. Timbera, su mamá, jura que eso lo sacó del padre.",
      en: "In Rio she learned to play by shouting, against the whole street. She raises whatever can be raised, with cards or without. Timbera, her mother, swears she got that from her father.",
    },
  },
  roca: {
    line: { es: "Si canta, tiene", en: "If he calls, he has it" },
    story: {
      es: "Enseña truco en el club, siempre en la misma mesa y con el mate al lado. Habla poco, espera mucho y solo se mete con buenas cartas. Si algún día te miente, no te vas a enterar.",
      en: "He teaches truco at the club, always at the same table with his mate beside him. He says little, waits a lot and only gets involved with good cards. If he ever bluffs you, you won't find out.",
    },
  },
  novato: {
    line: { es: "Se le nota todo", en: "It all shows on his face" },
    story: {
      es: "Si liga, se le agrandan los ojos. Si miente, se muerde el labio. Todavía cuenta los tantos con los dedos, pero todas las noches vuelve al club, y cada noche cuesta un poco más ganarle.",
      en: "Good cards make his eyes grow, and bluffing makes him bite his lip. He still counts his points on his fingers, but he comes back to the club every night, and every night he is a little harder to beat.",
    },
  },
  calculadora: {
    line: { es: "Cuenta hasta lo que no jugaste", en: "She counts even what you didn't play" },
    story: {
      es: "Programa de noche en Helsinki, con los auriculares al cuello. Antes de que cantes envido ya sabe qué chance tenés de ganarlo. Escribana, su mamá, le enseñó a sumar; lo de no perdonar ya venía con ella.",
      en: "She writes code at night in Helsinki, with her headphones round her neck. Before you call envido she knows your chances of winning it. Escribana, her mother, taught her to add up; showing no mercy came naturally.",
    },
  },
  fanfarron: {
    line: { es: "Miente hasta cuando tiene", en: "He bluffs even when he has it" },
    story: {
      es: "Llegó de Montevideo con sombrero, cadena de oro y una anécdota para cada mano. Te canta falta envido con un cuatro y te mira como si le sobraran cartas. Lo peor es que a veces le sobran.",
      en: "He came from Montevideo with a hat, a gold chain and a story for every mano. He calls falta envido with a four and looks at you as if he had cards to spare. The worst part is that sometimes he does.",
    },
  },
  cabulera: {
    line: { es: "No juega sin su herradura", en: "She won't play without her horseshoe" },
    story: {
      es: "En Nápoles nadie le corta el mazo con la mano izquierda. Lleva cintas rojas, un trébol y una herradura, y se sienta siempre en la misma silla. Dice que la suerte no existe, pero por las dudas la saluda.",
      en: "In Naples nobody cuts her deck with their left hand. She wears red ribbons, a clover and a horseshoe, and always takes the same chair. She says luck doesn't exist, but she greets it just in case.",
    },
  },
  sombra: {
    line: { es: "No sabés que está hasta que canta", en: "You don't notice him until he calls" },
    story: {
      es: "Vino de La Coruña con el sobretodo puesto y nadie lo vio llegar. Juega callado, deja que te agrandes y recién ahí muestra el ancho. Ni Penumbra, su hermana, le adivina las cartas.",
      en: "He came from A Coruña in his overcoat and nobody saw him arrive. He plays in silence, lets you grow bold, and only then shows the ancho. Not even Penumbra, his sister, can guess his cards.",
    },
  },
  cazadora: {
    line: { es: "Una chance en diez le alcanza", en: "One chance in ten is enough" },
    story: {
      es: "Es una cazarrecompensas de Caracas que cruza ciudades con una campera bordó y poco equipaje. Juega por corazonadas, y cuanto más difícil es la mano, más le gusta. Baqueano, su hermano mayor, ya no le presta plata.",
      en: "She is a bounty hunter from Caracas who crosses cities with a burgundy jacket and little luggage. She plays on hunches, and the harder the mano, the more she likes it. Baqueano, her older brother, no longer lends her money.",
    },
  },
  voltio: {
    line: { es: "Nadie le encuentra el patrón", en: "Nobody can find his pattern" },
    story: {
      es: "En Tokio lo echaron de tres salones de juegos por ir demasiado rápido. Pasa diez manos sin abrir la boca y de golpe miente tres seguidas. Chispa, su hermana, dice que ni él sabe cuál viene.",
      en: "Three arcades in Tokyo threw him out for playing too fast. He goes ten manos without a word and then bluffs three in a row. Chispa, his sister, says even he doesn't know which comes next.",
    },
  },
  novata: {
    line: {
      es: "Pregunta todo y no se olvida de nada",
      en: "She asks everything, forgets nothing",
    },
    story: {
      es: "En el bolsillo del buzo le entra de todo: un mazo, un sándwich y la lista de las veces que le mentiste. Aprende rápido y se ríe fuerte cuando le sale una mentira. La próxima vez ya no se va a reír.",
      en: "Everything fits in her hoodie's pocket: a deck, a sandwich and a list of the times you bluffed her. She learns fast and laughs out loud when a bluff works. Next time she won't laugh.",
    },
  },
  chispita: {
    line: { es: "Canta truco como si fuera un gol", en: "He calls truco as if it were a goal" },
    story: {
      es: "Es el hermano menor de Maníaca y juega en la canchita, con vincha y una curita en el cachete. Grita igual con un ancho que con un cuatro. Si pierde, pide otra antes de que termines de contar.",
      en: "Maníaca's little brother plays at the football pitch, with a sweatband and a plaster on his cheek. He shouts the same with an ancho as with a four. If he loses, he wants another before you finish counting.",
    },
  },
  cantera: {
    line: { es: "La campeona del club", en: "The champion of the club" },
    story: {
      es: "Creció entre las mesas del club y aprendió a sumar contando tantos. Conoce a todos por cómo agarran las cartas. No le gusta perder: se baja la gorra y no habla con nadie hasta la revancha.",
      en: "She grew up among the club's tables and learned to add up there. She knows everyone by how they hold their cards. She hates losing: she pulls her cap down and won't talk until the rematch.",
    },
  },
  payador: {
    line: { es: "Te contesta en verso", en: "He answers in verse" },
    story: {
      es: "En Madariaga no hay fogón sin su guitarra. Si tiene flor, te la recita; si no tiene nada, también. Con Fanfarrón, su primo, todavía discuten cuál de los dos miente mejor.",
      en: "In Madariaga no campfire is complete without his guitar. If he has flor he recites it, and if he has nothing he does too. He and Fanfarrón, his cousin, still argue about which of them bluffs better.",
    },
  },
  baqueano: {
    line: { es: "Ve venir la tormenta", en: "He sees the storm coming" },
    story: {
      es: "Es guía en Sierra de la Ventana y nunca se perdió, salvo una vez que siguió a Cazadora, su hermana menor. Mira la mesa como mira el cielo: cuando se pone fea, ya se fue al mazo.",
      en: "He is a guide in Sierra de la Ventana and has never got lost, except once when he followed Cazadora, his younger sister. He watches the table the way he watches the sky: when it turns bad, he has already gone al mazo.",
    },
  },
  promesera: {
    line: { es: "Una cinta por cada promesa", en: "One ribbon for each promise" },
    story: {
      es: "Vive en Luján y lleva en la trenza una cinta por cada partido que prometió ganar. Casi todas las cumplió. A Cabulera, su sobrina, le enseñó que la suerte se pide con buenos modales.",
      en: "She lives in Luján and wears a ribbon in her braid for each partido she promised to win. She kept almost every promise. She taught Cabulera, her niece, that luck has to be asked for politely.",
    },
  },
  escribana: {
    line: { es: "Da fe de cada tanto", en: "Every point, duly certified" },
    story: {
      es: "Tiene su escribanía en La Plata y lo anota todo: tus tantos, tus mentiras y la hora en que las dijiste. Calculadora, su hija, lo hace de memoria. Ella prefiere que quede firmado.",
      en: "She has her notary's office in La Plata and writes everything down: your points, your bluffs and the time you told them. Calculadora, her daughter, does it from memory. She prefers a signature.",
    },
  },
  chispa: {
    line: { es: "Prende con cualquier cosa", en: "Anything sets her off" },
    story: {
      es: "En Mendoza la conocen por la campera de luces y por no aguantar un farol. Voltio, su hermano, va a los saltos; ella va siempre a fondo. Si dudás medio segundo, ya te cantó.",
      en: "Mendoza knows her for her jacket of lights and for never letting a bluff go. Voltio, her brother, plays in bursts; she is always at full speed. Hesitate for half a second and she has already called.",
    },
  },
  penumbra: {
    line: { es: "Juega cuando los demás duermen", en: "She plays while the rest sleep" },
    story: {
      es: "En Tucumán, a la hora de la siesta, la única mesa ocupada es la suya. Te regala las primeras manos para ver cómo mentís y después no te deja pasar una. Sombra, su hermano, aprendió a callarse mirándola.",
      en: "At siesta time in Tucumán, hers is the only table taken. She gives you the first manos to see how you bluff, and then lets nothing past. Sombra, her brother, learned to keep quiet by watching her.",
    },
  },
  timbera: {
    line: { es: "Te hace reír y te gana", en: "She makes you laugh, then wins" },
    story: {
      es: "Fue crupier en Córdoba y es la mamá de Maníaca y de Chispita, así que no la asusta ningún grito. Mezcla sin mirar y cuenta un chiste justo cuando tenés que pensar. El chiste es bueno: ese es el problema.",
      en: "She was a croupier in Córdoba and is the mother of Maníaca and Chispita, so no shouting scares her. She shuffles without looking and tells a joke just when you need to think. The joke is good: that's the problem.",
    },
  },
  cometa: {
    line: { es: "Nunca se va al mazo", en: "Never goes al mazo" },
    story: {
      es: "En Mar del Plata tiene un hangar, unas antiparras y un avión que casi siempre arranca. Hizo mil viajes con Cazadora, hasta que no se pusieron de acuerdo en cuándo había que bajarse. Todavía sigue arriba.",
      en: "A hangar in Mar del Plata, a pair of goggles and a plane that nearly always starts. There were a thousand trips with Cazadora, until they couldn't agree on when to get off. Cometa is still up there.",
    },
  },
  barracuda: {
    line: { es: "La campeona nacional", en: "The national champion" },
    story: {
      es: "Aprendió en Ushuaia, donde las noches de invierno duran lo que un partido largo. Tiburón, su hermano, espera; ella muerde primero. Dice que el título del mundo va a quedar en la familia, pero en otra repisa.",
      en: "She learned in Ushuaia, where a winter night lasts as long as a good partido. Tiburón, her brother, waits; she bites first. She says the world title will stay in the family, but on another shelf.",
    },
  },
};

export const backstoryOf = (character: Character): Backstory =>
  BACKSTORIES[wearerOf(character) as Wearer];
