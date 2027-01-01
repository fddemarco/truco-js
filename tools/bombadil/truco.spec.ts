/**
 * What Bombadil (https://antithesishq.github.io/bombadil) tries at a truco table, and what has to
 * hold whatever it does. `fuzz.mjs` runs it; docs/experiments.md says how to read what it finds.
 *
 * Each run sits at the table its address says (`?table=7`, `tableNumber`), offline, and plays with clicks, double clicks, keys and
 * drags, between reloads, menus and resizes. The engine's log in the page is the truth: the screen
 * is held against it, and `referee.ts` holds it against the reglamento.
 */
import { always, eventually, now } from "@antithesishq/bombadil";
import {
  actions,
  extract,
  getFingerprint,
  registerCustomAction,
  weighted,
  type ActionTemplate,
} from "@antithesishq/bombadil/browser";
import { clicks } from "@antithesishq/bombadil/browser/defaults/actions";
import { judge, type Entry, type Rules, type Scoring } from "./referee.ts";
import versions from "./versions.json";

export {
  noConsoleErrors,
  noHttpErrorCodes,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
} from "@antithesishq/bombadil/browser/defaults/properties";

// --- what is read from the page --------------------------------------------------------------

type Setup = Rules & {
  number: number;
  version: string;
  wholeTeam: boolean;
  animations: number;
  bot: string;
};
const SETUP = "bombadil:setup";

const setup = extract(
  (s) =>
    JSON.parse(
      s.window.sessionStorage.getItem(SETUP) ?? "null",
    ) as Setup | null,
);
const path = extract((s) => s.window.location.pathname);
const line = (e: Entry) => `${e.event} ${JSON.stringify(e.fields)}`;
/** The log of the partido on screen: the tab keeps the ones before it too. */
const logs = (w: Window) =>
  ((w as unknown as { __trucoLogs?: Entry[] }).__trucoLogs ?? []).filter((e) =>
    w.location.pathname.endsWith(`/${e.fields.game_id}`),
  );

const LATE_MS = 1000;
function isLate(entries: Entry[], i: number): boolean {
  const at = (e: Entry) => Date.parse((e as Entry & { ts: string }).ts);
  const moved = (e: Entry) => /^game\.(action|dealt)$/.test(e.event);
  return entries
    .slice(0, i)
    .some((e) => moved(e) && at(entries[i]) - at(e) < LATE_MS);
}

const engine = extract((s) => {
  const rules = JSON.parse(s.window.sessionStorage.getItem(SETUP) ?? "null") as Setup | null;
  const entries = logs(s.window);
  const last = (event: string) => entries.findLast((e) => e.event === event)?.fields;
  // What each seat played, mano by mano. The screen may be manos behind: bots play on.
  const manos: Record<string, string[]>[] = [];
  for (const { event, fields } of entries) {
    if (event === "game.dealt") manos.push({});
    if (event === "game.action" && fields.kind === "jugar" && manos.length)
      (manos.at(-1)![String(fields.seat)] ??= []).push(String(fields.card));
  }
  // A reload empties the log: then the screen may show a mano that isn't in it.
  const whole = entries.some((e) => e.event === "game.dealt" && e.fields.hand_number === 1);
  return {
    wrong: rules ? judge(entries, rules) : [],
    score: (last("game.mano_finished")?.score ?? null) as string | null,
    played: whole ? manos.slice(-8) : null,
    // The voice's model is downloaded apart (`pnpm vosk-model`), so it may not be there.
    broken: entries
      .filter((e) => /^(?!voice).*_failed$|loop_cap/.test(e.event))
      .map(line),
    // A move that came right after another is late, not wrong: the app keeps quiet about it.
    refused: entries.filter((e, i) => /_rejected$/.test(e.event) && !isLate(entries, i)).map(line),
    // Not checked: what had just happened, to read a violation by.
    recent: entries.filter((e) => e.event.startsWith("game.")).slice(-12).map(line),
  };
}); // prettier-ignore

