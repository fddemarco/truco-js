/**
 * The app's screens for the pieces, in Spanish and English, into `data/marketing/work/raw/`.
 *
 *     node tools/marketing/shots.mjs [scene...]
 */
import { browsing, each, place, raw, served, SITE, sleep } from "./kit.mjs";
import { askedEnvido, legal, phone, press, start, until } from "./phone.mjs";

const teams = ["Los Teros", "Los Pumas"];
const six = ["cazadora", "fanfarron", "roca", "sombra", "voltio", "maniaca"];
const SIX_HANDS = {
  0: ["1b", "3o", "6e"],
  1: ["3b", "12o", "4b"],
  2: ["3e", "6c", "5c"],
  3: ["2c", "11o", "10b"],
  4: ["1o", "12c", "6b"],
  5: ["7c", "2o", "10e"],
};
const dealt = (page) => until(page, (now) => now.cards.length === 3);
const play = (page, n) =>
  page.locator(".hand button:not([disabled])").nth(n).dblclick({ timeout: 4000 });

/** A bot that calls truco with this hand, before the player has a second card to play. */
async function called(page) {
  await start(page, "1 v 1");
  await dealt(page);
  await until(
    page,
    async ({ cards, moves }) => {
      if (moves.includes("Quiero")) {
        if (!(await askedEnvido(page))) return true;
        await press(page, "No quiero");
      } else if (cards.length === 3) await play(page, 2).catch(() => {});
      else if (cards.length) throw Error("no truco");
      return false;
    },
    14_000,
  );
}

/** The scenes of the app as players have it. Each one gives back the page to photograph. */
const APP = {
  async uno(open) {
    const page = await open({
      score: [27, 28],
      dealer: 1,
      who: ["cazadora", "tiburon"],
      teams,
      deals: [{ 0: ["1e", "7e", "3c"], 1: ["3b", "2o", "12b"] }],
    });
    await start(page, "1 v 1");
    await dealt(page);
    await sleep(300);
    await play(page, 2);
    await until(page, (now) => now.cards.length === 2);
    await sleep(900);
    return page;
  },
  async canto(open) {
    for (let tries = 1; ; tries++) {
      const page = await open({
        score: [24, 26],
        dealer: 1,
        who: ["cazadora", "fanfarron"],
        teams,
        deals: [{ 0: ["3e", "7o", "4c"], 1: ["1e", "1b", "3b"] }],
      });
      try {
        await called(page);
        await sleep(900);
        return page;
      } catch (error) {
        // The bot doesn't always call: another deal.
        if (tries === 16) throw error;
        await page.context().close();
      }
    }
  },
  async tres(open) {
    const page = await open({
      score: [14, 12],
      dealer: 0,
      who: six,
      teams,
      deals: [
        {
          0: ["1b", "7o", "2e"],
          1: ["3b", "12o", "4b"],
          2: ["3e", "6c", "5c"],
          3: ["2c", "11o", "10b"],
          4: ["1o", "12c", "6b"],
          5: ["7c", "3o", "10e"],
        },
      ],
    });
    await start(page, "3 v 3");
    await dealt(page);
    await play(page, 2);
    await until(page, (now) => now.cards.length === 2);
    await sleep(900);
    return page;
  },
  async senas(open) {
    const page = await open({ score: [18, 21], dealer: 0, who: six, teams, deals: [SIX_HANDS] });
    await start(page, "3 v 3");
    await dealt(page);
    await page.getByRole("button", { name: "Señas" }).first().click();
    await sleep(900);
    return page;
  },
  async mvp(open) {
    const page = await open({
      score: [29, 14],
      dealer: 1,
      who: ["maniaca", "tiburon"],
      teams,
      deals: Array(4).fill({ 0: ["1e", "7e", "1b"], 1: ["4b", "5o", "6b"] }),
    });
    await start(page, "1 v 1");
    while (!(await page.locator(".victory").count())) {
      const { cards, moves } = await legal(page);
      if (cards.length) await play(page, 0).catch(() => {});
      else if (moves.includes("Quiero"))
        await press(page, (await askedEnvido(page)) ? "No quiero" : "Quiero");
      await sleep(200);
    }
    await sleep(3300);
    return page;
  },
  async aprender(open) {
    const page = await open();
    await page.goto(`${SITE}/truco/learn`);
    await sleep(3500);
    return page;
  },
  async fiesta(open) {
    const page = await open({
      score: [5, 4],
      party: ["espia", "robo", "pasala", "al_reves", "doble_o_nada"],
      dealer: 3,
      who: ["cazadora", "tiburon", "cabulera", "maniaca"],
      teams,
      deals: [{ 0: ["1e", "3b", "6o"] }],
    });
    await start(page, "2 v 2", async () => {
      await page.getByText("Modo Fiesta").first().click();
      await sleep(900);
      await page.getByText(/^(Caos|Chaos)$/).first().click(); // prettier-ignore
      await sleep(400);
      await page.keyboard.press("Escape");
      await sleep(400);
    });
    while (!(await page.locator(".reveal", { hasText: "Robo" }).count())) {
      const { cards, moves } = await legal(page);
      if (moves.includes("Quiero")) await press(page, "No quiero");
      else if (cards.length) await play(page, 0).catch(() => {});
      await sleep(150);
    }
    await sleep(600);
    return page;
  },
  async home(open) {
    const page = await open();
    await page.goto(`${SITE}/truco`);
    await sleep(4000);
    return page;
  },
};
/** The story mode is behind a flag that only the developer's build can turn on. Three rivals of
 *  the Nacional are beaten, and the player is halfway to the fourth. */
