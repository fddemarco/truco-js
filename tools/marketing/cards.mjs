/**
 * The pieces that have a still and a clip: a card for each avatar, with its victory scene, its
 * name, a line and its catchphrase, and "De novato a campeón mundial" for the two pupils.
 * It draws the stills, and the clips' frames for `clips.py`.
 *
 *     node tools/marketing/cards.mjs [--stills] [character...]
 */
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { avatar, browsing, COLORS, each, FRONTEND, logo, OUT, pageOf, place, served, SITE, WORK } from "./kit.mjs"; // prettier-ignore

const { yellow, red, cream, ink } = COLORS;
const FPS = 30;
const args = process.argv.slice(2);
const only = args.filter((arg) => !arg.startsWith("--"));
const clips = !args.includes("--stills");
const read = (file) => JSON.parse(readFileSync(join(FRONTEND, "src/lib", file), "utf8"));
/** The catchphrase of each avatar is the first one chosen in `/dev`. */
const { voices } = read("published.json");

// Its name, its line, and the card's colour, which is the avatar's own, with the ink that reads on it.
const CAST = {
  tiburon: ["Tiburón", "Huele un envido flojo a tres mesas.", "#1F6F78", cream],
  maniaca: ["Maníaca", "Canta primero. Mira las cartas después.", "#EE6C2B", ink],
  roca: ["Roca", "Lleva cuarenta años sin mover una ceja.", "#6B7A3A", cream],
  novato: ["Novato", "Ganó. Todavía no sabe cómo.", "#5BBF9A", ink],
  calculadora: ["Calculadora", "Sabe tu tanto antes que vos.", "#7A4F9A", cream],
  fanfarron: ["Fanfarrón", "Te cuenta la jugada antes de hacerla.", "#DDA32B", ink],
  cabulera: ["Cabulera", "No es suerte. Bueno, un poco sí.", "#2F5FB3", cream],
  sombra: ["Sombra", "Nadie vio cuándo se sentó.", "#A31D2E", cream],
  cazadora: ["Cazadora", "Te deja cantar. Después te caza.", "#6A2038", cream],
  voltio: ["Voltio", "Juega rápido y festeja antes.", "#2CC9E3", ink],
};

const card = (id) => {
  const [name, line, back, front] = CAST[id];
  const says = read(`victory/scenes/${id}.json`).words.find((w) => w.id === voices[id][0]).says;
  return {
    name: id,
    file: `social/avatars/${id}.png`,
    seconds: 5.6,
    still: 4,
    css: `body { background: ${back}; color: ${front}; }
      .win { left: 36px; top: 36px; width: 1008px; height: 1008px; border: 9px solid ${ink}; border-radius: 48px; overflow: hidden; background: ${ink}; }
      .win svg { display: block; width: 100%; height: 100%; }
      .name { left: 52px; top: 1066px; font-size: 142px; letter-spacing: 0; white-space: nowrap; transform-origin: 0 60%; }
      .line { left: 58px; top: 1224px; font-size: 42px; font-weight: 500; white-space: nowrap; }
      .say { right: 22px; top: 846px; padding: 26px 46px 30px; background: ${yellow}; color: ${ink}; border: 9px solid ${ink}; border-radius: 40px; box-shadow: 0 10px 0 ${ink}; font-size: 104px; letter-spacing: 0; white-space: nowrap; transform-origin: 90% 50%; }`,
    html: `<div class="abs win"><svg id="scene"></svg></div><div class="abs d name">${name}</div><div class="abs line">${line}</div>
      ${logo("right:54px;top:1098px;width:236px", front === cream)}<div class="abs d say">${says}</div>`,
    /** In the page: the scene is a function of time, and what is written comes on its beats. */
    async stage([id, site]) {
      const of = (file) => import(`${site}/src/lib/victory/${file}.ts`);
      const [stage, types, scenes, build] = await Promise.all(
        ["stage", "types", "scenes/index", "build"].map(of),
      );
      const scene = scenes.sceneOf(id);
      const view = types.viewOf(1000, 1000);
      const svg = document.getElementById("scene");
      const { wide, top } = view;
      svg.setAttribute("viewBox", `${-wide / 2} ${top} ${wide} ${900 - top}`);
      svg.innerHTML = await stage.stage(id);
      const { style, part, pop } = window;
      window.show = (t) => {
        stage.paint(svg, types.poseOf(scene, t, view));
        stage.shape(svg, scene.body, build.taken(t));
        const edge = part(t, 0, 0.25) * 130;
        svg.style.clipPath = `polygon(0% 0, ${edge}% 0, ${edge - 30}% 100%, 0% 100%)`;
        style(".name").transform = `scale(${pop(t, 1.8, 0.3)})`;
        const line = part(t, 2.15, 0.3);
        style(".line").opacity = line;
        style(".line").transform = `translateX(${-30 * (1 - line) ** 2}px)`;
        style(".say").transform = `rotate(-4deg) scale(${pop(t, types.LINE, 0.26)})`;
      };
    },
  };
};

