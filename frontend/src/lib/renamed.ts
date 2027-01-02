/**
 * What a browser stored before the code's language was English, put into today's ids once, as the
 * app starts (docs/adr/2027-01-02-english-is-the-language-of-the-code.md). Nothing else knows the
 * old ids. `hooks.client.ts` calls it before any store is read.
 *
 * Only ids are changed: what a player wrote (`name`) is never touched. The games played on this
 * device are let go: they are pickles of classes that have moved.
 */
import { sealed, unsealed } from "$lib/shop/seal";

/** Set once it is done. */
const DONE = "ids";

/** The avatars, and the rivals of the story. */
const AVATARS: Record<string, string> = {
  tiburon: "shark",
  maniaca: "maniac",
  roca: "rock",
  novato: "rookie",
  calculadora: "calculator",
  fanfarron: "braggart",
  cabulera: "mystic",
  sombra: "shadow",
  cazadora: "huntress",
  voltio: "volt",
  novata: "novice",
  chispita: "sparkle",
  cantera: "quarry",
  payador: "minstrel",
  baqueano: "scout",
  promesera: "pilgrim",
  escribana: "notary",
  chispa: "spark",
  timbera: "gambler",
  cometa: "comet",
};

/** An old id, or a piece of one, and today's. */
const IDS: Record<string, string> = {
  ...AVATARS,
  // Fields and options
  fosforos: "matchsticks",
  soloRedondas: "soloFullTables",
  cantoMs: "callMs",
  senaMs: "signalMs",
  early_mazo: "early_fold",
  suma: "sum",
  diferencia: "difference",
  puntero: "leader",
  partido: "match",
  novataStory: "noviceStory",
  cubo: "with_cube",
  eliminacion: "elimination",
  obligatorio: "mandatory",
  soplar: "huff",
  parejas: "pairs",
  parejas_pica_pica: "pairs_pica_pica",
  redonda: "full_table",
  fichas: "pieces",
  barreras: "blockades",
  premio: "bonus",
  lengua: "language",
  tiros: "firing",
  uno: "one",
  repite: "hit_again",
  salva: "salvo",
  clasica: "classic",
  cuaderno: "notebook",
  dificil: "hard",
  facil: "easy",
  // The games
  casita: "house",
  chancho: "pig",
  damas: "checkers",
  bolita: "ball",
  solitario: "solitaire",
  palabras: "wordboard",
  // The chapters of truco's rules, in links
  mano: "hand",
  senas: "signals",
  // What an avatar wears: `<avatar>_<clothes>`
  barrial: "neighborhood",
  nacional: "national",
  mundial: "world",
  campeon: "champion",
  vacaciones: "vacation",
  buzo: "diver",
  pijama: "pajamas",
  rockera: "rocker",
  heroina: "superheroine",
  pescador: "fisherman",
  tanguero: "tango",
  noel: "santa",
  karateca: "karate",
  dinosaurio: "dinosaur",
  cocinero: "cook",
  laboratorio: "lab",
  ajedrez: "chess",
  rey: "king",
  pirata: "pirate",
  idolo: "idol",
  duende: "elf",
  gato: "cat",
  adivina: "fortune_teller",
  vampiro: "vampire",
  mago: "wizard",
  astronauta: "astronaut",
  arquera: "archer",
  electricista: "electrician",
  piloto: "pilot",
  // Songs turned off
  "/audio/truco/al-mazo.ogg": "/audio/truco/fold.ogg",
  "/audio/damas/regalas-una.ogg": "/audio/checkers/give-one-away.ogg",
  "/audio/damas/banco-de-plaza.ogg": "/audio/checkers/park-bench.ogg",
  "/audio/truco/el-ancho-de-basto.ogg": "/audio/truco/ancho-of-clubs.ogg",
  "/audio/truco/siete-bravo.ogg": "/audio/truco/top-seven.ogg",
  "/audio/truco/el-ancho-de-espada.ogg": "/audio/truco/ancho-of-swords.ogg",
  "/audio/truco/de-malas-a-buenas.ogg": "/audio/truco/lower-to-upper-half.ogg",
  "/audio/burako/canasta-pura.ogg": "/audio/burako/clean-canasta.ogg",
  "/audio/damas/dama-coronada.ogg": "/audio/checkers/crowned-king.ogg",
  "/audio/chancho/chancho-va.ogg": "/audio/pig/pig.ogg",
  "/audio/domino/plaza-al-sol.ogg": "/audio/domino/sunny-square.ogg",
  "/audio/generala/cubilete.ogg": "/audio/generala/dice-shaker.ogg",
  "/audio/generala/generala-servida.ogg": "/audio/generala/generala-served.ogg",
  "/audio/generala/tercer-tiro.ogg": "/audio/generala/third-roll.ogg",
  "/audio/conga/siete-en-escalera.ogg": "/audio/conga/seven-in-a-run.ogg",
  "/audio/conga/as-de-oros.ogg": "/audio/conga/ace-of-coins.ogg",
  "/audio/conga/corto-en-la-guajira.ogg": "/audio/conga/cut-in-guajira.ogg",
  "/audio/chancho/mano-a-la-mesa.ogg": "/audio/pig/hand-on-the-table.ogg",
  "/audio/canasta/el-pozo-es-mio.ogg": "/audio/canasta/the-pile-is-mine.ogg",
  "/audio/domino/doble-seis.ogg": "/audio/domino/double-six.ogg",
  "/audio/domino/la-tranca.ogg": "/audio/domino/the-deadlock.ogg",
  "/audio/bolita/tres-vasos.ogg": "/audio/ball/three-cups.ogg",
  "/audio/casita/vecino-ladron.ogg": "/audio/house/thieving-neighbour.ogg",
  "/audio/canasta/te-con-canasta.ogg": "/audio/canasta/tea-with-canasta.ogg",
  "/audio/canasta/comodin.ogg": "/audio/canasta/joker.ogg",
  "/audio/palabras/siete-letras.ogg": "/audio/wordboard/seven-letters.ogg",
  "/audio/palabras/palabra-triple.ogg": "/audio/wordboard/triple-word.ogg",
  "/audio/bolita/segui-el-vaso.ogg": "/audio/ball/follow-the-cup.ogg",
  "/audio/escoba/quince-justo.ogg": "/audio/escoba/exactly-fifteen.ogg",
  "/audio/escoba/siete-de-oros.ogg": "/audio/escoba/seven-of-coins.ogg",
  "/audio/escoba/mesa-limpia.ogg": "/audio/escoba/clean-sweep.ogg",
  "/audio/chinchon/menos-diez.ogg": "/audio/chinchon/minus-ten.ogg",
  "/audio/chinchon/la-ultima-carta.ogg": "/audio/chinchon/last-card.ogg",
  "/audio/chinchon/escalera-de-copas.ogg": "/audio/chinchon/run-of-cups.ogg",
  "/audio/backgammon/dos-dados-en-estambul.ogg": "/audio/backgammon/two-dice-in-istanbul.ogg",
  "/audio/backgammon/la-barra-del-puerto.ogg": "/audio/backgammon/harbour-bar.ogg",
  "/audio/backgammon/de-vuelta-a-casa.ogg": "/audio/backgammon/heading-home.ogg",
  "/audio/naval/a-toda-vela.ogg": "/audio/naval/full-sail.ogg",
  "/audio/bolita/el-que-mezcla.ogg": "/audio/ball/the-shuffler.ogg",
  "/audio/burako/me-voy-al-muerto.ogg": "/audio/burako/taking-the-pot.ogg",
  "/audio/ludo/te-comi.ogg": "/audio/ludo/got-you.ogg",
  "/audio/ludo/cuatro-colores.ogg": "/audio/ludo/four-colours.ogg",
  "/audio/chancho/cuatro-iguales.ogg": "/audio/pig/four-alike.ogg",
  "/audio/casita/mi-casita.ogg": "/audio/house/my-house.ogg",
  "/audio/casita/carta-por-carta.ogg": "/audio/house/card-by-card.ogg",
  "/audio/naval/agua-agua.ogg": "/audio/naval/two-misses.ogg",
  "/audio/naval/carta-de-navegar.ogg": "/audio/naval/sea-chart.ogg",
  "/audio/burako/domingo-en-familia.ogg": "/audio/burako/family-sunday.ogg",
  "/audio/palabras/eso-existe.ogg": "/audio/wordboard/is-that-a-word.ogg",
  "/audio/solitario/nadie-te-apura.ogg": "/audio/solitaire/no-rush.ogg",
  "/audio/solitario/siete-columnas.ogg": "/audio/solitaire/seven-columns.ogg",
  "/audio/solitario/tarde-de-lluvia.ogg": "/audio/solitaire/rainy-afternoon.ogg",
  "/audio/mahjong/jardin-de-bambu.ogg": "/audio/mahjong/bamboo-garden.ogg",
  "/audio/mahjong/viento-del-este.ogg": "/audio/mahjong/east-wind.ogg",
  "/audio/mahjong/ciento-cuarenta-y-cuatro.ogg": "/audio/mahjong/one-hundred-forty-four.ogg",
  // The shop
  "pet-pochoclo": "pet-popcorn",
  "back-bodegon": "back-tavern",
  "coat-cat-faraon": "coat-cat-pharaoh",
  "back-sol": "back-sun",
  "back-ojos": "back-eyes",
  "coat-cat-galera": "coat-cat-top-hat",
  "back-zarpazo": "back-claw",
  "back-faraona": "back-pharaoh",
  "back-balde": "back-bucket",
  "back-pulover": "back-sweater",
  "back-azulejos": "back-tiles",
  "coat-dog-boina": "coat-dog-beret",
  "back-brasil": "back-brazil",
  "back-japon": "back-japan",
  // The levels of truco's path and of the courses, the achievements, the calls and signals, the
  // bots and their badges
  sena_01: "signal_01",
  sena_02: "signal_02",
  sena_03: "signal_03",
  sena_04: "signal_04",
  sena_05: "signal_05",
  sena_06: "signal_06",
  sena_07: "signal_07",
  sena_12: "signal_12",
  bodegon: "tavern",
  cancha: "pitch",
  pizarra: "chalkboard",
  me_voy_al_mazo: "fold",
  nos_vamos_al_mazo: "team_fold",
  objetar: "challenge",
  perdon: "apology",
  mostrar: "show",
  tapar: "cover",
  reclamar: "claim",
  remador: "comeback",
  codicioso: "greedy",
  zorro: "fox",
  "veleta-2": "weathervane-2",
  mentiroso: "bluffer",
  envidioso: "envido-lover",
  ahorrativo: "thrifty",
  prolijo: "tidy",
  cauteloso: "cautious",
  socio: "partner",
  faltero: "falta-lover",
  clasico: "classic",
  peleador: "brawler",
  estrella: "star",
  luna: "moon",
  corazon: "heart",
  diamante: "diamond",
  pica: "spade",
  trebol: "clover",
  rayo: "bolt",
  llama: "flame",
  gota: "drop",
  hoja: "leaf",
  corona: "crown",
  ancla: "anchor",
  escudo: "shield",
  llave: "key",
  campana: "bell",
  bandera: "flag",
  triangulo: "triangle",
  hexagono: "hexagon",
  cruz: "cross",
  ola: "wave",
  montana: "mountain",
  arbol: "tree",
  pez: "fish",
  pajaro: "bird",
  herradura: "horseshoe",
  sol: "sun",
  ojo: "eye",
  nota: "note",
  cartas: "cards",
  rondas: "rounds",
  tanto: "tally",
  "mano-pie": "opener-last",
  equipos: "teams",
  reglamento: "rulebook",
  estrategia: "strategy",
  apuestas: "bets",
  farol: "bluff",
  interactivo: "interactive-table",
  probabilidad: "probability",
  valor: "value",
  equilibrio: "the-equilibrium",
  "campeon-cartas": "champion-cards",
  "campeon-cantos": "champion-calls",
  "campeon-rival": "champion-rival",
  "seminario-juego": "seminar-game",
  "seminario-precio": "seminar-price",
  "seminario-suerte": "seminar-luck",
  "seminario-jugadas": "seminar-moves",
  "seminario-red": "seminar-network",
  "seminario-senas": "seminar-signals",
  "seminario-explotable": "seminar-exploitable",
  "seminario-ciclos": "seminar-cycles",
  "seminario-tesis": "seminar-thesis",
  encontradas: "finds",
  racha: "streak",
  partidas: "matches",
  siete_vasos: "seven_cups",
  ojo_de_lince: "eagle_eye",
  ganador: "winner",
  cortador: "cutter",
  menos_diez: "minus_ten",
  reenganche: "rejoin",
  barrendero: "street_sweeper",
  siete_de_oro: "seven_of_coins",
  cuatro_escobas: "four_escobas",
  la_cuenta_entera: "full_count",
  puntaje: "best_score",
  servida: "served",
  doble: "double",
  solista: "soloist",
  dupla: "duo",
  dupla_picante: "spicy_duo",
  mesa_redonda: "full_crew",
  de_reglamento: "by_the_book",
  todo_terreno: "all_rounder",
  agresivo: "aggressive",
  prudente: "prudent",
  ruidoso: "loud",
  cara_de_truco: "truco_face",
  cara_de_poker: "poker_face",
  mano_a_mano: "heads_up",
  duelo_de_equipos: "team_duel",
  los_conozco_a_todos: "know_them_all",
  sin_achicarse: "no_backing_down",
  mudo: "silent",
  maestro_del_engano: "master_of_deceit",
  envido_perfecto: "perfect_envido",
  ni_a_las_buenas: "not_even_halfway",
  paliza: "thrashing",
  por_un_pelo: "by_a_hair",
  de_entre_los_muertos: "back_from_the_dead",
  duelo_de_anchos: "duel_of_anchos",
  mano_sonada: "famous_hand",
  madera: "wood",
  piedra: "stone",
  bronce: "bronze",
  plata: "silver",
  oro: "gold",
  mover: "move",
  comer: "capture",
  sacar: "bear_off",
  juegos: "melds",
  turno: "turn",
  cierre: "block",
  pozo: "pile",
  cortar: "cut",
  "llevarse-cartas": "take-cards",
  robar: "steal",
  "cuidar-la-casita": "guard-the-house",
  "cuatro-iguales": "four-alike",
  "la-mano": "the-hand",
  "robar-tirar": "draw-discard",
  "mover-y-comer": "move-and-capture",
  "la-dama": "kings",
  "con-cabeza": "with-your-head",
  "unir-fichas": "join-tiles",
  "domino-o-cierre": "domino-or-block",
  "sumar-15": "make-fifteen",
  "la-cuenta": "the-count",
  vuelta: "lap",
  encuentros: "meetings",
  elegir: "choose",
  "fichas-libres": "free-pieces",
  "que-par-sacar": "which-pair",
  tirar: "fire",
  flota: "fleet",
  cazar: "hunt",
  puntos: "points",
  columnas: "columns",
  "pilas-y-mazo": "piles-and-stock",
};

