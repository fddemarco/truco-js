/** How a truco table is set up: its formats, the points of each canto, the champion's
 * whispers, and the rated and team bots that play from this browser. */
import { api, type BotPreset, type GameOptions } from "$lib/api/client";
import { speedOf } from "$lib/animation";
import { dicePool } from "$lib/bots/dice";
import { loadTeamBots } from "$lib/bots/teams";
import { flags } from "$lib/flags";
import { drawTeamNames } from "$lib/game";
import { i18n, t } from "$lib/i18n.svelte";
import { profile, updateProfile } from "$lib/profile.svelte";
import { saveAssisted } from "$lib/table/storage";
import { botCard, botGroups, botSeat, championOf, shortlist, type BotSources } from "./bots";
import { partyOf, type BotMenu, type BotSeat, type Field, type SetupGame } from "./game";
import { change, read, scoringInPlay, toOptions, withScoring } from "./options";
import PointsPage from "./PointsPage.svelte";
import {
  ownChains,
  VERSIONS,
  versionOf,
  variantsOf,
  withVersion,
  type VersionId,
} from "./variants";
import VariantsPage from "./VariantsPage.svelte";
import { loadSetup, saveSetup, SIZES, versus, type Size, type TableSetup } from "./setup";

// The bots built in this browser, and the server's own (known once they arrive).
let saved = $state(loadTeamBots());
let presets = $state<BotPreset[]>([]);

/** The champion whispers at a strict table, one against one. */
const canWhisper = (options: GameOptions) => {
  const { size, mode } = read(options).setup;
  return size === 2 && mode === "strict" && partyOf(options) === "off";
};

/** With partners, on this device, this player can play for them too. */
const playsTeam = (options: GameOptions) => read(options).setup.size > 2 && profile.wholeTeam;

function bots(options: GameOptions): BotMenu {
  const { size } = read(options).setup;
  const src: BotSources = { size, locale: i18n.locale, saved, presets };
  const champion = championOf(size);
  const card = (choice: string) => botCard(choice, src);
  return {
    key: String(size),
    champion,
    card,
    describe(choice) {
      const { name = "", sub, elo } = card(choice) ?? {};
      return {
        title: name,
        sub: [sub, elo && t("play.elo", { elo })].filter(Boolean).join(" · "),
      };
    },
    // A style shows no seña layer here: only its best one is listed.
    short: shortlist(src).map((b) => (b.value.includes("@") ? { ...b, sub: undefined } : b)),
    groups: (chosen) => botGroups(src, chosen),
    more: true,
    builds: size > 2,
    dice: dicePool(size === 2 ? "rated" : "team"),
    seat: (choice) => botSeat(choice, src) as BotSeat,
    choiceOf: (bot) => (size === 2 && !bot.startsWith("preset:") ? `rated:${bot}` : bot),
  };
}

