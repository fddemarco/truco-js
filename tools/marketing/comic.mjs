/**
 * What the pieces draw as a comic does: a speech bubble, a shout in thick letters, the explosion
 * behind it and the rays behind a face. Each is HTML for a page of `kit.mjs`, placed in its
 * pixels, and any new piece can use them. Run alone, it draws them all, to choose from, into
 * `data/marketing/work/comic.png`.
 *
 *     node tools/marketing/comic.mjs
 */
import { fileURLToPath } from "node:url";
import { COLORS, dots, draw, WORK } from "./kit.mjs";

const { yellow, red, cream, sky, ink } = COLORS;
const ORANGE = "#EE5A2C";

/** A speech bubble with its corner at (x, y), as wide as its words. `size` is the letters', and
 *  everything else follows it. Its tail comes out of the right side, or of the `left` one, and
 *  ends `reach` letters away and `drop` letters below where it starts. */
export function bubble(text, { x, y, size = 140, turn = -4, fill = cream, tail = {} }) {
  const { side = "right", reach = 0.55, drop = 0.35 } = tail;
  const line = 0.072;
  const flip = side === "left" ? "right:100%;transform:scaleX(-1)" : "left:100%";
  // 0 is where the border starts. The tail's fill hides the border, and its edge starts on it.
  const tip = `L${reach} ${drop}L`;
  const inside = `M-.01 -.2${tip}-.01 .2`;
  const edge = `M${line / 2} ${-0.2 + line * 0.4}${tip}${line / 2} ${0.2 + line * 0.1}`;
  return `<div class="abs d" style="left:${x}px;top:${y}px;font-size:${size}px;transform:rotate(${turn}deg);white-space:nowrap;color:${ink};background:${fill};padding:.16em .32em .22em;border:${line}em solid ${ink};border-radius:.35em">${text}
    <svg viewBox="0 0 1 1" style="position:absolute;top:50%;${flip};width:1em;height:1em;overflow:visible"><path d="${inside}" fill="${fill}"/><path d="${edge}" fill="none" stroke="${ink}" stroke-width="${line}" stroke-linejoin="round" stroke-linecap="round"/></svg></div>`;
}

/** A comic's explosion around (x, y), `wide` and `high` from its middle to its longest spikes,
 *  with a second one inside it of the colour `inside`. */
export function burst({ x, y, wide, high, fill = red, inside = ORANGE, spikes = 22, line = 12 }) {
  const lengths = [1, 0.86, 0.97, 0.82, 0.93];
  const star = (scale) =>
    Array.from({ length: spikes * 2 }, (_, i) => {
      const out = scale * (i % 2 ? 0.7 : lengths[(i / 2) % lengths.length]);
      const turn = (i / spikes) * Math.PI;
      return `${wide + line + Math.cos(turn) * wide * out},${high + line + Math.sin(turn) * high * out}`;
    }).join(" ");
  const [w, h] = [(wide + line) * 2, (high + line) * 2];
  return `<svg class="abs" style="left:${x - w / 2}px;top:${y - h / 2}px" width="${w}" height="${h}">
    <polygon points="${star(1)}" fill="${fill}" stroke="${ink}" stroke-width="${line}" stroke-linejoin="round"/>
    <polygon points="${star(0.8)}" fill="${inside}"/></svg>`;
}

/** Big letters with a thick edge, with their middle at (x, y). */
export function shout(text, { x, y, size = 280, turn = -5, fill = cream }) {
  const at = `left:${x}px;top:${y}px;font-size:${size}px;letter-spacing:.01em;white-space:nowrap;transform:translate(-50%,-50%) rotate(${turn}deg)`;
  // The edge is a copy behind, or each letter's would cover the one before it.
  return `<div class="abs d" style="${at};color:${ink};-webkit-text-stroke:.135em ${ink}">${text}</div>
    <div class="abs d" style="${at};color:${fill}">${text}</div>`;
}

/** Rays that open from (x, y), as a CSS background to put over another colour. */
export const rays = (x, y, fill = ORANGE) =>
  `repeating-conic-gradient(from 4deg at ${x}px ${y}px, ${fill} 0 9deg, transparent 9deg 18deg)`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const name = (text, x, y) =>
    `<div class="abs" style="left:${x}px;top:${y}px;font-size:26px;font-weight:600">${text}</div>`;
  const sample = {
    name: "comic.png",
    css: `body { background: ${yellow}; color: ${ink}; }`,
    html: `${dots(ink)}${name("bubble", 60, 50)}${bubble("¡Truco!", { x: 60, y: 120 })}
      ${bubble("¿Querés?", { x: 640, y: 150, size: 90, turn: 3, fill: sky, tail: { side: "left" } })}
      ${name("burst, with a shout", 60, 400)}${burst({ x: 540, y: 670, wide: 500, high: 250 })}${shout("¡Quiero!", { x: 540, y: 670, size: 210 })}
      ${name("rays", 60, 960)}<div class="abs" style="left:60px;top:1010px;width:960px;height:280px;background:${rays(480, 200)},${red}"></div>`,
  };
  await draw([sample], WORK);
}
