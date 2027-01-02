/**
 * The team bots a table offers, by name only (node-safe: the bot lab imports it to rate them):
 * a core × a fair signal layer, `team:<core>@<layer>`, and the champion, `team:champion`, at its
 * levels. See teams.ts.
 */
import type { Title } from "./titles.ts";

export type Label = { es: string; en: string };

type Option = { key: string; label: Label; hint: Label; marker?: string };

/** The cores: how a seat plays its own cards and calls. */
export const TEAM_CORES: Option[] = [
  {
    key: "sheriff",
    marker: "shield",
    label: { es: "Sheriff", en: "Sheriff" },
    hint: {
      es: "Paga para ver y castiga los faroles. El estilo más fuerte.",
      en: "Pays to see and punishes bluffs. The strongest style.",
    },
  },
  {
    key: "caller",
    marker: "bell",
    label: { es: "Pagador", en: "Caller" },
    hint: { es: "Casi siempre quiere.", en: "Almost always says quiero." },
  },
  {
    key: "thrifty",
    marker: "key",
    label: { es: "Ahorrativo", en: "Thrifty" },
    hint: {
      es: "Canta con cartas altas y gana con la justa.",
      en: "Sings on strong cards and wins with the cheapest card.",
    },
  },
  {
    key: "tidy",
    marker: "hexagon",
    label: { es: "Prolijo", en: "Tidy" },
    hint: { es: "Juego equilibrado.", en: "Balanced play." },
  },
  {
    key: "envido-lover",
    marker: "heart",
    label: { es: "Envidioso", en: "Envido lover" },
    hint: { es: "Siempre canta y quiere el envido.", en: "Always sings and wants the envido." },
  },
  {
    key: "bluffer",
    marker: "moon",
    label: { es: "Mentiroso", en: "Bluffer" },
    hint: { es: "Farolea seguido.", en: "Bluffs often." },
  },
  {
    key: "cautious",
    marker: "anchor",
    label: { es: "Cauteloso", en: "Cautious" },
    hint: {
      es: "Nunca envido; truco solo con lo mejor.",
      en: "No envido; truco only on the best.",
    },
  },
  {
    key: "random",
    marker: "clover",
    label: { es: "Al azar", en: "Random" },
    hint: { es: "Cualquier jugada legal.", en: "Any legal move." },
  },
];

/** The signal layers: what a seat tells its partners and how it reads them. `as` is what it adds to the
 * name of a style (`teamBotName`). */
export const TEAM_LAYERS: (Option & { as: Label })[] = [
  {
    key: "live",
    as: { es: "atento", en: "Watchful" },
    label: { es: "En vivo", en: "Live" },
    hint: {
      es: "Cada ronda muestra su mejor carta y buen envido; se apoya en lo que muestran los compañeros. El más fuerte.",
      en: "Each round shows its best card and good envido; leans on what partners show. The strongest.",
    },
  },
  {
    key: "lean",
    as: { es: "confiado", en: "Trusting" },
    label: { es: "Socio que se apoya", en: "Leaning partner" },
    hint: {
      es: "Como Socio, y juega bajo si un compañero que juega después mostró una carta ganadora.",
      en: "Like Partner, and plays low if a partner playing later showed a winning card.",
    },
  },
  {
    key: "partner",
    as: { es: "compañero", en: "Friendly" },
    label: { es: "Socio", en: "Partner" },
    hint: {
      es: "Muestra su mejor carta una vez por mano, lee a sus compañeros y las señas rivales que ve.",
      en: "Shows its best card once a hand, reads its partners and the rivals' signals it sees.",
    },
  },
  {
    key: "liar",
    as: { es: "mentiroso", en: "Lying" },
    label: { es: "Socio mentiroso", en: "Lying partner" },
    hint: {
      es: "Con mano floja a veces muestra una brava que no tiene: engaña a rivales y compañeros.",
      en: "With a weak hand it sometimes shows a top card it lacks: fools rivals and partners.",
    },
  },
  {
    key: "mute",
    as: { es: "callado", en: "Quiet" },
    label: { es: "Callado", en: "Quiet" },
    hint: { es: "Lee señas pero no hace ninguna.", en: "Reads signals but makes none." },
  },
  {
    key: "alone",
    as: { es: "solitario", en: "Lone" },
    label: { es: "Sin señas", en: "No signals" },
    hint: {
      es: "Ni hace ni lee señas: juega solo.",
      en: "Neither makes nor reads signals: plays alone.",
    },
  },
];