export const TRUCO: SetupGame<GameOptions> = {
  id: "truco",
  name: "truco",
  load() {
    const kept = loadSetup();
    const last = flags.party ? kept : { ...kept, party: "off" as const };
    const rest = { team_names: drawTeamNames(), speed: speedOf(profile.timing) };
    return { options: toOptions(last, profile.scoring, rest), bots: last.bots };
  },
  save: (last) => saveSetup({ ...read(last.options).setup, bots: last.bots }),

  sizes: () => SIZES.map((size) => ({ value: size, label: versus(size) })),
  size: (options) => read(options).setup.size,
  resize: (options, size) => change(options, { size: size as Size }),
  places: (options) => read(options).setup.size,
  teams: () => true,
  teamNames: ({ team_names }) => [team_names?.[0] ?? "", team_names?.[1] ?? ""],
  renameTeams: (options, team_names) => ({ ...options, team_names }),

  title: (options) => versus(read(options).setup.size),
  facts(options) {
    const { setup } = read(options);
    const scoring = scoringInPlay(options);
    const redondas = setup.size > 2 && setup.soloRedondas;
    const version = versionOf(scoring);
    return [
      ...(version === "reglamento"
        ? []
        : [version ? t(`version.${version}`) : t("setup.ownVariants")]),
      ...(redondas ? [t("setup.onlyRedondas")] : []),
      t(redondas ? "setup.alsoTo" : "setup.to", { target: scoring.target }),
      t(`play.modeTitle.${setup.mode}`).toLocaleLowerCase(i18n.locale),
      ...(ownChains(scoring).length ? [t("setup.ownPoints")] : []),
    ];
  },
  fields(options, local) {
    const { setup, scoring } = read(options);
    // The usual lengths, and the one set in the points page when it is another.
    const targets = [...new Set([15, 30, scoring.target])].sort((a, b) => a - b);
    const fields: Field<GameOptions>[] = [
      {
        id: "target",
        kind: "choice",
        label: t("setup.target"),
        options: targets.map((n) => ({ value: n, label: String(n) })),
        value: scoring.target,
        changed: scoring.target !== 30,
        set: (target) => withScoring(options, { ...scoring, target: Number(target) }),
      },
      {
        id: "mode",
        kind: "choice",
        label: t("setup.rules"),
        hint: t(`setup.rules.${setup.mode}`),
        options: (["strict", "interactive"] as const).map((m) => ({
          value: m,
          label: t(`play.modeTitle.${m}`),
        })),
        value: setup.mode,
        changed: setup.mode !== "strict",
        set: (mode) => change(options, { mode: mode as TableSetup["mode"] }),
      },
    ];
    if (setup.size > 2)
      fields.unshift({
        id: "redondas",
        kind: "toggle",
        label: t("setup.onlyRedondas"),
        hint: t("setup.onlyRedondasHint"),
        on: setup.soloRedondas,
        changed: setup.soloRedondas,
        set: (soloRedondas) => change(options, { soloRedondas }),
      });
    if (local && setup.size > 2)
      fields.unshift({
        id: "team",
        kind: "toggle",
        label: t("setup.wholeTeam"),
        hint: t("setup.wholeTeamHint"),
        on: profile.wholeTeam,
        changed: profile.wholeTeam,
        set(wholeTeam) {
          updateProfile({ wholeTeam }); // this player's, not the table's
          return options;
        },
      });
    if (local && canWhisper(options))
      fields.push({
        id: "whispers",
        kind: "toggle",
        label: t("play.whispers"),
        hint: t("setup.whispersHint"),
        on: profile.whispers,
        set(whispers) {
          updateProfile({ whispers }); // this player's, not the table's
          return options;
        },
      });
    const played = scoringInPlay(options);
    const version = versionOf(played);
    fields.unshift({
      id: "version",
      kind: "presets",
      label: t("setup.version"),
      hint: version ? t(`version.${version}.hint`) : t("version.own.hint"),
      options: VERSIONS.map((v) => ({ value: v, label: t(`version.${v}`) })),
      value: version,
      changed: version !== "reglamento",
      set: (v) => withScoring(options, withVersion(scoring, v as VersionId)),
    });
    const variants = variantsOf(played);
    fields.push({
      id: "variants",
      kind: "page",
      label: t("setup.variants"),
      hint: variants.length
        ? variants.map((v) => t(`variant.${v}.name`)).join(", ")
        : t("setup.variantsNone"),
      changed: variants.length > 0,
      page: VariantsPage,
    });
    fields.push({
      id: "points",
      kind: "page",
      label: t("setup.points"),
      hint: ownChains(scoring).length ? t("setup.pointsOwn") : t("setup.pointsUsual"),
      changed: ownChains(scoring).length > 0,
      page: PointsPage,
    });
    return fields;
  },
  get party() {
    return flags.party ? { intro: () => t("play.party.intro") } : null;
  },

  bots,
  sharesDevice: false, // the cards are hidden: passing the phone at each turn was too slow
  wholeTeam: playsTeam,
  table(options, seats) {
    const names = (options.team_names ?? []).map((n) => n.trim());
    const team_names = names.length && names.every(Boolean) ? names : null;
    return { path: "/api/games", body: { ...options, team_names, seats } };
  },
  prepare() {
    saved = loadTeamBots();
    if (!presets.length)
      void api.GET("/api/bots/presets").then(
        (r) => (presets = r.data ?? []),
        () => {},
      );
  },
  created(id, options) {
    if (canWhisper(options) && profile.whispers) saveAssisted(id, "whisper");
  },
};
