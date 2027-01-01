/**
 * Truco's achievements: what they are, and what a finished partido adds to each. The numbers come
 * from the view's `player_stats` (backend/app/games/stats.py), which logs what only these need.
 */
import type { GameView } from "$lib/api/client";
import type { Achievement, Deed, GameAchievements, Level, Material } from "../achievements/levels";
import { championLevel } from "../bots/teamCatalog.ts";
import { TITLES, type Title } from "../bots/titles.ts";
import { GLYPHS } from "./medals.ts";

/** The achievement of winning in each format; `todo_terreno` is winning in all of them. */
const OF_FORMAT: Record<GameView["format"], string> = {
  pica_pica: "solista",
  parejas: "dupla",
  parejas_pica_pica: "dupla_picante",
  redonda: "mesa_redonda",
  reglamento: "de_reglamento",
};
const CHAMPIONS = ["barrial", "provincial", "nacional", "mundial"] as const satisfies Title[];
const BEST: Material[] = ["bronce", "plata", "oro", "diamante"];
const ALL: Material[] = ["madera", "piedra", ...BEST];

const levels = (materials: Material[], goals: number[]): Level[] =>
  goals.map((goal, i) => ({ material: materials[i], goal }));
const WINS = levels(ALL, [1, 10, 25, 50, 100, 250]);
const ANSWERS = levels(ALL, [1, 8, 20, 40, 80, 200]);
const FACES = levels(ALL, [1, 3, 5, 10, 25, 50]);
const TITLED: Level[] = CHAMPIONS.map((title, i) => ({
  material: BEST[i],
  goal: i + 1,
  label: TITLES[title],
}));
const ONCE: Level[] = [{ material: null, goal: 1 }];

type Glyph = keyof typeof GLYPHS;
const make =
  (group: Achievement["group"]) =>
  (id: Glyph, name: string[], text: string[], its: Level[], lowestOf?: string[]): Achievement => ({
    id,
    group,
    name: { es: name[0], en: name[1] },
    text: { es: text[0], en: text[1] },
    glyph: GLYPHS[id],
    levels: its,
    ...(lowestOf && { lowestOf }),
  });
const trayectoria = make("trayectoria");
const rivales = make("rivales");
const hazana = make("hazanas");