/**
 * The champion with partners, a trained net (`bots/teamdeep.ts`), at the 1 v 1 champion's
 * levels: what each one forgets and gets wrong is in `levels.ts`, by the number in its key. The key
 * names no net: the table's size says which one plays (`teamChampions.ts`), and a game goes on
 * after a promotion.
 */
export const TEAM_CHAMPION: {
  marker: string;
  levels: { key: string; title: Title }[];
} = {
  marker: "crown",
  levels: [
    { key: "team:champion", title: "world" },
    { key: "team:champion~10", title: "national" },
    { key: "team:champion~25", title: "provincial" },
    { key: "team:champion~50", title: "neighborhood" },
  ],
};

/**
 * The other trained nets a table with partners offers: former champions, each with a way of its
 * own, kept for the menus and the story. To add one: its nets, a table size each (`pnpm lab team
 * offer <net> --as <key>`), and its line here; then `pnpm lab team roster`. Its name is
 * `team:<key>` everywhere, and `team:<key>~50` is a weaker level (`levels.ts`), which only the
 * story asks for. They use signals, whoever is in front.
 */
export const TEAM_NETS: Omit<Option, "hint">[] = [
  {
    key: "falta-lover",
    marker: "flame",
    label: { es: "Faltero", en: "Falta lover" },
  },
  {
    key: "classic",
    marker: "sun",
    label: { es: "Clásico", en: "Classic" },
  },
  {
    key: "brawler",
    marker: "bolt",
    label: { es: "Peleador", en: "Brawler" },
  },
];

/** The net a name asks for (`team:falta-lover`, `team:falta-lover~50`), and its level. */
export function teamNet(key: string): { net: (typeof TEAM_NETS)[number]; level?: string } | null {
  const [, id, level] = /^team:([a-z-]+)(?:~(\d+))?$/.exec(key) ?? [];
  const net = TEAM_NETS.find((n) => n.key === id);
  return net ? { net, level } : null;
}

/** The names of the nets on offer, each at its best. */
export const TEAM_NET_KEYS = TEAM_NETS.map((n) => `team:${n.key}`);

/**
 * The champion is of two kinds, trained apart
 * (docs/adr/2026-12-28-two-kinds-of-team-champion.md): `team:champion` tells its partners what it
 * holds by signals, and `team:shared` sees all of its team's cards, for whoever plays a whole team
 * alone. Menus, the story and what is saved speak only of `team:champion`: the table says which
 * kind sits (`$lib/setup/bots`).
 */
const SIGNALS_KIND = "team:champion";
const SHARED_KIND = "team:shared";

export const isShared = (key: string): boolean => key.split("~")[0] === SHARED_KIND;

/** The champion's level `key` in the kind that sees its team's cards; any other bot as it is. */
export const sharedKey = (key: string): string =>
  championLevel(key) ? key.replace(SIGNALS_KIND, SHARED_KIND) : key;

/** The other way round: the name the menus know it by. */
export const signalsKey = (key: string): string =>
  isShared(key) ? key.replace(SHARED_KIND, SIGNALS_KIND) : key;

/** The champion's level a `client_bot` name asks for, of either kind, if it is one. */
export function championLevel(key: string) {
  return TEAM_CHAMPION.levels.find((l) => l.key === signalsKey(key));
}

export const DEFAULT_CORE = "sheriff";
export const DEFAULT_LAYER = "live";

/** The `client_bot` name of a combination. */
export function teamKey(core: string, layer: string): string {
  return `team:${core}@${layer}`;
}

/** What a player calls a combination: "Sheriff bluffer", "Lying Sheriff". No two are alike. */
export function teamBotName(core: string, layer: string, locale: keyof Label): string {
  const style = TEAM_CORES.find((c) => c.key === core)?.label[locale] ?? core;
  // Two ways of lying: in the calls and in the signals.
  if (core === "bluffer" && layer === "liar" && locale === "es") return `${style} doble`;
  const as = TEAM_LAYERS.find((l) => l.key === layer)?.as[locale] ?? layer;
  return locale === "es" ? `${style} ${as}` : `${as} ${style}`;
}

/** The bot lab's name for a combination (`lab/team.ts`): `local-<style>@<layer>`. */
export function labName(core: string, layer: string): string {
  return `${core === "random" ? "team-random" : `local-${core}`}@${layer}`;
}

/** The marker a team bot wears when its build has none: its style's. */
export function coreMarker(core: string): string | null {
  return TEAM_CORES.find((c) => c.key === core)?.marker ?? null;
}
