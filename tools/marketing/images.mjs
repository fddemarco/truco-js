/**
 * The still pieces: Google Play's icon, banners and screenshots, the posts, and the story mode's.
 * They need the screens of `shots.mjs`.
 *
 *     node tools/marketing/images.mjs [part of a file's name]
 */
import { copyFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { burst, rays, shout } from "./comic.mjs";
import { avatar, COLORS, dots, draw, FRONTEND, logo, OUT, place, raw, STATIC, url } from "./kit.mjs"; // prettier-ignore

const { yellow, red, cream, sky, magenta, ink } = COLORS;
const TAGLINE = { es: "Juegos de mesa", en: "Tabletop games" };

// Google Play's screenshots, in their order: the screen, its colours and what it says.
const SCREENS = [
  ["uno", yellow, ink, "Juegos de mesa.<br>Las mentiras las ponés vos.", "Tabletop games.<br>You bring the lies."],
  ["canto", red, cream, "Te cantó truco.<br>¿Tiene algo?", "They called truco.<br>Do they have it?"],
  ["tres", sky, ink, "Mano a mano, en parejas<br>o de a seis", "One on one, in pairs<br>or three a side"],
  ["senas", cream, ink, "Pasale la seña<br>a tu compañero", "Tell your partner<br>without a word"],
  ["aprender", magenta, cream, "¿Nunca jugaste?<br>Empezá por las cartas", "Never played?<br>Start with the cards"],
  ["home", red, cream, "Contra bots,<br>aunque no haya señal", "Against bots,<br>even with no signal"],
]; // prettier-ignore
/** For the listing once players have the story mode. */
const STORY_SCREEN = ["nacional", sky, ink, "Modo historia: del barrio<br>al campeonato mundial", "Story mode: from the barrio<br>to the world championship"]; // prettier-ignore

const screenshot = ([shot, back, front, es, en], lang, name) => ({
  name,
  h: 1920,
  css: `body { background: ${back}; color: ${front}; }
    .t { left: 50px; right: 50px; top: 0; height: 348px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 94px; text-wrap: nowrap; }
    .s { left: 112px; top: 404px; width: 856px; height: 1521px; border: 6px solid ${ink}; border-bottom: 0; border-radius: 34px 34px 0 0; object-fit: cover; object-position: top; }`,
  html: `${dots(front, 0.13, 42)}<div class="abs t d">${lang === "es" ? es : en}</div>
    <img class="abs s" src="${url(raw(shot, lang))}">`,
});

const card = (id, w, x, y, turn) =>
  `<img class="abs card" style="width:${w}px;left:${x}px;top:${y}px;transform:rotate(${turn}deg)" src="${STATIC}/cards/${id}.webp">`;
const figure = (id, x, flip = "") =>
  `<img class="abs" style="width:320px;left:${x}px;top:190px;${flip}filter:drop-shadow(0 8px 14px rgb(0 0 0/.5))" src="${avatar(id)}">`;

/** Nothing that matters is near its edges, where Google Play may cut it. */
const banner = (lang) => ({
  name: `google-play/${lang}/banner-1024x500.png`,
  w: 1024,
  h: 500,
  look: "night",
  html: `<div class="abs" style="left:82px;top:-240px;width:860px;height:860px;background:radial-gradient(circle,rgb(255 160 50/.34),transparent 68%)"></div>
    ${figure("tiburon", 0)}${figure("maniaca", 704, "transform:scaleX(-1);")}
    ${logo("left:242px;top:58px;width:540px", true)}
    <div class="abs d" style="left:0;right:0;top:246px;text-align:center;font-size:60px;color:${cream};text-shadow:0 3px 0 #1a0d08">${TAGLINE[lang]}</div>
    ${card("4-copa", 112, 384, 352, -13)}${card("1-espada", 112, 456, 336, 0)}${card("7-oro", 112, 528, 352, 13)}`,
});

const foot = "left:64px;bottom:58px;width:250px";
const CAST = [
  ["tiburon", "Tiburón"],
  ["maniaca", "Maníaca"],
  ["roca", "Roca"],
  ["novato", "Novato"],
  ["calculadora", "Calculadora"],
  ["fanfarron", "Fanfarrón"],
  ["cabulera", "Cabulera"],
  ["sombra", "Sombra"],
  ["cazadora", "Cazadora"],
  ["voltio", "Voltio"],
];
const SENAS = [
  ["01", "Ancho de espadas", "Levantá las cejas"],
  ["02", "Ancho de bastos", "Guiñá el ojo derecho"],
  ["03", "Siete de espadas", "Llevá la boca a tu derecha"],
  ["04", "Siete de oros", "Llevá la boca a tu izquierda"],
  ["05", "Un tres", "Mordete el labio de abajo"],
  ["06", "Un dos", "Tirá un beso"],
  ["07", "Ancho falso", "Abrí apenas la boca"],
  ["12", "Buen envido", `Arrugá la nariz<em class="hand">(aunque no tengas una)</em>`],
];

/** The two pupils: how they start, and as champions. */
const pupil = (id, file, first, then) => ({
  name: `story-mode/${file}.png`,
  css: `body { background: #93A6AD; color: ${ink}; }
    .t { left: 56px; font-size: 106px; line-height: .95; letter-spacing: 0; white-space: nowrap; }
    .half { left: 0; right: 0; height: 675px; overflow: hidden; }
    .low { top: 675px; background: ${red}; border-top: 12px solid ${ink}; }
    .rays { inset: -400px; background: ${rays(1190, 740)}; transform: rotate(10deg); transform-origin: 1190px 740px; }
    img { position: absolute; width: 660px; left: 460px; top: 26px; }`,
  html: `<div class="abs half" style="top:0"><img src="${avatar(id, "base")}"><div class="abs d t" style="top:215px">${first}</div></div>
    <div class="abs half low"><div class="abs rays"></div><img src="${avatar(`${id}_mundial`, "base")}">
    <div class="abs d t" style="top:170px;color:${cream}">${then}</div>
    <div class="abs hand" style="left:60px;top:438px;font-size:54px;line-height:normal;color:${cream}">¿Podés hacerlo?</div>
    ${logo("left:60px;top:560px;width:250px", true)}</div>`,
});

const POSTS = [
  {
    name: "social/post-1-cara-de-poker.png",
    css: `body { background: #93A6AD; color: ${ink}; }
      .half { left: 0; right: 0; height: 675px; overflow: hidden; }
      .low { top: 675px; background: ${red}; border-top: 12px solid ${ink}; }
      .rays { inset: -400px; background: ${rays(1157, 740)}; }
      .t { left: 60px; font-size: 126px; line-height: .95; }
      img { width: 660px; left: 427px; }`,
    html: `<div class="abs half" style="top:0"><img class="abs" style="top:36px;filter:grayscale(1)" src="${avatar("roca", "base")}"></div>
      <div class="abs t d" style="top:215px">Cara<br>de póker</div>
      <div class="abs half low"><div class="abs rays"></div><img class="abs" style="top:26px" src="${avatar("roca", "sena_06")}"></div>
      <div class="abs t d" style="top:850px;color:${cream}">Cara<br>de truco</div>
      ${logo("left:64px;bottom:54px;width:250px", true)}`,
  },
  {
    name: "social/post-2-con-un-cuatro.png",
    css: `body { background: ${yellow}; color: ${ink}; }`,
    // Eyebrows up is also the seña of the ancho de espadas.
    html: `${dots(ink)}<div class="abs d" style="left:64px;top:70px;font-size:160px;line-height:.98">Con un cuatro<br>en la mano...</div>
      <img class="abs" style="width:710px;left:416px;top:642px" src="${avatar("tiburon", "sena_01")}">
      ${burst({ x: 372, y: 672, wide: 366, high: 245 })}${shout("¡Truco!", { x: 366, y: 672, size: 200 })}${logo("left:60px;bottom:84px;width:450px")}`,
  },
  {
    name: "social/post-3-diez-caras.png",
    css: `body { background: ${red}; color: ${cream}; }
      .g { left: 44px; right: 44px; top: 352px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
      .g div { background: rgb(20 10 8/.2); border-radius: 20px; text-align: center; font-weight: 700; font-size: 27px; padding-bottom: 14px; }
      .g div:nth-child(9) { grid-column: 3; }
      .g img { width: 100%; display: block; }`,
    html: `${dots(ink, 0.16)}<div class="abs d" style="left:0;right:0;top:80px;text-align:center;font-size:124px">Diez caras.<br>Todas mienten.</div>
      <div class="abs g">${CAST.map(([id, name]) => `<div><img src="${avatar(id)}">${name}</div>`).join("")}</div>
      ${logo("left:80px;top:1040px;width:400px", true)}`,
  },
  {
    name: "social/post-4-senas.png",
    css: `body { background: ${cream}; color: ${ink}; }
      .g { left: 54px; right: 54px; top: 256px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 46px 20px; }
      .g div { text-align: center; }
      .g img { width: 100%; display: block; background: ${sky}; border: 5px solid ${ink}; border-radius: 26px; }
      .g b { display: grid; align-content: center; margin-top: 16px; height: 76px; font-size: 35px; line-height: 1.05; }
      .g span { display: block; height: 110px; font-size: 30px; line-height: 1.2; }
      .g em { display: block; margin: 4px -20px 0; font-size: 26px; text-wrap: nowrap; }`,
    html: `${dots(ink, 0.1)}<div class="abs d" style="left:0;right:0;top:70px;text-align:center;font-size:120px">Las señas del truco</div>
      <div class="abs g">${SENAS.map(([id, what, how]) => `<div><img src="${avatar("novato", `sena_${id}`)}"><b>${what}</b><span>${how}</span></div>`).join("")}</div>
      ${logo(foot)}<div class="abs" style="right:64px;bottom:62px;font-weight:600;font-size:30px">Guardala para el asado</div>`,
  },
  pupil("novato", "de-novato-a-campeon", "De<br>novato", "a campeón<br>mundial"),
  pupil("novata", "de-novata-a-campeona", "De<br>novata", "a campeona<br>mundial"),
  {
    name: "story-mode/nacional.png",
    css: `body { background: ${yellow}; color: ${ink}; }
      .m { left: 75px; top: 276px; width: 930px; height: 930px; border: 9px solid ${ink}; border-radius: 44px; overflow: hidden; }
      .m img { width: 100%; height: 100%; object-fit: cover; transform: scale(1.012); }`,
    html: `${dots(ink, 0.12)}<div class="abs d" style="left:0;right:0;top:44px;text-align:center;font-size:112px;line-height:.98">Cinco provincias.<br>Cinco trucos distintos.</div>
      <div class="abs m"><img src="${url(raw("nacional-map", "es"))}"></div>${logo("left:390px;top:1240px;width:300px")}`,
  },
];

const pieces = ["es", "en"].flatMap((lang) => [
  banner(lang),
  ...SCREENS.map((of, i) => screenshot(of, lang, `google-play/${lang}/screenshot-${i + 1}.png`)),
  screenshot(STORY_SCREEN, lang, `story-mode/google-play-screenshot-${lang}.png`),
]);
const only = process.argv[2] ?? "";
await draw([...pieces, ...POSTS].filter((p) => p.name.includes(only)));

// The icon is the app's own, as `pnpm gen-cards` draws it.
const icons = join(FRONTEND, "static/icons");
const icon = readdirSync(icons).find((name) => name.startsWith("icon-maskable-512."));
copyFileSync(join(icons, icon), place(OUT, "google-play/icon-512.png"));
