/**
 * Truco's achievements: what they are, and what a finished match adds to each. The numbers come
 * from the view's `player_stats` (backend/app/games/stats.py), which logs what only these need.
 */
import type { GameView } from "$lib/api/client";
import type { Achievement, Deed, GameAchievements, Level, Material } from "../achievements/levels";
import { championLevel } from "../bots/teamCatalog.ts";
import { TITLES, type Title } from "../bots/titles.ts";
import { GLYPHS } from "./medals.ts";

/** The achievement of winning in each format; `all_rounder` is winning in all of them. */
const OF_FORMAT: Record<GameView["format"], string> = {
  pica_pica: "soloist",
  pairs: "duo",
  pairs_pica_pica: "spicy_duo",
  full_table: "full_crew",
  rulebook: "by_the_book",
};
const CHAMPIONS = ["neighborhood", "provincial", "national", "world"] as const satisfies Title[];
const BEST: Material[] = ["bronze", "silver", "gold", "diamond"];
const ALL: Material[] = ["wood", "stone", ...BEST];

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
const career = make("career");
const opponents = make("opponents");
const feat = make("feats");

const LIST: Achievement[] = [
  career("winner", ["Ganador", "Winner"], ["Partidos ganados", "Matches won"], WINS),
  career(
    "soloist",
    ["Solista", "Soloist"],
    ["Partidos ganados uno contra uno", "Matches won one against one"],
    WINS,
  ),
  career(
    "duo",
    ["Dupla", "Duo"],
    ["Partidos ganados de a dos sin pica-pica", "Matches won two against two without pica-pica"],
    WINS,
  ),
  career(
    "spicy_duo",
    ["Dupla picante", "Spicy duo"],
    ["Partidos ganados de a dos con pica-pica", "Matches won two against two with pica-pica"],
    WINS,
  ),
  career(
    "full_crew",
    ["Mesa redonda", "Round table"],
    [
      "Partidos ganados de a tres sin pica-pica",
      "Matches won three against three without pica-pica",
    ],
    WINS,
  ),
  career(
    "by_the_book",
    ["De reglamento", "By the book"],
    ["Partidos ganados de a tres con pica-pica", "Matches won three against three with pica-pica"],
    WINS,
  ),
  career(
    "all_rounder",
    ["Todo terreno", "All-terrain"],
    [
      "Partidos ganados en cada uno de los cinco formatos",
      "Matches won in each of the five formats",
    ],
    WINS,
    Object.values(OF_FORMAT),
  ),
  career(
    "aggressive",
    ["Agresivo", "Aggressive"],
    [
      "Quieros en los partidos donde nadie dijo más que vos",
      "Quieros in matches where nobody said more than you",
    ],
    ANSWERS,
  ),
  career(
    "prudent",
    ["Prudente", "Prudent"],
    [
      "No quieros en los partidos donde nadie dijo más que vos",
      "No quieros in matches where nobody said more than you",
    ],
    ANSWERS,
  ),
  career(
    "loud",
    ["Ruidoso", "Loud"],
    [
      "Cantos en los partidos donde nadie cantó más que vos",
      "Calls in matches where nobody sang more than you",
    ],
    levels(ALL, [2, 15, 40, 80, 160, 400]),
  ),
  career(
    "bluffer",
    ["Mentiroso", "Liar"],
    [
      "Retrucos y vale cuatro que no te quisieron sin tener nada mejor que un tres",
      "Retrucos and vale cuatros refused when you held nothing better than a three",
    ],
    levels(ALL, [1, 5, 10, 25, 50, 125]),
  ),
  career(
    "truco_face",
    ["Cara de truco", "Truco face"],
    [
      "Partidos ganados en equipo con una seña en cada mano en que te tocó jugar",
      "Team matches won with a signal in every hand where you got to play",
    ],
    FACES,
  ),
  career(
    "poker_face",
    ["Cara de póker", "Poker face"],
    ["Partidos ganados en equipo sin hacer una seña", "Team matches won without a single signal"],
    FACES,
  ),

  opponents(
    "heads_up",
    ["Mano a mano", "Head to head"],
    ["Ganale uno contra uno al campeón", "Beat the champion one against one"],
    TITLED,
  ),
  opponents(
    "team_duel",
    ["Duelo de equipos", "Team duel"],
    [
      "Ganale a un equipo de campeones sin ninguno en el tuyo",
      "Beat a team of champions with none on yours",
    ],
    TITLED,
  ),
  opponents(
    "know_them_all",
    ["Los conozco a todos", "I know them all"],
    [
      "Bots distintos a los que les ganaste uno contra uno",
      "Different bots beaten one against one",
    ],
    levels(BEST, [3, 6, 10, 16]),
  ),

  feat(
    "no_backing_down",
    ["Sin achicarse", "No backing down"],
    ["Ganá sin un solo no quiero y sin irte al mazo", "Win without a no quiero or folding"],
    ONCE,
  ),
  feat(
    "silent",
    ["Mudo", "Silent"],
    ["Ganá sin cantar nada en todo el partido", "Win without singing a single call"],
    ONCE,
  ),
  feat(
    "master_of_deceit",
    ["Maestro del engaño", "Master of deceit"],
    [
      "Que no te quieran un retruco o un vale cuatro en la última ronda con solo un cuatro en la mano",
      "Get a no quiero to a retruco or a vale cuatro in the last round with only a four in hand",
    ],
    ONCE,
  ),
  feat(
    "perfect_envido",
    ["Envido perfecto", "Perfect envido"],
    ["Ganá un envido querido con 33 siendo mano", "Win an accepted envido with 33 as the opener"],
    ONCE,
  ),
  feat(
    "not_even_halfway",
    ["Ni a las buenas", "Stuck in the lower half"],
    ["Ganá con los rivales todavía en las malas", "Win with your rivals still in the lower half"],
    ONCE,
  ),
  feat(
    "thrashing",
    ["Paliza", "Whitewash"],
    ["Ganá con los rivales en cero", "Win with your rivals at zero"],
    ONCE,
  ),
  feat(
    "by_a_hair",
    ["Por un pelo", "By a hair"],
    ["Ganá cuando a los rivales les faltaba un punto", "Win with your rivals one point short"],
    ONCE,
  ),
  feat(
    "back_from_the_dead",
    ["De entre los muertos", "Back from the dead"],
    ["Ganá después de ir perdiendo por 15", "Win after trailing by 15"],
    ONCE,
  ),
  feat(
    "duel_of_anchos",
    ["Duelo de anchos", "Duel of anchos"],
    [
      "Matá el ancho de basto de un rival con tu ancho de espadas",
      "Beat a rival's ancho of clubs with your ancho of swords",
    ],
    ONCE,
  ),
  feat(
    "famous_hand",
    ["La mano soñada", "The dream hand"],
    [
      "Recibí los dos anchos y el siete de espadas en la misma mano",
      "Be dealt both anchos and the seven of swords in one hand",
    ],
    ONCE,
  ),
];

