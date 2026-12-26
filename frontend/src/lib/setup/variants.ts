/**
 * The versions of truco people play (docs/truco-variants.md): sets of the table's variants with
 * a name, offered in Personalizar, and the variants one by one ($lib/setup/VariantsPage).
 * A version says nothing of how many play or of the rule mode.
 */
import type { ChainSetup } from "$lib/api/client";
import { chainKey, DEFAULT_SCORING, DEFAULT_TARGET, type ScoringPrefs } from "$lib/scoring";

export const VERSIONS = ["reglamento", "cordobes", "tucumano", "bonaerense", "mendocino"] as const;
export type VersionId = (typeof VERSIONS)[number];

/** The envido's chains where its cantos don't add up: the highest one is what it is worth. */
const FLAT: ChainSetup[] = [
  { chain: ["envido", "real_envido"], quiero: 3, no_quiero: null },
  { chain: ["envido", "envido", "real_envido"], quiero: 4, no_quiero: null },
];

type Version = Partial<Omit<ScoringPrefs, "chains">> & { flat?: boolean };

/** What each version changes from the reglamento. Without a `target`, the table keeps its own. */
const CHANGES: Record<VersionId, Version> = {
  reglamento: {},
  cordobes: { flor: true, falta: "puntero" },
  tucumano: { falta: "puntero", flat: true },
  bonaerense: { target: 40, flor: true, early_mazo: 2 },
  mendocino: { falta: "partido" },
};

const isFlat = (c: ChainSetup) =>
  FLAT.some(
    (f) => chainKey(f.chain) === chainKey(c.chain) && f.quiero === c.quiero && c.no_quiero == null,
  );

/** The envido doesn't add up along its chain. */
export const envidoFlat = (s: ScoringPrefs): boolean => s.chains.filter(isFlat).length === 2;

/** The points of the cantos changed by hand, past the envido that doesn't add up. */
export const ownChains = (s: ScoringPrefs): ChainSetup[] =>
  envidoFlat(s) ? s.chains.filter((c) => !isFlat(c)) : s.chains;

export function setEnvidoFlat(s: ScoringPrefs, flat: boolean): ScoringPrefs {
  const keys = new Set(FLAT.map((f) => chainKey(f.chain)));
  const rest = s.chains.filter((c) => !keys.has(chainKey(c.chain)));
  return { ...s, chains: flat ? [...rest, ...FLAT] : rest };
}

/** The version a table plays, or null for a mix of its own. */
export function versionOf(s: ScoringPrefs): VersionId | null {
  if (ownChains(s).length) return null;
  const found = VERSIONS.find((id) => {
    const { flat = false, target = s.target, ...rest } = CHANGES[id];
    const v = { ...DEFAULT_SCORING, ...rest };
    return (
      target === s.target &&
      flat === envidoFlat(s) &&
      v.falta === s.falta &&
      v.flor === s.flor &&
      v.early_mazo === s.early_mazo &&
      v.pica_pica === s.pica_pica
    );
  });
  return found ?? null;
}

/** The table set to a version. It keeps the partido's length, unless a version set it. */
export function withVersion(s: ScoringPrefs, id: VersionId): ScoringPrefs {
  const { flat = false, ...changes } = CHANGES[id];
  const now = versionOf(s);
  const target = now && CHANGES[now].target ? DEFAULT_TARGET : s.target;
  return setEnvidoFlat({ ...DEFAULT_SCORING, target, ...changes }, flat);
}

/** Each variant in play, as the i18n key that explains it (`variant.<key>`). */
export type VariantKey =
  "flor" | "falta.puntero" | "falta.partido" | "flat" | "mazo" | "diferencia";
export function variantsOf(s: ScoringPrefs): VariantKey[] {
  return [
    ...(s.flor ? (["flor"] as const) : []),
    ...(s.falta === "reglamento" ? [] : ([`falta.${s.falta}`] as const)),
    ...(envidoFlat(s) ? (["flat"] as const) : []),
    ...(s.early_mazo === 2 ? (["mazo"] as const) : []),
    ...(s.pica_pica === "diferencia" ? (["diferencia"] as const) : []),
  ];
}