const table = extract(({ document, window }) => {
  const scene = document.querySelector('[data-testid="scene"]');
  if (!scene) return null;
  const all = (selector: string) => [...scene.querySelectorAll(selector)];
  const name = (e: Element) =>
    e.getAttribute("aria-label") ?? e.getAttribute("alt") ?? "";
  const shown = (e: Element) => !e.closest("[data-off], [inert], .hidden");
  const score = [0, 1].map(
    (t) =>
      scene.querySelector(
        `[data-testid="score-${t}"], [data-testid="phone-score-${t}"]`,
      )?.textContent,
  );
  // The controls that must be in the window, whole: the moves and the hand.
  const outside = all(".panel button, [data-testid=hand-card]")
    .filter(shown)
    .filter((e) => {
      const r = e.getBoundingClientRect();
      // A card rises and turns when it is pointed at, and a button has its shadow.
      const slack = e.matches("[data-testid=hand-card]") ? r.width / 2 : 3;
      return (
        r.width > 0 &&
        (r.left < -slack ||
          r.top < -slack ||
          r.right > window.innerWidth + slack ||
          r.bottom > window.innerHeight + r.height / 2)
      );
    });
  // What takes the touch meant for a move: the hand over the panel, or the panel over the hand. Not
  // the rarer moves of the interactive, which open on top of the cards (docs/ui-decisions/).
  const over = !!scene.querySelector('[data-testid="more-moves"]');
  const under = (over ? [] : all(".panel button, [data-testid=hand-card]"))
    .filter(shown)
    .filter((e) => {
      const r = e.getBoundingClientRect();
      const card = e.matches("[data-testid=hand-card]");
      const x = r.left + r.width * (card ? 0.3 : 0.5); // a card's left part shows under the next
      const top = document.elementFromPoint(x, r.top + r.height / 2);
      return (
        r.width > 0 &&
        !!top?.closest(
          card ? "[data-testid=actions]" : "[data-testid=hand-card]",
        )
      );
    });
  return {
    score: JSON.stringify(score.map(Number)),
    hand: all('[data-testid="hand-card"]').map(name),
    stacks: Object.fromEntries(
      all('[data-testid^="stack-"]').map((e) => [
        e.getAttribute("data-testid")!.slice(6),
        [...e.querySelectorAll("img")].map(name),
      ]),
    ),
    canMove:
      all(".move:not(:disabled), [data-testid=hand-card]:not(:disabled)")
        .length > 0,
    over: !!document.querySelector('[data-testid="game-over"], [id^="end-"]'),
    covered: !!document.querySelector('[role="dialog"]:not([data-off])'),
    outside: outside.map((e) => name(e) || (e.textContent?.trim() ?? "")),
    under: under.map((e) => name(e) || (e.textContent?.trim() ?? "")),
    size: `${window.innerWidth}x${window.innerHeight}`,
    alert:
      document.querySelector("p.fixed[role=alert]")?.textContent?.trim() ??
      null,
  };
});

// --- what has to hold ------------------------------------------------------------------------

/** The engine plays by the reglamento. */
export const playsByTheReglamento = always(
  () => engine.current.wrong.length === 0,
);

/** No bot breaks. */
export const noBotBreaks = always(() => engine.current.broken.length === 0);

/** Nothing the screen offers is refused by the engine once it is pressed. */
export const nothingIsRefused = always(
  () => engine.current.refused.length === 0,
);

/** The player never sees the red banner of an error: there is no server to lose. */
export const noErrorBanner = always(() => !table.current?.alert);

/** A card is in one place: a hand or a pile, once (5.1). */
export const aCardIsInOnePlace = always(() => {
  if (!table.current) return true;
  const { hand, stacks } = table.current;
  const cards = [...hand, ...Object.values(stacks).flat()];
  return new Set(cards).size === cards.length;
});

/** Nobody has more than three cards (5.5). */
export const noMoreThanThreeCards = always(() => {
  if (!table.current) return true;
  const { hand, stacks } = table.current;
  return hand.length <= 3 && Object.values(stacks).every((s) => s.length <= 3);
});

