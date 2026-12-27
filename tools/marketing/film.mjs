/**
 * Films the app for the gameplay video, into `data/marketing/work/film/<take>/`: the frames, and
 * `log.json` with the time of each one, the sounds that the app played and the take's marks.
 * The app runs `SLOW` times slower while it is filmed, so that no frame is missed; every time
 * written is the app's own.
 *
 *     node tools/marketing/film.mjs [take...]
 */
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { browsing, each, place, served, sleep, WORK } from "./kit.mjs";
import { askedEnvido, legal, phone, press, start, until } from "./phone.mjs";

const SLOW = 5;
const teams = ["Los Teros", "Los Pumas"];
const slowly = (ms) => sleep(ms * SLOW);

/** In the page: its clocks go through `setSlow`, and what it plays is written down. */
function slowed() {
  const now = performance.now.bind(performance);
  const { setTimeout: later, setInterval: often, requestAnimationFrame: frame } = window;
  const offset = Date.now() - now();
  let slow = 1;
  let real = now();
  let seen = now();
  const clock = () => seen + (now() - real) / slow;
  window.setSlow = (by) => {
    [seen, real, slow] = [clock(), now(), by];
  };
  performance.now = clock;
  Date.now = () => Math.round(clock() + offset);
  window.setTimeout = (f, ms, ...rest) => later(f, (ms || 0) * slow, ...rest);
  window.setInterval = (f, ms, ...rest) => often(f, (ms || 0) * slow, ...rest);
  window.requestAnimationFrame = (f) => frame(() => f(clock()));
  window.played = [];
  HTMLMediaElement.prototype.play = function () {
    window.played.push([clock(), new URL(this.currentSrc || this.src).pathname, this.volume]);
    return Promise.reject(new Error("silent"));
  };
}

/** Films while `script(at, mark)` plays, at most `most` seconds. `at()` is the take's second. */
async function film(page, take, most, script) {
  const folder = join(WORK, "film", take);
  rmSync(folder, { recursive: true, force: true });
  place(folder, "log.json");
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("Animation.enable");
  await devtools.send("Animation.setPlaybackRate", { playbackRate: 1 / SLOW });
  await page.evaluate((slow) => window.setSlow(slow), SLOW);
  const clock = () => page.evaluate(() => performance.now());
  const from = await clock();
  const frames = [];
  const marks = {};
  let over = false;
  const at = () => frames.at(-1)?.[0] ?? 0;
  const camera = (async () => {
    while (!over && at() < most) {
      const before = await clock();
      const { data } = await devtools.send("Page.captureScreenshot", { format: "jpeg", quality: 92, optimizeForSpeed: true }); // prettier-ignore
      const name = `${String(frames.length).padStart(4, "0")}.jpg`;
      writeFileSync(join(folder, name), Buffer.from(data, "base64"));
      frames.push([((before + (await clock())) / 2 - from) / 1000, name]);
    }
    over = true;
  })();
  try {
    await script(at, (name) => (marks[name] ??= at()), () => over); // prettier-ignore
  } finally {
    over = true;
    await camera;
  }
  const sounds = (await page.evaluate(() => window.played))
    .map(([t, file, volume]) => [(t - from) / 1000, file, volume])
    .filter(([t]) => t >= 0);
  writeFileSync(join(folder, "log.json"), JSON.stringify({ frames, sounds, marks }));
  console.log(take, `${at().toFixed(1)} s, ${frames.length} frames`, JSON.stringify(marks));
}

async function ready(browser, stage, character = "cazadora") {
  const page = await phone(browser, {
    scale: 1080 / 412,
    profile: { muted: false, musicVolume: 0, character },
    stage: { teams, ...stage },
  });
  await page.addInitScript(slowed);
  return page;
}

