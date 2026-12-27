/**
 * The app on a phone, with a game of truco where the cards, the score and who plays are chosen.
 * The engine runs in the browser, so the page is given a copy of two of its files that take a
 * `stage`; nothing of this is in the app. When one of them changes, `STAGED` says what to look at.
 */
import { SITE, sleep } from "./kit.mjs";

/** Each file of the engine, and the text in it that gives way to another. */
const STAGED = {
  "truco/match.py": [
    [
      "class Match:\n",
      `import base64 as _b64, json as _json
STAGE = _json.loads(_b64.b64decode("%STAGE%"))


def _staged(text):
    from app.truco.cards import Suit
    suits = {"e": Suit.ESPADA, "b": Suit.BASTO, "o": Suit.ORO, "c": Suit.COPA}
    return Card(int(text[:-1]), suits[text[-1]])


class Match:
`,
    ],
    [
      "        self.score = [0, 0]\n",
      `        self.score = list(STAGE.get("score", [0, 0]))
        self.dealer = STAGE.get("dealer", self.dealer)
        self.staged = [dict(d) for d in STAGE.get("deals", [])]
`,
    ],
    [
      "            self.party = PartyRun(self.config.party, self.config)\n",
      `            self.party = PartyRun(self.config.party, self.config)
            if "party" in STAGE:
                self.party.deck = STAGE["party"]
`,
    ],
    [
      "                    cards[s].append(deck.pop())\n",
      `                    cards[s].append(deck.pop())
            if self.staged:
                want = {int(k): [_staged(c) for c in v] for k, v in self.staged.pop(0).items()}
                taken = {c for hand in want.values() for c in hand}
                deck = [c for c in shuffled_deck(self.rng) if c not in taken]
                for s in order:
                    cards[s] = want.get(s) or [deck.pop() for _ in range(3)]
`,
    ],
  ],
  "games/session.py": [
    [
      "        self.match = Match(rng=self.rng, config=config)\n",
      `        from app.games.characters import CHARACTER_NAMES, Character
        from app.truco.match import STAGE

        if "teams" in STAGE:
            self.team_names = tuple(STAGE["teams"])
        for seat, who in zip(self.seats, STAGE.get("who", [])):
            seat.character = Character(who)
            if seat.kind == "bot":
                seat.name = CHARACTER_NAMES[seat.character]
                seat.marker = None
        self.match = Match(rng=self.rng, config=config)
`,
    ],
  ],
};

/** The file as the page gets it: vite serves it as a module with its text, `export default "..."`. */
function staged(name, module, stage) {
  const [literal] = module.match(/"(?:[^"\\]|\\.)*"/s) ?? [];
  let text = JSON.parse(literal);
  for (const [from, to] of STAGED[name]) {
    if (text.split(from).length !== 2) throw Error(`${name} changed: no single ${from.trim()}`);
    text = text.replace(from, () => to);
  }
  text = text.replace("%STAGE%", Buffer.from(JSON.stringify(stage)).toString("base64"));
  return `export default ${JSON.stringify(text)}`;
}

/**
 * A phone with nothing open yet.
 *  - `stage`: `score`, `dealer`, `who` plays, the `teams`' names, the `deals` ("7e" is the seven
 *    of espadas), by seat, and Modo Fiesta's `party` cards.
 *  - `keep`: what else is in its localStorage.
 */
export async function phone(browser, { lang = "es", scale = 3, profile = {}, stage, keep = {} }) {
  const context = await browser.newContext({
    viewport: { width: 412, height: 732 },
    deviceScaleFactor: scale,
    isMobile: true,
    hasTouch: true,
    locale: lang === "es" ? "es-AR" : "en-US",
  });
  if (stage)
    for (const name of Object.keys(STAGED))
      await context.route(
        (url) => url.pathname.endsWith(name),
        async (route) => {
          const response = await route.fetch();
          await route.fulfill({ response, body: staged(name, await response.text(), stage) });
        },
      );
  const me = {
    name: lang === "es" ? "Vos" : "You",
    character: "cazadora",
    muted: true,
    cheers: false,
    ...profile,
  };
  const kept = { profile: JSON.stringify(me), locale: lang, theme: "night", ...keep };
  await context.addInitScript((kept) => {
    if (sessionStorage.getItem("staged")) return;
    sessionStorage.setItem("staged", "1");
    for (const [key, value] of Object.entries(kept)) localStorage.setItem(key, value);
  }, kept);
  const page = await context.newPage();
  page.on("pageerror", (error) => console.log("  in the page:", error.message.slice(0, 200)));
  return page;
}

/** Starts a local game of `format` ("1 v 1"), after `before` has set it up. */
export async function start(page, format, before) {
  await page.goto(`${SITE}/truco/local`);
  await page.getByText(format, { exact: true }).click({ timeout: 60_000 });
  await sleep(300);
  await before?.();
  await page.getByText(/^(Empezar|Start|Deal|Play)$/).first().click(); // prettier-ignore
  await page.waitForURL(/play\/local/, { timeout: 90_000 });
}

/** What the player can do now: the cards in the hand, and the names of the buttons. */
export const legal = (page) =>
  page.evaluate(() => {
    const names = (selector) =>
      [...document.querySelectorAll(selector)]
        .filter((b) => !b.disabled)
        .map((b) => b.getAttribute("aria-label") || b.textContent.trim());
    return { cards: names(".hand button"), moves: names(".panel button.move") };
  });

/** Presses a button of the panel, if it is there. */
export const press = (page, name) =>
  page.evaluate((name) => {
    const button = [...document.querySelectorAll(".panel button.move")].find(
      (b) => !b.disabled && (b.getAttribute("aria-label") || b.textContent.trim()) === name,
    );
    button?.click();
  }, name);

/** Whether what is asked is an envido, and not a truco. */
export const askedEnvido = (page) =>
  page.evaluate(() =>
    /envido/i.test(document.querySelector(".border-amber-400")?.textContent ?? ""),
  );

/** Waits until `ready` of what is legal is true. */
export async function until(page, ready, ms = 60_000) {
  for (const from = Date.now(); Date.now() - from < ms; await sleep(100)) {
    const now = await legal(page);
    if (await ready(now)) return now;
  }
  throw Error("it never came");
}