const LIST: Achievement[] = [
  trayectoria("ganador", ["Ganador", "Winner"], ["Partidos ganados", "Partidos won"], WINS),
  trayectoria(
    "solista",
    ["Solista", "Soloist"],
    ["Partidos ganados uno contra uno", "Partidos won one against one"],
    WINS,
  ),
  trayectoria(
    "dupla",
    ["Dupla", "Duo"],
    ["Partidos ganados de a dos sin pica-pica", "Partidos won two against two without pica-pica"],
    WINS,
  ),
  trayectoria(
    "dupla_picante",
    ["Dupla picante", "Spicy duo"],
    ["Partidos ganados de a dos con pica-pica", "Partidos won two against two with pica-pica"],
    WINS,
  ),
  trayectoria(
    "mesa_redonda",
    ["Mesa redonda", "Round table"],
    [
      "Partidos ganados de a tres sin pica-pica",
      "Partidos won three against three without pica-pica",
    ],
    WINS,
  ),
  trayectoria(
    "de_reglamento",
    ["De reglamento", "By the book"],
    ["Partidos ganados de a tres con pica-pica", "Partidos won three against three with pica-pica"],
    WINS,
  ),
  trayectoria(
    "todo_terreno",
    ["Todo terreno", "All-terrain"],
    [
      "Partidos ganados en cada uno de los cinco formatos",
      "Partidos won in each of the five formats",
    ],
    WINS,
    Object.values(OF_FORMAT),
  ),
  {
    ...trayectoria(
      "fiestero",
      ["Fiestero", "Party animal"],
      ["Partidos ganados en Modo Fiesta", "Partidos won in Modo Fiesta"],
      levels(ALL, [1, 5, 10, 25, 50, 100]),
    ),
    needs: "party",
  },
  trayectoria(
    "agresivo",
    ["Agresivo", "Aggressive"],
    [
      "Quieros en los partidos donde nadie dijo más que vos",
      "Quieros in partidos where nobody said more than you",
    ],
    ANSWERS,
  ),
  trayectoria(
    "prudente",
    ["Prudente", "Prudent"],
    [
      "No quieros en los partidos donde nadie dijo más que vos",
      "No quieros in partidos where nobody said more than you",
    ],
    ANSWERS,
  ),
  trayectoria(
    "ruidoso",
    ["Ruidoso", "Loud"],
    [
      "Cantos en los partidos donde nadie cantó más que vos",
      "Cantos in partidos where nobody sang more than you",
    ],
    levels(ALL, [2, 15, 40, 80, 160, 400]),
  ),
  trayectoria(
    "mentiroso",
    ["Mentiroso", "Liar"],
    [
      "Retrucos y vale cuatro que no te quisieron sin tener nada mejor que un tres",
      "Retrucos and vale cuatros refused when you held nothing better than a three",
    ],
    levels(ALL, [1, 5, 10, 25, 50, 125]),
  ),
  trayectoria(
    "cara_de_truco",
    ["Cara de truco", "Truco face"],
    [
      "Partidos ganados en equipo con una seña en cada mano en que te tocó jugar",
      "Team partidos won with a seña in every mano where you got to play",
    ],
    FACES,
  ),
  trayectoria(
    "cara_de_poker",
    ["Cara de póker", "Poker face"],
    ["Partidos ganados en equipo sin hacer una seña", "Team partidos won without a single seña"],
    FACES,
  ),

  rivales(
    "mano_a_mano",
    ["Mano a mano", "Head to head"],
    ["Ganale uno contra uno al campeón", "Beat the champion one against one"],
    TITLED,
  ),
  rivales(
    "duelo_de_equipos",
    ["Duelo de equipos", "Team duel"],
    [
      "Ganale a un equipo de campeones sin ninguno en el tuyo",
      "Beat a team of champions with none on yours",
    ],
    TITLED,
  ),
  rivales(
    "los_conozco_a_todos",
    ["Los conozco a todos", "I know them all"],
    [
      "Bots distintos a los que les ganaste uno contra uno",
      "Different bots beaten one against one",
    ],
    levels(BEST, [3, 6, 10, 16]),
  ),

  hazana(
    "sin_achicarse",
    ["Sin achicarse", "No backing down"],
    ["Ganá sin un solo no quiero y sin irte al mazo", "Win without a no quiero or going al mazo"],
    ONCE,
  ),
  hazana(
    "mudo",
    ["Mudo", "Silent"],
    ["Ganá sin cantar nada en todo el partido", "Win without singing a single canto"],
    ONCE,
  ),
  hazana(
    "maestro_del_engano",
    ["Maestro del engaño", "Master of deceit"],
    [
      "Que no te quieran un retruco o un vale cuatro en la última ronda con solo un cuatro en la mano",
      "Get a no quiero to a retruco or a vale cuatro in the last ronda with only a four in hand",
    ],
    ONCE,
  ),
  hazana(
    "envido_perfecto",
    ["Envido perfecto", "Perfect envido"],
    ["Ganá un envido querido con 33 siendo mano", "Win an accepted envido with 33 as the mano"],
    ONCE,
  ),
  hazana(
    "ni_a_las_buenas",
    ["Ni a las buenas", "Stuck in malas"],
    ["Ganá con los rivales todavía en las malas", "Win with your rivals still in malas"],
    ONCE,
  ),
  hazana(
    "paliza",
    ["Paliza", "Whitewash"],
    ["Ganá con los rivales en cero", "Win with your rivals at zero"],
    ONCE,
  ),
  hazana(
    "por_un_pelo",
    ["Por un pelo", "By a hair"],
    ["Ganá cuando a los rivales les faltaba un punto", "Win with your rivals one point short"],
    ONCE,
  ),
  hazana(
    "de_entre_los_muertos",
    ["De entre los muertos", "Back from the dead"],
    ["Ganá después de ir perdiendo por 15", "Win after trailing by 15"],
    ONCE,
  ),
  hazana(
    "duelo_de_anchos",
    ["Duelo de anchos", "Duel of aces"],
    [
      "Matá el ancho de basto de un rival con tu ancho de espadas",
      "Beat a rival's ancho de basto with your ancho de espadas",
    ],
    ONCE,
  ),
  hazana(
    "mano_sonada",
    ["La mano soñada", "The dream hand"],
    [
      "Recibí los dos anchos y el siete de espadas en la misma mano",
      "Be dealt both anchos and the siete de espadas in one mano",
    ],
    ONCE,
  ),
];