const pupil = (id, file, first, then) => ({
  name: file,
  file: `story-mode/${file}.png`,
  seconds: 6,
  still: 5,
  css: `body { background: #93A6AD; color: ${ink}; }
    .t { left: 56px; font-size: 106px; line-height: .95; letter-spacing: 0; white-space: nowrap; transform-origin: 0 50%; }
    .up { left: 0; right: 0; top: 0; height: 675px; overflow: hidden; }
    .low { left: 0; right: 0; top: 675px; height: 675px; overflow: hidden; background: ${red}; border-top: 12px solid ${ink}; }
    .rays { inset: -400px; background: repeating-conic-gradient(from 4deg at 1190px 740px, #EE5A2C 0 9deg, transparent 9deg 18deg); transform-origin: 1190px 740px; }
    img { position: absolute; width: 660px; left: 460px; top: 26px; }
    .ask { left: 60px; top: 438px; font-size: 54px; line-height: normal; color: ${cream}; transform-origin: 0 50%; }`,
  html: `<div class="abs up"><img src="${avatar(`${id}_inicio`, "base")}"><div class="abs d t" style="top:215px">${first}</div></div>
    <div class="abs low"><div class="abs rays"></div><img class="champion" src="${avatar(`${id}_mundial`, "base")}">
    <div class="abs d t then" style="top:170px;color:${cream}">${then}</div><div class="abs hand ask">¿Podés hacerlo?</div>
    <div class="abs logo">${logo("left:60px;top:560px;width:250px", true)}</div></div>`,
  stage() {
    const { style, part, pop } = window;
    window.show = (t) => {
      style(".low").transform = `translateY(${(1 - part(t, 1, 0.3)) ** 3 * 700}px)`;
      style(".rays").transform = `rotate(${t * 2}deg)`;
      style(".champion").transform = `translateY(${(1 - pop(t, 1.15, 0.4)) * 500}px)`;
      style(".then").transform = `scale(${pop(t, 1.6, 0.3)})`;
      style(".ask").transform = `scale(${pop(t, 2.6, 0.3)})`;
      style(".logo").opacity = part(t, 3.1, 0.3);
    };
  },
});

/** In the page, for what comes in: how much of it is here, and the same with a bounce. */
function helpers() {
  const part = (t, from, long) => Math.max(0, Math.min(1, (t - from) / long));
  const pop = (t, from, long) => {
    const x = part(t, from, long) - 1;
    return x === -1 ? 0 : 1 + 2.7 * x ** 3 + 1.7 * x ** 2;
  };
  Object.assign(window, { part, pop, style: (of) => document.querySelector(of).style });
}

const PIECES = [
  ...Object.keys(CAST).map(card),
  pupil("novato", "de-novato-a-campeon", "De<br>novato", "a campeón<br>mundial"),
  pupil("novata", "de-novata-a-campeona", "De<br>novata", "a campeona<br>mundial"),
];

await served({ app: false }, () =>
  browsing((browser) =>
    each(PIECES.filter((p) => !only.length || only.includes(p.name)), 4, async (piece) => {
      const page = await pageOf(browser, piece);
      await page.evaluate(helpers);
      await page.evaluate(piece.stage, [piece.name, SITE]);
      const show = (t) => page.evaluate((t) => window.show(t), t);
      await show(piece.still);
      await page.screenshot({ path: place(OUT, piece.file) });
      if (clips) {
        const folder = join(WORK, "clips", piece.name);
        rmSync(folder, { recursive: true, force: true });
        for (let i = 0; i < piece.seconds * FPS; i++) {
          await show(i / FPS);
          const path = place(folder, `${String(i).padStart(4, "0")}.jpg`);
          await page.screenshot({ path, type: "jpeg", quality: 93 });
        }
      }
      await page.close();
      console.log(piece.file);
    }),
  ),
); // prettier-ignore
