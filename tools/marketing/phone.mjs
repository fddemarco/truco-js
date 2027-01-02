/**
 * The app on a phone, with a game of truco where the cards, the score and who plays are chosen.
 * The engine runs in the browser, so the page is given a copy of the file that registers it
 * that takes a `stage`; nothing of this is in the app.
 */
import { SITE, sleep } from "./kit.mjs";

/** What registers the engine, and the text in it that gives way to another. */
const ENGINE = "truco/offline.ts";
const CREATE = "create: createTable";

/** In the page: the table with what `stage` says, and its next deals. */
function dress(table, stage, labels) {
  const SUITS = { e: "sword", b: "club", o: "coin", c: "cup" };
  const card = (text) => ({
    number: Number(text.slice(0, -1)),
    suit: SUITS[text.at(-1)],
  });
  const { match, seats } = table;
  if (stage.teams) table.teamNames = stage.teams;
  if (stage.score) match.score = stage.score;
  match.dealer = stage.dealer ?? match.dealer;
  (stage.who ?? []).forEach((who, i) => {
    seats[i].character = who;
    if (seats[i].kind === "bot")
      Object.assign(seats[i], { name: labels[who].en, marker: null });
  });
  const deals = [...(stage.deals ?? [])];
  // On the prototype: what a game has of its own is saved with it, and a function can't be.
  const proto = Object.getPrototypeOf(match);
  const deal = proto.deal;
  proto.deal = function (fixed) {
    const next = deals.shift();
    if (!next) return deal.call(this, fixed);
    const key = (c) => `${c.number} ${c.suit}`;
    const want = Object.entries(next).map(([seat, cards]) => [
      Number(seat),
      cards.map(card),
    ]);
    const taken = new Set(want.flatMap(([, cards]) => cards.map(key)));
    const rest = Object.values(SUITS)
      .flatMap((suit) =>
        [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].map((number) => ({ number, suit })),
      )
      .filter((c) => !taken.has(key(c)))
      .map((c) => [Math.random(), c])
      .sort((a, b) => a[0] - b[0])
      .map(([, c]) => c);
    const hands = new Map(want);
    return deal.call(
      this,
      new Map(seats.map((_, s) => [s, hands.get(s) ?? rest.splice(0, 3)])),
    );
  };
  return table;
}

/** The module as the page gets it. */
function staged(text, stage) {
  if (text.split(CREATE).length !== 2)
    throw Error(`${ENGINE} changed: no single ${CREATE}`);
  const made = `dress(createTable(id, body), ${JSON.stringify(stage)}, CHARACTER_LABELS)`;
  return `import { CHARACTER_LABELS } from "/src/lib/avatar/avatar.ts";
${dress}
${text.replace(CREATE, () => `create: (id, body) => ${made}`)}`;
}

/**
 * A phone with nothing open yet.
 *  - `stage`: `score`, `dealer`, `who` plays, the `teams`' names, and the `deals` ("7e" is the
 *    seven of swords), by seat.
 *  - `keep`: what else is in its localStorage.
 */
export async function phone(
  browser,
  { lang = "es", scale = 3, profile = {}, stage, keep = {} },
) {
  const context = await browser.newContext({
    viewport: { width: 412, height: 732 },
    deviceScaleFactor: scale,
    isMobile: true,
    hasTouch: true,
    locale: lang === "es" ? "es-AR" : "en-US",
  });
  if (stage)
    await context.route(
      (url) => url.pathname.endsWith(ENGINE),
      async (route) => {
        const response = await route.fetch();
        await route.fulfill({
          response,
          body: staged(await response.text(), stage),
        });
      },
    );
  const me = {
    name: lang === "es" ? "Vos" : "You",
    character: "huntress",
    muted: true,
    cheers: false,
    ...profile,
  };
  const kept = {
    profile: JSON.stringify(me),
    locale: lang,
    theme: "night",
    ...keep,
  };
  await context.addInitScript((kept) => {
    if (sessionStorage.getItem("staged")) return;
    sessionStorage.setItem("staged", "1");
    for (const [key, value] of Object.entries(kept))
      localStorage.setItem(key, value);
  }, kept);
  const page = await context.newPage();
  page.on("pageerror", (error) =>
    console.log("  in the page:", error.message.slice(0, 200)),
  );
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
      (b) =>
        !b.disabled &&
        (b.getAttribute("aria-label") || b.textContent.trim()) === name,
    );
    button?.click();
  }, name);

/** Whether what is asked is an envido, and not a truco. */
export const askedEnvido = (page) =>
  page.evaluate(() =>
    /envido/i.test(
      document.querySelector(".border-amber-400")?.textContent ?? "",
    ),
  );

/** Waits until `ready` of what is legal is true. */
export async function until(page, ready, ms = 60_000) {
  for (const from = Date.now(); Date.now() - from < ms; await sleep(100)) {
    const now = await legal(page);
    if (await ready(now)) return now;
  }
  throw Error("it never came");
}