/** The piles are of one mano, and have what each player played in it, as the engine says. */
export const pilesAreWhatWasPlayed = always(() => {
  const { played } = engine.current;
  const piles = Object.entries(table.current?.stacks ?? {}).filter(
    ([, cards]) => cards.length,
  );
  if (!played || !piles.length) return true;
  return played.some((mano) =>
    // "Dorso": a card that lies face down.
    piles.every(([seat, cards]) =>
      cards.every((c) => c === "Dorso" || mano[seat]?.includes(c)),
    ),
  );
});

/** The scoreboard catches up with the engine. */
export const scoreboardCatchesUp = always(
  now(() => {
    const score = engine.current.score?.replaceAll(" ", "") ?? null;
    return !!table.current && score !== null && score !== table.current.score;
  }).implies(
    eventually(
      () =>
        !table.current ||
        engine.current.score === null ||
        engine.current.score.replaceAll(" ", "") === table.current.score,
    ).within(20, "seconds"),
  ),
);

/** The table never gets stuck: sooner or later the player can move, or the partido is over. */
export const theTableGoesOn = always(
  now(() => !!table.current && !table.current.canMove).implies(
    eventually(
      () => !table.current || table.current.canMove || table.current.over,
    ).within(30, "seconds"),
  ),
);

/** The moves and the hand are always in the window (docs/table-design.md). */
export const controlsStayInTheWindow = always(
  () => !table.current?.outside.length,
);

/** The moves and the hand don't cover each other. */
export const controlsDontOverlap = always(() => !table.current?.under.length);

// --- what it does ------------------------------------------------------------------------------

/** Sits at a table with these settings, as the app would have kept them. Not through the menus:
 * the run is for the table, and they would take most of it. */
const sitDown = registerCustomAction(
  "sitDown",
  async (_document, window, choice) => {
    const {
      players,
      strict,
      target,
      scoring,
      redondas,
      wholeTeam,
      animations,
      bot,
    } = choice as Setup;
    const keep = (key: string, value: unknown) =>
      window.localStorage.setItem(
        key,
        typeof value === "string" ? value : JSON.stringify(value),
      );
    const size = players;
    const mode = strict ? "strict" : "interactive";
    keep("profile", {
      name: "Bombadil",
      character: "cazadora",
      muted: true,
      wholeTeam,
      timing: { animations, cantoMs: animations > 4 ? 200 : 550, senaMs: 100 },
      scoring: { ...scoring, target },
    });
    keep("tableSetup", {
      size,
      soloRedondas: redondas,
      mode,
      bots: { [size]: bot },
    });
    // Off for players while there is no online play: a build that has it listens to this (/dev).
    if (!strict)
      keep("flags.draft", {
        draft: { features: { interactive: { site: true } } },
      });
    keep("locale", "es");
    keep("log:level", "info");
    window.sessionStorage.setItem(SETUP, JSON.stringify(choice));
    window.location.assign("/truco/local");
  },
);

const CELLS = ([2, 4, 6] as const).flatMap((players) =>
  Object.entries(versions as Record<string, Scoring>).map(
    ([version, scoring]) => ({
      players,
      version,
      scoring,
    }),
  ),
);
const STRICT = 8 * CELLS.length;
/** Table `n`: the first 15 are each size in each version, and the next ones those again, with
 * another mix of the rest. From 120 on, all of them again in the interactive mode. */
function tableNumber(n: number): Setup {
  const cell = CELLS[n % CELLS.length];
  const mix = Math.floor(n / CELLS.length) + (n % CELLS.length);
  const many = cell.players > 2;
  return {
    ...cell,
    number: n,
    strict: n < STRICT,
    target: cell.scoring.target ?? (mix & 1 ? 15 : 30),
    redondas: many && !!(mix & 2),
    wholeTeam: many && !!(mix & 4),
    animations: mix & 1 ? 5 : 2,
    bot: "",
  };
}
/** The first is the one the address says, and the next has the same version and size. */
const first = extract(({ window }) =>
  Number(new URLSearchParams(window.location.search).get("table") ?? 0),
);
const another = () =>
  sitDown(
    tableNumber(
      setup.current
        ? ((setup.current.number + CELLS.length) % STRICT) +
            (setup.current.strict ? 0 : STRICT)
        : first.current,
    ),
  );

