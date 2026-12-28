/** What the marketing scripts share: the folders, the app's server, the looks and the drawing. */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { spell } from "../../frontend/src/lib/hub/matches.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO = join(HERE, "../..");
export const FRONTEND = join(REPO, "frontend");
/** The finished pieces. They aren't committed: `make marketing` makes them again. */
export const OUT = join(REPO, "data/marketing");
/** Screens, frames and pages on the way. */
export const WORK = join(OUT, "work");

/** A folder, or a file with its folder made. */
export function place(...path) {
  const file = join(...path);
  mkdirSync(dirname(file), { recursive: true });
  return file;
}

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const PORT = 5190;
export const SITE = `http://localhost:${PORT}`;

const answers = async () => !!(await fetch(SITE).catch(() => null));

/** Runs `work` with the app served: as players have it (`app`), or the developer's build. */
export async function served({ app }, work) {
  if (await answers()) throw Error(`something else is at ${SITE}: stop it first`);
  const env = app ? { VITE_EDITION: "app", VITE_BUILD: "user" } : {};
  const vite = join(FRONTEND, "node_modules/vite/bin/vite.js");
  const server = spawn(process.execPath, [vite, "dev", "--port", `${PORT}`, "--strictPort"], {
    cwd: FRONTEND,
    env: { ...process.env, ...env },
    stdio: "ignore",
  });
  const gone = new Promise((done) => server.once("exit", done));
  const stop = () => server.kill();
  // Also when the script breaks.
  process.once("exit", stop);
  try {
    for (let tries = 0; !(await answers()); tries++) {
      if (server.exitCode !== null || tries > 120) throw Error("vite didn't start");
      await sleep(500);
    }
    return await work();
  } finally {
    stop();
    await gone;
    process.off("exit", stop);
  }
}

/** Runs `work` with a browser. */
export async function browsing(work) {
  const browser = await chromium.launch();
  try {
    return await work(browser);
  } finally {
    await browser.close();
  }
}

/** Does every job, `n` at a time. */
export async function each(jobs, n, work) {
  const left = [...jobs];
  const one = async () => {
    while (left.length) await work(left.shift());
  };
  await Promise.all(Array.from({ length: n }, one));
}

export const COLORS = {
  yellow: "#F6B81A",
  red: "#DE3B26",
  cream: "#F6E7C4",
  sky: "#7CC7D1",
  magenta: "#D6246E",
  ink: "#14222B",
};

/** Where a page finds a file of the repository: `pageOf` answers these from the disk. */
const FILES = `${SITE}/repo/`;
export const url = (file) => FILES + relative(REPO, file);
export const STATIC = url(join(FRONTEND, "static"));
export const avatar = (id, file = "portrait") =>
  url(join(REPO, "assets/avatars", id, `${file}.svg`));
export const raw = (name, lang) => join(WORK, "raw", `${name}.${lang}.png`);