/** The feats are of a whole match, by the rulebook's cards. */
const WHOLE_MATCH = 30;
const TRAILING = 15;
/** The feats that the engine itself notices, by the names it gives them. */
const SEEN = ["master_of_deceit", "perfect_envido", "duel_of_anchos", "famous_hand"];

type Stats = GameView["player_stats"][number];

export default {
  intro: {
    es: "Cuentan los partidos terminados, sin la ayuda del campeón.",
    en: "Finished matches count, without the champion's help.",
  },
  feats: {
    es: "Una sola vez, en un partido a 30: casi nunca pasan sin buscarlas.",
    en: "Just once, in a match to 30: they hardly ever happen unless you try.",
  },
  list: LIST,

  async deeds(view, { seats, bots }) {
    const team = view.seats[seats[0]].team;
    const won = view.result?.winner === team;
    const mine = view.player_stats.filter((p) => seats.includes(p.seat));
    const deeds: Deed[] = [];
    const add = (id: Glyph, n = 1) => n > 0 && deeds.push({ id, add: n });

    if (won) {
      add("winner");
      add(OF_FORMAT[view.format] as Glyph);
    }

    // Only for whoever did it the most at the table: a tie is the most too.
    const ifTheMost = (id: Glyph, count: (p: Stats) => number) => {
      const most = Math.max(...view.player_stats.map(count));
      for (const p of mine) if (count(p) === most) add(id, most);
    };
    ifTheMost("aggressive", (p) => p.quieros);
    ifTheMost("prudent", (p) => p.no_quieros);
    const calls = (p: Stats) => p.truco_calls + p.envido_calls;
    ifTheMost("loud", calls);
    for (const p of mine) add("bluffer", p.good_bluffs);

    // Who plays the whole team has nobody to make a signal to.
    const [me] = mine;
    if (won && mine.length === 1 && me.signal_turns) {
      if (me.signal_hands === me.signal_turns) add("truco_face");
      if (!me.signals) add("poker_face");
    }

    if (won) deeds.push(...(await beaten(view, team, bots)));

    if (view.target < WHOLE_MATCH) return deeds;
    const once = (id: Glyph, done: boolean) => done && deeds.push({ id, reach: 1 });
    for (const id of SEEN)
      once(
        id as Glyph,
        mine.some((p) => p.feats?.includes(id)),
      );
    if (won && mine.length) {
      const theirs = view.score[1 - team];
      once(
        "no_backing_down",
        mine.every((p) => !p.no_quieros && !p.decks),
      );
      once(
        "silent",
        mine.every((p) => !calls(p)),
      );
      once("not_even_halfway", theirs <= view.lower_half_max);
      once("thrashing", theirs === 0);
      once("by_a_hair", theirs === view.target - 1);
      once("back_from_the_dead", (mine[0].behind ?? 0) >= TRAILING);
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
    const met: Deed = { id: "know_them_all", meet: bot.key };
    const champion = place(bot.title);
    return champion ? [met, { id: "heads_up", reach: champion }] : [met];
  }
  const partners = view.seats.filter((s) => s.team === team).map((s) => bots[s.seat]);
  if (partners.some((name) => name && championLevel(name))) return [];
  // The whole team is worth what its weakest champion is.
  const weakest = Math.min(...rivals.map((name) => place(championLevel(name)?.title)));
  return weakest ? [{ id: "team_duel", reach: weakest }] : [];
}