/** What a word is now in one game's store only, by its key. */
const IN_STORE: Record<string, Record<string, string>> = {
  "learn:generala": { juegos: "boxes", casillas: "which-box" },
  "solo:mahjong": { tortuga: "turtle", obelisco: "obelisk" },
  "solo:bolita": {
    tranquila: "calm",
    rapida: "fast",
    relampago: "lightning",
    corta: "short",
    media: "medium",
    larga: "long",
    dos: "two",
    fiesta: "party",
    bolitas: "balls",
    colores: "colours",
    cerveza: "beer",
    patada: "kick",
    vaso: "extra_cup",
    apagon: "blackout",
  },
};

const look = (word: string): string | undefined =>
  Object.hasOwn(IDS, word) ? IDS[word] : undefined;

/** One id: whole, or piece by piece ("truco.agresivo.oro", "mentiroso~50", "skin-roca_noel"). */
export function renamed(id: string): string {
  const whole = look(id);
  if (whole) return whole;
  if (id.startsWith("/")) return id;
  if (id.startsWith("skin-")) return `skin-${renamed(id.slice(5))}`;
  if (/[.~:+]/.test(id)) return id.replace(/[^.~:+]+/g, renamed);
  const [, who = "", clothes = ""] = /^([a-z]+)_(.+)$/.exec(id) ?? [];
  return Object.hasOwn(AVATARS, who) ? `${AVATARS[who]}_${look(clothes) ?? clothes}` : id;
}