const font = (family, file, weight = "400") =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url(${url(file)})}`;
const FONTS = [
  font("Gochi Hand", `${HERE}/node_modules/@fontsource/gochi-hand/files/gochi-hand-latin-400-normal.woff2`),
  font("Ranchers", `${FRONTEND}/node_modules/@fontsource/ranchers/files/ranchers-latin-400-normal.woff2`),
  font("Rubik", `${FRONTEND}/node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2`, "300 900"),
].join("\n"); // prettier-ignore

/** `.d` is the display letter, `.hand` the handwritten one and `.night` the lamp-lit wood. */
const CSS = `${FONTS}
* { box-sizing: border-box; margin: 0; }
body { position: relative; overflow: hidden; font-family: Rubik; }
.abs { position: absolute; }
.d { font: 400 1em/1 Ranchers; letter-spacing: 0.005em; }
.hand { font: 400 1em/1.1 "Gochi Hand"; }
.night { background: linear-gradient(rgb(30 13 8 / .66), rgb(22 9 8 / .76)), url(${STATIC}/ui/wood-grain.webp) 0 0/900px; color: #ffe9b8; }
.card { border-radius: 5%/3.4%; box-shadow: 0 .5em 1.2em rgb(0 0 0 / .45); }`;

/** Opens a page of `w` by `h` with this in it, once its fonts and pictures are there. */
export async function pageOf(browser, { name, w = 1080, h = 1350, look = "", css = "", html }) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const body = `<!doctype html><meta charset="utf-8"><style>${CSS} body { width: ${w}px; height: ${h}px; } ${css}</style><body class="${look}">${html}`;
  await page.route(`${FILES}**`, (route) =>
    route.fulfill({ path: join(REPO, new URL(route.request().url()).pathname.slice(6)) }),
  );
  await page.route(`${FILES}page`, (route) => route.fulfill({ contentType: "text/html", body }));
  await page.goto(`${FILES}page`);
  await page.evaluate(() => document.fonts.ready);
  const missing = await page.evaluate(() =>
    [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src),
  );
  if (missing.length) throw Error(`${name}: missing ${missing}`);
  return page;
}

/** Draws each piece, `{ name, html... }`, into its file, whose name is under `folder`. A `clear`
 *  one has no background, to go over another. */
export const draw = (pieces, folder = OUT) =>
  browsing((browser) =>
    each(pieces, 4, async (piece) => {
      const page = await pageOf(browser, piece);
      await page.screenshot({ path: place(folder, piece.name), omitBackground: !!piece.clear });
      await page.close();
      console.log(piece.name);
    }),
  );

/** How each flame of the lettering leans, so that no two beside each other are the same. */
export const FLAMES = [
  "",
  "scale(.94 1.1) skewX(-4)",
  "scale(1.05 .92) skewX(3)",
  "scale(.97 1.05) skewX(5)",
];

/** The app's lettering of matches (`lib/hub/matches.ts`), burning or not. `reach` lights the
 *  matches up to there, from 0 to 1, and `flicker` picks which way the flames lean. */
export function letters(text, { lit = true, reach = 1, flicker = 0 } = {}) {
  const word = spell(text);
  const ink = lit
    ? { stick: "#ffe9b8", edge: "#c99a55", head: "#e8402a", rim: "#7c170c" }
    : { stick: "#4a200c", edge: "#8a4a20", head: "#c01f10", rim: "#4a0d06" };
  const rim = `fill="${ink.head}" stroke="${ink.rim}" stroke-width=".025"`;
  const shadow = word.matches
    .map((m) => `M${m.x1 + 0.05} ${m.y1 + 0.08}L${m.x2 + 0.05} ${m.y2 + 0.08}`)
    .join("");
  const sticks = word.matches.map((m) => {
    const turn = (Math.atan2(m.y2 - m.y1, m.x2 - m.x1) * 180) / Math.PI;
    return `<line x1="${m.x1}" y1="${m.y1}" x2="${m.x2}" y2="${m.y2}" stroke="${ink.stick}" stroke-width=".17"/>
      <line x1="${m.x1 + 0.03}" y1="${m.y1 + 0.03}" x2="${m.x2 + 0.03}" y2="${m.y2 + 0.03}" stroke="${ink.edge}" stroke-width=".035"/>
      <ellipse rx=".155" ry=".105" ${rim} transform="translate(${m.x2} ${m.y2}) rotate(${turn})"/>`;
  });
  const dots = word.dots.map((d) => `<circle cx="${d.x}" cy="${d.y}" r=".13" ${rim}/>`);
  const heads = [...word.matches.map((m) => ({ x: m.x2, y: m.y2 })), ...word.dots];
  const flames = heads.map(({ x, y }, i) =>
    x / word.width >= reach && reach < 1
      ? ""
      : `<g transform="translate(${x} ${y})"><circle r=".7" fill="url(#glow)"/><g transform="scale(.74) ${FLAMES[(i * (flicker ? 7 : 1) + flicker) % 4]}">
      <path fill="#ff9a1f" d="M0 .13C-.2 .1-.2-.12-.09-.26C-.05-.36 0-.42 .01-.56C.12-.42 .22-.2 .17-.02C.14 .09 .08 .13 0 .13Z"/>
      <path fill="#fff0b0" d="M0 .1C-.1 .08-.1-.05-.03-.14C0-.2 .02-.24 .03-.3C.1-.2 .13-.07 .09 .02C.07 .08 .04 .1 0 .1Z"/></g></g>`,
  );
  return `<svg viewBox="0 0 ${word.width} ${word.height}" style="overflow:visible;display:block;width:100%">
    <defs><radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".6"/><stop offset=".35" stop-color="#ff9a2e" stop-opacity=".22"/><stop offset="1" stop-color="#ff7a10" stop-opacity="0"/></radialGradient></defs>
    <path fill="none" stroke="rgb(20 8 2/.5)" stroke-width=".15" stroke-linecap="round" d="${shadow}"/>
    ${sticks.join("")}${dots.join("")}${lit ? flames.join("") : ""}</svg>`;
}

export const logo = (style, lit = false) =>
  `<div class="abs" style="${style}">${letters("IGNITRO", { lit })}</div>`;

/** The pattern of dots in a corner. `until` is how far down it fades out. */
export const dots = (ink, opacity = 0.13, until = 55) =>
  `<div class="abs" style="inset:0;background:radial-gradient(circle,${ink} 0 2.6px,transparent 3px) 0 0/22px 22px;opacity:${opacity};mask:linear-gradient(200deg,#000,transparent ${until}%)"></div>`;