const TAKES = {
  /** A seña to the player's mate. */
  async senas(browser) {
    const page = await ready(browser, {
      score: [18, 21],
      dealer: 0,
      who: ["cazadora", "fanfarron", "roca", "sombra", "voltio", "maniaca"],
      deals: [
        {
          0: ["1b", "3o", "6e"],
          1: ["3b", "12o", "4b"],
          2: ["3e", "6c", "5c"],
          3: ["2c", "11o", "10b"],
          4: ["1o", "12c", "6b"],
          5: ["7c", "2o", "10e"],
        },
      ],
    });
    await start(page, "3 v 3");
    await until(page, ({ cards }) => cards.length === 3);
    await film(page, "senas", 9, async () => {
      await slowly(400);
      await page.getByRole("button", { name: "Señas" }).first().click();
      await slowly(1000);
      await page.getByRole("button", { name: /Ancho de bastos/ }).click();
      await slowly(1900);
    });
  },
  /** Modo Fiesta turns over a card. */
  async fiesta(browser) {
    const page = await ready(browser, {
      score: [4, 4],
      party: ["robo", "espia", "pasala", "al_reves", "doble_o_nada"],
      dealer: 3,
      who: ["cazadora", "tiburon", "cabulera", "maniaca"],
      deals: [{ 0: ["4e", "4b", "5o"] }, { 0: ["1e", "3b", "6o"] }],
    });
    await start(page, "2 v 2", async () => {
      await page.getByText("Modo Fiesta").first().click();
      await sleep(500);
      await page.getByText("Caos").first().click();
      await page.keyboard.press("Escape");
      await sleep(300);
    });
    await until(page, async () => {
      if (await page.locator(".reveal").count()) return true;
      for (const name of ["No quiero", "Nos vamos al mazo", "Me voy al mazo"])
        await press(page, name);
      return false;
    });
    await film(page, "fiesta", 6, () => slowly(3200));
  },
  /** The last mano of a game: the rival's envido, the player's truco, his retruco, and the MVP.
   *  The rival is a bot, so a take where he does something else is filmed again. */
  async win(browser) {
    for (let tries = 1; tries <= 8; tries++) {
      const page = await ready(
        browser,
        {
          score: [28, 28],
          dealer: 1,
          who: ["maniaca", "tiburon"],
          deals: [{ 0: ["1e", "7e", "2c"], 1: ["3b", "1b", "4c"] }],
        },
        "maniaca",
      );
      await start(page, "1 v 1");
      await until(page, ({ cards }) => cards.length === 3);
      await sleep(400);
      const seen = {};
      await film(page, "win", 24, async (at, mark, over) => {
        while (!over() && !(at() > (seen.mvp ?? Infinity) + 5)) {
          const { cards, moves } = await legal(page);
          const hand = await page.locator(".hand button").count();
          if (await page.locator(".victory").count()) seen.mvp ??= mark("mvp");
          else if (moves.includes("Quiero")) {
            const envido = await askedEnvido(page);
            const name = envido ? "envido" : "retruco";
            seen[name] ??= mark(name);
            await slowly(500);
            await press(page, envido ? "No quiero" : "Quiero");
          } else if (cards.length && at() > 0.7) {
            if (hand === 2 && moves.includes("Truco")) {
              await slowly(700);
              await press(page, "Truco");
              seen.truco ??= mark("truco");
              await slowly(400);
            } else {
              await slowly(500);
              // The first tap raises the card, and the second plays it.
              for (let tap = 0; tap < 2; tap++) {
                if ((await legal(page)).cards.length !== cards.length) break;
                const last = page.locator(".hand button").nth(cards.length - 1);
                await last.click({ timeout: 3000 }).catch(() => {});
                await slowly(110);
              }
              await slowly(300);
            }
          }
          await sleep(60);
        }
      });
      await page.context().close();
      const { envido, truco, retruco, mvp } = seen;
      if (envido < truco && truco < retruco && retruco < mvp) return;
      console.log("  the rival played something else: again");
    }
    throw Error("the rival never played his part");
  },
};

const only = process.argv.slice(2);
const takes = Object.keys(TAKES).filter((name) => !only.length || only.includes(name));
await served({ app: true }, () =>
  browsing((browser) => each(takes, 3, (name) => TAKES[name](browser))),
);