/** The ids anywhere in what was stored, a record's keys too. */
function within(value: unknown, rename: (id: string) => string): unknown {
  if (typeof value === "string") return rename(value);
  if (Array.isArray(value)) return value.map((each) => within(each, rename));
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, each]) => [
      rename(key),
      key === "name" ? each : within(each, rename),
    ]),
  );
}

const SEALED = ["purse", "purse.account", "achievements"];
const PLAIN = ["profile", "story", "tableSetup", "teamBots", "flags.draft", "tutorial:progress"];
const BY_GAME = /^(solo|setup|learn):([a-z]+)(:.+)?$/;

/** A store's text with today's ids; null if it can't be read, and then it is left as it is. */
function translate(key: string, raw: string): string | null {
  const signed = SEALED.includes(key) && !raw.startsWith("{");
  const text = signed ? unsealed(raw) : raw;
  if (text === null) return null;
  const [, kind, game] = BY_GAME.exec(key) ?? [];
  const own = IN_STORE[`${kind}:${game}`];
  // The cup game's records go by their options, joined: "3-rapida-corta-dos".
  const inStore = (id: string): string =>
    id
      .split("-")
      .map((piece) => own[piece] ?? piece)
      .join("-");
  try {
    const value = within(JSON.parse(text), (id) => renamed(own ? inStore(id) : id));
    // The match on the table went with the games of this device: the story deals it again.
    if (key === "story" && value && typeof value === "object")
      Object.assign(value, { table: null, lesson: null });
    const next = JSON.stringify(value);
    return signed ? sealed(next) : next;
  } catch {
    return null;
  }
}

export function renameStored(): void {
  try {
    if (localStorage.getItem(DONE)) return;
    for (const key of Object.keys(localStorage)) {
      const raw = localStorage.getItem(key) ?? "";
      if (/^(localgame|game):local\./.test(key)) {
        localStorage.removeItem(key);
        continue;
      }
      const [, kind, game, rest = ""] = BY_GAME.exec(key) ?? [];
      if (!kind && !SEALED.includes(key) && !PLAIN.includes(key)) continue;
      const next = translate(key, raw);
      const now = kind ? `${kind}:${renamed(game)}${rest}` : key;
      if (next !== null) localStorage.setItem(now, next);
      if (now !== key) localStorage.removeItem(key);
    }
    localStorage.setItem(DONE, "en");
  } catch {
    // No storage, or full: what is there is read as it is, and this is tried again next time.
  }
}