async function nacional(browser, lang) {
  const won = (b, x, y, points, against) => ({ a: 0, b, won: [x, y], points: [points, against] });
  const story = {
    hero: "novato",
    won: ["barrial", "provincial"],
    beaten: ["barrial"],
    leagues: {
      nacional: {
        seed: 7,
        matches: [won(1, 2, 0, 60, 41), won(2, 2, 1, 81, 74), won(3, 2, 0, 63, 48)],
        playoff: [],
      },
    },
    series: {},
    table: null,
    waits: { nacional: { from: Date.now() - 15 * 60_000, minutes: 30 } },
    final: false,
  };
  const features = { story: { site: true }, shop: { site: true } };
  const page = await phone(browser, {
    lang,
    profile: { character: "novato_barrial" },
    keep: {
      story: JSON.stringify(story),
      "flags.draft": JSON.stringify({ as: "site", draft: { features } }),
    },
  });
  await page.goto(`${SITE}/truco/story/nacional`);
  await page.getByTestId("story-map").waitFor({ timeout: 60_000 });
  await sleep(6000);
  await page.screenshot({ path: raw("nacional", lang) });
  await page.locator(".map").screenshot({ path: raw("nacional-map", lang) });
  await page.context().close();
}

const only = process.argv.slice(2);
const wanted = (name) => !only.length || only.includes(name);
const langs = ["es", "en"];
place(raw("x", "x"));
await browsing(async (browser) => {
  const jobs = Object.keys(APP).filter(wanted).flatMap((name) => langs.map((lang) => [name, lang])); // prettier-ignore
  if (jobs.length)
    await served({ app: true }, () =>
      each(jobs, 4, async ([name, lang]) => {
        const profile = name === "mvp" ? { character: "maniaca" } : {};
        const page = await APP[name]((stage) => phone(browser, { lang, stage, profile }));
        await page.screenshot({ path: raw(name, lang) });
        await page.context().close();
        console.log(name, lang);
      }),
    );
  if (wanted("nacional"))
    await served({ app: false }, async () => {
      for (const lang of langs) await nacional(browser, lang);
      console.log("nacional");
    });
});