const startButton = extract(({ document, window }) => {
  if (window.location.pathname !== "/truco/local") return null;
  const button = document.querySelector("footer button:not(:disabled)");
  if (!button) return null;
  button.scrollIntoView({ block: "center" });
  const r = button.getBoundingClientRect();
  return {
    fingerprint: getFingerprint(button),
    point: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
  };
});

/** The moves that can be made now: the cards, and the buttons of the panel. */
const moves = extract(({ document }) =>
  [
    ...document.querySelectorAll(
      '[data-testid="hand-card"], .panel button, .mate-arrow',
    ),
  ]
    .filter(
      (b) =>
        !(b as HTMLButtonElement).disabled && !b.closest("[data-off], [inert]"),
    )
    .map((b) => {
      const r = b.getBoundingClientRect();
      // A card shows its left part under the next one.
      const x =
        r.left + r.width * (b.matches("[data-testid=hand-card]") ? 0.3 : 0.5);
      return {
        fingerprint: getFingerprint(b),
        point: { x, y: r.top + r.height / 2 },
        card: b.matches("[data-testid=hand-card]"),
        // Always there, whoever's turn it is: the señas and the arrows to a mate's hand.
        idle: b.matches("[data-testid=sena-button], .mate-arrow"),
      };
    }),
);

const press = actions(() =>
  moves.current
    .filter((m) => !m.idle)
    .map(({ fingerprint, point }) => ({ Click: { fingerprint, point } })),
);
/** Always offered, so with the moves it would be most of what is pressed. */
const idle = actions(() =>
  moves.current
    .filter((m) => m.idle)
    .map(({ fingerprint, point }) => ({ Click: { fingerprint, point } })),
);
/** A nervous finger. */
const doublePress = actions(() =>
  moves.current.map(({ fingerprint, point }) => ({
    DoubleClick: { fingerprint, point },
  })),
);
const drag = actions(() =>
  moves.current
    .filter((m) => m.card)
    .map(({ point }) => ({
      MouseDrag: {
        from: point,
        to: { x: point.x, y: point.y - 260 },
        steps: 5,
        delayMillis: 5,
      },
    })),
);
/** The keys of `lib/keys.ts`: the letters, the señas' numbers, Tab and Escape. */
const keys = actions(() =>
  [..."SDFEWRTGBAQZXCVYH12345678"]
    .map((k) => k.charCodeAt(0))
    .concat(9, 27, 37, 39)
    .map((code) => ({ PressKey: { code } })),
);
/** The devices of docs/table-design.md, and a window between them. */
const resize = actions(() =>
  [[360, 640], [412, 732], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]].map(
    ([width, height]): ActionTemplate => ({ SetViewport: { width, height } }),
  ),
); // prettier-ignore

/** A way out of the table. Not the defaults: with `reload` left out, the weight goes to Back. */
const leave = weighted([
  [8, "Reload" as const],
  [1, "Back" as const],
]);

const atTable = () => path.current.startsWith("/play/");

// Most of a mano is the bots': then it waits. What ends or covers the partido is rare, or no
// partido would get past its first manos.
export const play = weighted([
  [1000, actions(() => (setup.current ? [] : [another()]))],
  [1000, actions(() => (setup.current && startButton.current ? [{ Click: startButton.current }] : []))],
  [600, press.when(atTable)],
  [60, doublePress.when(atTable)],
  [60, drag.when(atTable)],
  [60, idle.when(atTable)],
  [60, keys.when(atTable)],
  [15, clicks.when(atTable)],
  [6, resize.when(atTable)],
  [1, leave.when(atTable)],
  [300, actions(() => (setup.current ? ["Wait"] : []))],
  // Anywhere else (the partido ended, or a link took it away), another table.
  [100, actions(() => (setup.current && !atTable() && path.current !== "/truco/local" ? [another()] : []))],
]); // prettier-ignore