/** The hazañas are of a whole partido, by the reglamento's cards. */
const WHOLE_PARTIDO = 30;
const TRAILING = 15;
/** The hazañas that the engine itself notices, by the names it gives them. */
const SEEN = ["maestro_del_engano", "envido_perfecto", "duelo_de_anchos", "mano_sonada"];

type Stats = GameView["player_stats"][number];

export default {
  intro: {
    es: "Cuentan los partidos terminados, sin la ayuda del campeón.",
    en: "Finished partidos count, without the champion's help.",
  },
  hazanas: {
    es: "Una sola vez, en un partido a 30 y sin Modo Fiesta: casi nunca pasan sin buscarlas.",
    en: "Just once, in a partido to 30 without Modo Fiesta: they hardly ever happen unless you try.",
  },
  list: LIST,

  async deeds(view, { seats, bots }) {
    const team = view.seats[seats[0]].team;
    const won = view.result?.winner === team;
    const mine = view.player_stats.filter((p) => seats.includes(p.seat));
    const deeds: Deed[] = [];
    const add = (id: Glyph, n = 1) => n > 0 && deeds.push({ id, add: n });

    if (won) {
      add("ganador");
      add(OF_FORMAT[view.format] as Glyph);
      if (view.party) add("fiestero");
    }

    // Only for whoever did it the most at the table: a tie is the most too.
    const ifTheMost = (id: Glyph, count: (p: Stats) => number) => {
      const most = Math.max(...view.player_stats.map(count));
      for (const p of mine) if (count(p) === most) add(id, most);
    };
    ifTheMost("agresivo", (p) => p.quieros);
    ifTheMost("prudente", (p) => p.no_quieros);
    const cantos = (p: Stats) => p.truco_cantos + p.envido_cantos;
    ifTheMost("ruidoso", cantos);
    for (const p of mine) add("mentiroso", p.good_bluffs);

    // Who plays the whole team has nobody to make a seña to.
    const [me] = mine;
    if (won && mine.length === 1 && me.sena_turns) {
      if (me.sena_manos === me.sena_turns) add("cara_de_truco");
      if (!me.senas) add("cara_de_poker");
    }

    if (won) deeds.push(...(await beaten(view, team, bots)));

    if (view.target < WHOLE_PARTIDO || view.party) return deeds;
    const once = (id: Glyph, done: boolean) => done && deeds.push({ id, reach: 1 });
    for (const id of SEEN)
      once(
        id as Glyph,
        mine.some((p) => p.feats?.includes(id)),
      );
    if (won && mine.length) {
      const theirs = view.score[1 - team];
      once(
        "sin_achicarse",
        mine.every((p) => !p.no_quieros && !p.mazos),
      );
      once(
        "mudo",
        mine.every((p) => !cantos(p)),
      );
      once("ni_a_las_buenas", theirs <= view.malas_max);
      once("paliza", theirs === 0);
      once("por_un_pelo", theirs === view.target - 1);
      once("de_entre_los_muertos", (mine[0].behind ?? 0) >= TRAILING);
    }
    return deeds;
  },
} satisfies GameAchievements<GameView>;

/** Which bots this win was over. This browser plays them, so it knows who they are. */
async function beaten(
  view: GameView,
  team: number,
  bots: Readonly<Record<number, string>>,
): Promise<Deed[]> {
  const rivals = view.seats.filter((s) => s.team !== team).map((s) => bots[s.seat]);
  if (!rivals.every(Boolean)) return [];
  const place = (title?: Title) => CHAMPIONS.findIndex((c) => c === title) + 1;
  if (rivals.length === 1) {
    // Only when there is one to look up: the roster brings the bots' weights.
    const bot = (await import("../bots/roster.ts")).ratedBot(rivals[0]);
    if (!bot) return [];
    const met: Deed = { id: "los_conozco_a_todos", meet: bot.key };
    const champion = place(bot.title);
    return champion ? [met, { id: "mano_a_mano", reach: champion }] : [met];
  }
  const partners = view.seats.filter((s) => s.team === team).map((s) => bots[s.seat]);
  if (partners.some((name) => name && championLevel(name))) return [];
  // The whole team is worth what its weakest champion is.
  const weakest = Math.min(...rivals.map((name) => place(championLevel(name)?.title)));
  return weakest ? [{ id: "duelo_de_equipos", reach: weakest }] : [];
}
