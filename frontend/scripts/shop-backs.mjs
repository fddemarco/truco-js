/**
 * The card backs the shop sells (src/lib/shop/items): `pnpm gen-cards` writes each one to
 * static/shop/back-<name>.svg. What makes a good one is in
 * docs/ui-decisions/2026-12-28-card-backs-are-pictures-with-a-theme.md. A new one is the same
 * both ways up, to the pixel, so a turned card gives nothing away: draw one half, and `bothWays`.
 */

// The shop's card backs, 400 x 600 as the deck's own and with its margin: cream, and a gold line.
function shopBack(title, ground, drawing, defs = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600" role="img">
<title>${title}</title>
<defs>${defs}<clipPath id="in"><rect x="34" y="34" width="332" height="532" rx="14"/></clipPath></defs>
<rect width="400" height="600" rx="22" fill="#f8f1de"/><rect x="16" y="16" width="368" height="568" rx="18" fill="none" stroke="#b98a35" stroke-width="3"/>
<g clip-path="url(#in)"><rect width="400" height="600" fill="${ground}"/>${drawing}</g>
<rect x="34" y="34" width="332" height="532" rx="14" fill="none" stroke="#b98a35" stroke-width="4"/>
</svg>
`;
}
/** The same drawing in both halves, so that the back has no right way up. */
const bothWays = (half) => `<g>${half}</g><g transform="rotate(180 200 300)">${half}</g>`;
/** Where two halves meet, on a line that is itself the same both ways up. */
const SEAM = "M400 270C300 270 270 300 200 300S100 330 0 330";
/** `n` things round a point, `each` told its number. */
const round = (n, each) => Array.from({ length: n }, (_, i) => each(i)).join("");
const n1 = (v) => Number(v.toFixed(1));
/** A five-pointed star. */
const star5 = (x, y, r, turn = 0) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2 + (turn * Math.PI) / 180;
    const k = i % 2 ? r * 0.4 : r;
    return `${n1(x + k * Math.cos(a))} ${n1(y + k * Math.sin(a))}`;
  });
  return `<path d="M${points.join("L")}Z"/>`;
};
/** A palm's leaf, from its foot at 0 0 up to `long`. */
const palm = (long, fill, vein) => {
  const leaves = round(9, (i) => {
    const y = -long * (0.12 + i * 0.095);
    const out = long * 0.4 * Math.sin(((i + 1.6) / 10.5) * Math.PI);
    return [-1, 1]
      .map(
        (s) =>
          `<path d="M0 ${n1(y)}Q${n1(s * out * 0.7)} ${n1(y - long * 0.05)} ${n1(s * out)} ${n1(y - long * 0.24)}Q${n1(s * out * 0.35)} ${n1(y - long * 0.17)} 0 ${n1(y - long * 0.09)}Z"/>`,
      )
      .join("");
  });
  return `<g fill="${fill}">${leaves}<path d="M-5 ${n1(-long * 0.86)}Q0 ${-long * 1.06} 5 ${n1(-long * 0.86)}Z"/></g><path d="M0 0V${n1(-long * 0.95)}" stroke="${vein}" stroke-width="4" stroke-linecap="round"/>`;
};
const at = (x, y, turn, k, drawing) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${drawing}</g>`;

/** Nocturna's face, from the front, on 0 0 and 60 wide: elegant, and nothing cute. */
const NIGHT = "#07060c";
const nocturna = (fur = "#1d1a28", sheen = "#4a4566") => `
<path d="M-31-3C-34-22-35-40-31-54C-20-45-11-35-6-24ZM31-3C34-22 35-40 31-54C20-45 11-35 6-24Z" fill="${fur}" stroke="${NIGHT}" stroke-width="3" stroke-linejoin="round"/>
<path d="M-27.500-17C-29.500-28-29.500-38-28-45C-21-38-15.500-32-12-26ZM27.500-17C29.500-28 29.500-38 28-45C21-38 15.500-32 12-26Z" fill="#8a615f"/>
<path d="M0-27C15-29 27-21 30.500-7C32.500 4 27 12 20 18C17 27 9 31.500 0 31.500S-17 27-20 18C-27 12-32.500 4-30.500-7C-27-21-15-29 0-27Z" fill="${fur}" stroke="${NIGHT}" stroke-width="3"/>
<path d="M0-22V-11M-6-20l1.500 7M6-20l-1.500 7M-4-4L-5 11M4-4L5 11" fill="none" stroke="${sheen}" stroke-width="2.200" stroke-linecap="round"/>
${[-1, 1]
  .map(
    (s) =>
      `<g transform="scale(${s} 1)"><path d="M26-5Q18-11.500 10-6.500Q4.500-2 5.500 3.500Q12 9 19.500 5.500Q25 2 26-5Z" fill="url(#iris)" stroke="${NIGHT}" stroke-width="2"/><path d="M29-8.500Q17-13 4.500-4" fill="none" stroke="${NIGHT}" stroke-width="3.200" stroke-linecap="round"/></g><ellipse cx="${s * 15}" cy="-1" rx="2.400" ry="6.500" fill="${NIGHT}"/><circle cx="${s * 15 + 3}" cy="-4" r="1.600" fill="#fff"/>`,
  )
  .join("")}
<path d="M-5.500 11.500Q0 9.500 5.500 11.500Q4 16.500 0 17.500Q-4 16.500-5.500 11.500Z" fill="#7a6478"/><path d="M0 17.500V21Q-5 25.500-12 22M0 21Q5 25.500 12 22" fill="none" stroke="${NIGHT}" stroke-width="2.200" stroke-linecap="round"/>
<path d="M-14 18Q-32 12-48 14M-14 21Q-32 20-47 25M14 18Q32 12 48 14M14 21Q32 20 47 25" fill="none" stroke="#dfe2f5" stroke-width="1.300" stroke-linecap="round"/>`;
const IRIS = `<linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fb32f"/><stop offset="0.6" stop-color="#b4ec55"/><stop offset="1" stop-color="#e2ff9a"/></linearGradient>`;

/** A ball of fur or of popcorn: `n` bumps round 0 0. */
const woolly = (rx, ry, n, turn = 0) => {
  const p = Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2;
    return [rx * Math.cos(a), ry * Math.sin(a)];
  });
  return `M${p[0].map(n1).join(" ")}${p
    .map((from, i) => {
      const to = p[(i + 1) % n];
      const r = n1(Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.56);
      return `A${r} ${r} 0 0 1 ${to.map(n1).join(" ")}`;
    })
    .join("")}Z`;
};
/** Pochoclo's face, from the front, on 0 0 and 120 wide. */
const pochoclo = `
<g stroke="#8a6a45" stroke-width="3.500" stroke-linejoin="round"><path d="M-56-18Q-58-56-43-66Q-22-60-12-36ZM56-18Q58-56 43-66Q22-60 12-36Z" fill="#fffdf4"/><path d="${woolly(56, 50, 19)}" fill="#fffdf4"/></g>
<path d="M-47-30Q-48-50-41-56Q-32-51-25-39ZM47-30Q48-50 41-56Q32-51 25-39Z" fill="#f7cfc6"/>
<g fill="#f39aa6"><ellipse cx="-34" cy="9" rx="10" ry="6"/><ellipse cx="34" cy="9" rx="10" ry="6"/></g>
<path d="M-7 13h14v9a7 7 0 0 1-14 0z" fill="#ee6f80" stroke="#1d120b" stroke-width="2.500"/>
<g fill="#1d120b"><circle cx="-22" cy="-6" r="7.500"/><circle cx="22" cy="-6" r="7.500"/><path d="M-7 1q7-4 14 0q0 7-7 8q-7-1-7-8z"/></g>
<g fill="#fff"><circle cx="-19.500" cy="-9" r="2.700"/><circle cx="24.500" cy="-9" r="2.700"/></g>
<path d="M0 9v3q-4 6-11 1M0 12q4 6 11 1" fill="none" stroke="#1d120b" stroke-width="3" stroke-linecap="round"/>`;

const stick = (x1, y1, x2, y2) =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#4a2c10" stroke-width="20" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#f3d491" stroke-width="13" stroke-linecap="round"/><ellipse cx="${x2}" cy="${y2}" rx="15" ry="19" transform="rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 90} ${x2} ${y2})" fill="#b3261e" stroke="#4a100c" stroke-width="4"/><circle cx="${x2 - 4}" cy="${y2 - 5}" r="4" fill="#f0867c"/>`;
export const SHOP_BACKS = {
  // A bodegón's tablecloth, and two matches crossed on it.
  bodegon: () => {
    const bands = (upright) =>
      Array.from({ length: 11 }, (_, i) => {
        const at = 8 + i * 56;
        return upright
          ? `<rect x="${at}" width="28" height="600"/>`
          : `<rect y="${at}" width="400" height="28"/>`;
      }).join("");
    return shopBack(
      "Mantel de bodegón",
      "#fbf6ea",
      `<g fill="#c0302a" fill-opacity="0.62">${bands(true)}${bands(false)}</g>
<circle cx="200" cy="300" r="118" fill="#fbf6ea" stroke="#8c1f1a" stroke-width="6"/><circle cx="200" cy="300" r="104" fill="none" stroke="#c0302a" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
${stick(148, 352, 252, 248)}${stick(252, 352, 148, 248)}`,
    );
  },
  // The dark, and who is in it.
  ojos: () => {
    const pair = (x, y, k, turn = 0) =>
      `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${[-1, 1]
        .map(
          (s) =>
            `<g transform="translate(${s * 34} 0)"><ellipse rx="44" ry="34" fill="url(#glow)"/><path transform="scale(${s} 1)" d="M26-13C13-23-3-20-13-10C-21-2-21 8-16 13C-7 20 8 20 16 11C23 5 26-5 26-13Z" fill="url(#iris)" stroke="#050308" stroke-width="2.500"/><ellipse cx="${s}" rx="4" ry="14" fill="#050308"/><circle cx="${s + 5}" cy="-8" r="3" fill="#fff"/></g>`,
        )
        .join("")}</g>`;
    const star = (x, y, r) =>
      `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#f4e3a8"/>`;
    return shopBack(
      "Ojos de Nocturna",
      "url(#night)",
      bothWays(
        `<path d="M262 92A46 46 0 1 0 306 158A38 38 0 1 1 262 92Z" fill="#f4e3a8"/>${pair(178, 222, 1.7, -4)}${pair(92, 128, 0.6, 8)}${pair(322, 270, 0.55, 6)}
${star(78, 72, 9)}${star(150, 62, 6)}${star(210, 118, 8)}${star(338, 78, 7)}${star(60, 232, 7)}${star(340, 216, 8)}${star(120, 172, 5)}`,
      ),
      `<radialGradient id="night" cx="0.5" cy="0.5" r="0.75"><stop offset="0" stop-color="#332c57"/><stop offset="1" stop-color="#0d0a18"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#b4f25a" stop-opacity="0.55"/><stop offset="1" stop-color="#b4f25a" stop-opacity="0"/></radialGradient>
<linearGradient id="iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fb32f"/><stop offset="0.6" stop-color="#b4ec55"/><stop offset="1" stop-color="#e2ff9a"/></linearGradient>`,
    );
  },
  // An old kitchen's tiles.
  azulejos: () => {
    const T = 83;
    const petals = [0, 90, 180, 270]
      .map(
        (a) =>
          `<path transform="rotate(${a})" d="M0-5C-15-16-11-31 0-38C11-31 15-16 0-5Z" fill="#1f5fa8"/><path transform="rotate(${a})" d="M0-12C-6-19-5-26 0-31C5-26 6-19 0-12Z" fill="#9cc8ee"/>`,
      )
      .join("");
    const corners = [0, 90, 180, 270]
      .map(
        (a) =>
          `<path transform="rotate(${a})" d="M-41.500-41.500H-14A27.500 27.500 0 0 1-41.500-14Z" fill="#17427c"/><path transform="rotate(${a})" d="M-41.500-41.500H-24A17.500 17.500 0 0 1-41.500-24Z" fill="#e7b23c"/>`,
      )
      .join("");
    const tiles = [];
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 4; col++)
        tiles.push(`<use href="#tile" x="${34 + T * (col + 0.5)}" y="${300 + T * (row - 3)}"/>`);
    return shopBack(
      "Azulejos",
      "#f4f7fb",
      tiles.join(""),
      `<g id="tile"><rect x="-41.500" y="-41.500" width="83" height="83" fill="#f4f7fb" stroke="#b9cbe0" stroke-width="2"/>${corners}${petals}<circle r="7" fill="#e7b23c" stroke="#17427c" stroke-width="2.500"/></g>`,
    );
  },
  // The flag's sun, between its two blues.
  sol: () => {
    const rays = Array.from({ length: 32 }, (_, i) => {
      const a = `rotate(${(i * 360) / 32})`;
      return i % 2
        ? `<path transform="${a}" d="M-6-52C-13-74 9-86-1-112C16-90-3-74 7-52Z"/>`
        : `<path transform="${a}" d="M-6-52L0-118L6-52Z"/>`;
    }).join("");
    const waves = Array.from({ length: 5 }, (_, i) => {
      const y = 62 + i * 27;
      return `<path d="M20 ${y}q22.500-15 45 0t45 0t45 0t45 0t45 0t45 0t45 0t45 0" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="4"/>`;
    }).join("");
    return shopBack(
      "Sol de mayo",
      "#fdfcf7",
      `${bothWays(`<rect width="400" height="184" fill="#6cb0e2"/><rect y="184" width="400" height="6" fill="#b98a35"/>${waves}`)}
<g transform="translate(200 300)"><g fill="#f0b429" stroke="#8a5a10" stroke-width="2.500" stroke-linejoin="round">${rays}<circle r="54"/></g><g fill="none" stroke="#8a5a10" stroke-width="3.500" stroke-linecap="round"><path d="M-24-12q9-8 18 0M6-12q9-8 18 0M-15 20q15 11 30 0M0-8v16q-6 3-8 0"/></g><circle cx="-15" cy="-5" r="3.500" fill="#8a5a10"/><circle cx="15" cy="-5" r="3.500" fill="#8a5a10"/></g>`,
    );
  },

  // --- Flags: each one is a place, and the place has the flag's colours ---

  // The bay: the stripes are its water, with a whale's tail, under the flag's sun.
  uruguay: () => {
    const rays = round(16, (i) => {
      const turn = `rotate(${i * 22.5})`;
      return i % 2
        ? `<path transform="${turn}" d="M-7-44C-15-60 9-70-1-92C17-74 0-60 8-44Z"/>`
        : `<path transform="${turn}" d="M-8-44L0-96L8-44Z"/>`;
    });
    const sun = `<g fill="#f7b924" stroke="#8a5a10" stroke-width="3" stroke-linejoin="round">${rays}<circle r="46"/></g><g fill="none" stroke="#8a5a10" stroke-width="3.500" stroke-linecap="round"><path d="M-22-12q8-8 17 0M5-12q8-8 17 0M-14 18q14 11 28 0M0-8v14q-6 3-8 0"/></g><circle cx="-14" cy="-4" r="3.500" fill="#8a5a10"/><circle cx="14" cy="-4" r="3.500" fill="#8a5a10"/>`;
    const tail = `<path d="M-22 60C-14 40-10 24-14 6C-34 8-66 2-84-32C-56-34-20-30 0-8C20-30 56-34 84-32C66 2 34 8 14 6C10 24 14 40 22 60Z" fill="#14305c" stroke="#0a1c3a" stroke-width="4" stroke-linejoin="round"/><path d="M-70-24C-48-22-24-16-8 0M70-24C48-22 24-16 8 0" fill="none" stroke="#5f86bd" stroke-width="4" stroke-linecap="round"/>`;
    // A wave there and the same one back, 28 lower, so that a stripe is as wide all along.
    const stripe = (y, shift) => {
      const there = round(8, (i) => `q33 ${i % 2 ? 20 : -20} 66 0`);
      const back = round(8, (i) => `q-33 ${i % 2 ? -20 : 20}-66 0`);
      return `<path d="M${shift - 66} ${y}${there}v28${back}Z" fill="#0b4ea2"/>`;
    };
    const water = `${stripe(314, 0)}${stripe(370, 33)}${at(112, 440, -5, 1, tail)}${stripe(482, 33)}${stripe(538, 0)}`;
    return shopBack(
      "Bahía uruguaya",
      "#ffffff",
      `${bothWays(water)}${bothWays(`<circle cx="292" cy="482" r="112" fill="#fff"/>${at(292, 482, 0, 1, sun)}`)}`,
    );
  },

  // The jungle round the flag's rhombus, its night sky in the middle, and a toucan.
  brasil: () => {
    const toucan = `<path d="M-18 60L-34 118L-14 122L4 66Z" fill="#0d0f14"/><path d="M-30-22C-36 18-36 58-8 76C22 84 40 52 34 8C32-14 26-30 18-40Z" fill="#16181f" stroke="#050608" stroke-width="4"/>
<path d="M-28-18C-34-50-8-66 14-58C34-50 36-22 32 8C22 26 2 26-8 12C-16 0-24-4-28-18Z" fill="#fff6d8" stroke="#050608" stroke-width="3"/><path d="M-28-18C-34-50-8-66 14-58C22-54 27-48 30-40C10-40-6-34-18 6C-22-2-26-8-28-18Z" fill="#16181f"/>
<path d="M22-54C54-76 104-66 120-22C122-14 116-12 112-18C92-36 60-24 32-18C24-28 20-42 22-54Z" fill="#ff8a1c" stroke="#5a2406" stroke-width="4" stroke-linejoin="round"/><path d="M96-54C110-46 117-34 120-22C122-14 116-12 112-18C107-24 101-27 94-28C100-36 100-46 96-54Z" fill="#1a0d06"/><path d="M30-36C60-46 86-44 101-34" fill="none" stroke="#b8500c" stroke-width="3.500"/>
<circle cx="8" cy="-38" r="11" fill="#38a7e0"/><circle cx="8" cy="-38" r="6.500" fill="#0a0a0c"/><circle cx="10.500" cy="-40.500" r="2" fill="#fff"/><path d="M-24 8C-30 34-26 56-10 66C-4 44-8 22-24 8Z" fill="#2b2f3b"/>`;
    const leaves = `${at(20, 590, 28, 1.5, palm(190, "#0a6b34", "#0f8a45"))}${at(230, 600, -14, 1.3, palm(140, "#0a6b34", "#0f8a45"))}${at(395, 575, -34, 1.4, palm(200, "#0a6b34", "#0f8a45"))}${at(110, 612, 6, 1.1, palm(150, "#18a552", "#0a6b34"))}${at(330, 610, -20, 1.1, palm(160, "#18a552", "#0a6b34"))}${at(410, 420, -70, 1, palm(130, "#18a552", "#0a6b34"))}`;
    const stars = [
      [150, 340, 8],
      [178, 366, 6],
      [214, 350, 9],
      [236, 372, 5],
      [252, 336, 6],
      [196, 330, 4],
    ]
      .map(([x, y, r]) => star5(x, y, r))
      .join("");
    return shopBack(
      "Selva brasileña",
      "#0c8a43",
      `${bothWays(leaves)}
<path d="M200 74L364 300L200 526L36 300Z" fill="#ffd21f" stroke="#c99400" stroke-width="5" stroke-linejoin="round"/>
<circle cx="200" cy="300" r="94" fill="#12307c" stroke="#0a1c4d" stroke-width="5"/><g fill="#fff">${bothWays(stars)}</g>
<clipPath id="sky"><circle cx="200" cy="300" r="91"/></clipPath><path clip-path="url(#sky)" d="M96 268C140 254 172 280 200 300S260 346 304 332" fill="none" stroke="#fff" stroke-width="20"/>
${bothWays(`<path d="M20 566C70 540 120 536 190 548" fill="none" stroke="#4a2c14" stroke-width="15" stroke-linecap="round"/>${at(100, 462, 0, 1.02, toucan)}<path d="M92 530v16M106 530v16" stroke="#5f7f96" stroke-width="8" stroke-linecap="round"/>`)}`,
    );
  },
  // Yellow sky, blue table mountains with the highest fall in the world, red earth; eight stars.
  venezuela: () => {
    const stars = round(8, (i) => {
      const turn = -59.5 + i * 17;
      const a = ((turn - 90) * Math.PI) / 180;
      return star5(n1(200 + 142 * Math.cos(a)), n1(556 + 128 * Math.sin(a)), 10.5, turn);
    });
    const scene = `<path d="M0 446L44 372L118 366L134 384L190 390V480H0ZM400 440L352 356L300 352L284 376L230 384V480H400ZM180 389.500L240 382.500V480H180Z" fill="#5b82d1"/>
<path d="M0 520L30 452L62 414L92 398L176 394L190 402H210L226 396L310 392L340 410L370 448L400 520V540H0Z" fill="#00247d"/>
<path d="M62 414L70 450L50 530H16L48 452ZM124 397L132 424L118 530H86L112 430ZM278 394L270 424L284 530H316L290 430ZM340 410L330 450L352 530H386L354 452Z" fill="#173f9c"/>
<path d="M190 402C194 440 190 480 186 536H214C210 480 206 440 210 402Z" fill="#fff"/><path d="M198 410C199 450 197 490 196 532M204 430C204 470 206 500 208 532" fill="none" stroke="#9cc4f2" stroke-width="3"/>
<path d="M0 520C60 500 120 512 172 522C190 530 210 530 228 522C290 508 340 504 400 520V600H0Z" fill="#cf142b"/><path d="M0 548C70 526 150 556 200 550S330 530 400 548V600H0Z" fill="#a20d20"/><ellipse cx="200" cy="527" rx="32" ry="7" fill="#fff"/>`;
    return shopBack(
      "Tepuy venezolano",
      "#fcd116",
      `<circle cx="200" cy="300" r="86" fill="#fff0a0"/><circle cx="200" cy="300" r="62" fill="#fffbe0"/>${bothWays(`${scene}<g fill="#fff">${stars}</g>`)}`,
    );
  },
  // The flag's red sun, over the waves and a snowy mountain.
  japon: () => {
    const scales = [];
    for (let row = 0; row < 5; row++)
      for (let col = -1; col < 8; col++) {
        const x = 34 + col * 56 + (row % 2) * 28;
        const y = 500 + row * 22;
        scales.push(
          `<g transform="translate(${x} ${y})"><circle r="30" fill="#fbf6ec" stroke="#1d3a6b" stroke-width="3"/><circle r="21" fill="#2d5796"/><circle r="13" fill="#fbf6ec"/><circle r="6" fill="#2d5796"/></g>`,
        );
      }
    const cloud = (x, y, w) =>
      `<path d="M${x} ${y}h${w}M${x + 26} ${y - 15}h${w - 62}M${x - 22} ${y + 15}h${w - 40}" stroke="#d9a53a" stroke-width="13" stroke-linecap="round"/>`;
    const blossom = (x, y, k, turn) =>
      at(
        x,
        y,
        turn,
        k,
        `${round(5, (i) => `<path transform="rotate(${i * 72})" d="M0 0C-13-8-12-24-4-27L0-22L4-27C12-24 13-8 0 0Z" fill="#f6b3c2" stroke="#b9506c" stroke-width="2"/>`)}<circle r="5" fill="#b9506c"/>`,
      );
    return shopBack(
      "Fuji y cerezos",
      "#fbf6ec",
      `<circle cx="200" cy="300" r="112" fill="#c8102e"/>
${bothWays(`<path d="M30 520C110 480 150 410 176 372H224C250 410 290 480 370 520V560H30Z" fill="#35588c" stroke="#1d3a6b" stroke-width="4"/><path d="M176 372H224C234 387 245 404 257 420L238 412L226 432L208 414L192 436L176 412L160 428L144 419C156 403 167 386 176 372Z" fill="#fff" stroke="#1d3a6b" stroke-width="4" stroke-linejoin="round"/>
${scales.join("")}${cloud(262, 352, 130)}${blossom(76, 424, 1.1, 10)}${blossom(112, 392, 0.7, 40)}${blossom(60, 380, 0.55, 0)}${blossom(330, 440, 0.8, 22)}`)}`,
    );
  },

  // --- The pets' ---

  // What is behind the card got tired of waiting: three claws, and Nocturna's eye.
  zarpazo: () => {
    const lattice = [];
    for (let row = -7; row <= 7; row++)
      for (let col = -4; col <= 4; col++)
        if ((row + col) % 2 === 0)
          lattice.push(`<use href="#lys" x="${200 + col * 41.5}" y="${300 + row * 41.5}"/>`);
    // One tear on 0 0, straight up: its ragged edge is the same both ways up.
    const edge = (half, wide) => {
      const steps = 9;
      const side = Array.from({ length: steps * 2 + 1 }, (_, i) => {
        const k = i / steps - 1;
        const w = wide * (1 - Math.abs(k) ** 1.7) * (1 + (i % 2 ? 0.16 : -0.1));
        return [n1(Math.max(w, 0)), n1(k * half)];
      });
      const back = side.map(([x, y]) => [-x, -y]);
      return `M${[...side, ...back].map((q) => q.join(" ")).join("L")}Z`;
    };
    const tear = (half, wide) =>
      `<path d="${edge(half, wide)}" fill="#3d0a10" transform="translate(5 7)" opacity="0.55"/><path d="${edge(half + 10, wide + 11)}" fill="#f4e2bd" stroke="#7c1420" stroke-width="2"/><path d="${edge(half, wide)}" fill="url(#hole)"/>`;
    return shopBack(
      "Zarpazo",
      "#9c1c2b",
      `${lattice.join("")}<g transform="rotate(24 200 300)"><g transform="translate(92 306)">${tear(190, 21)}</g><g transform="translate(308 294)">${tear(190, 21)}</g><g transform="translate(200 300)">${tear(262, 50)}</g></g>
<g transform="translate(200 300) rotate(24)"><ellipse rx="66" ry="92" fill="url(#glow)"/><path d="M0-74C30-50 42-24 40 0C38 30 24 54 0 74C-30 50-42 24-40 0C-38-30-24-54 0-74Z" fill="url(#iris)" stroke="#050308" stroke-width="5"/>${round(18, (i) => `<path transform="rotate(${i * 20})" d="M0-20V-38" stroke="#3f7d1c" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round"/>`)}<path d="M0-58C12-24 12 24 0 58C-12 24-12-24 0-58Z" fill="#050308"/><circle cx="14" cy="-26" r="6" fill="#fff"/><circle cx="-14" cy="26" r="6" fill="#fff"/></g>`,
      `<radialGradient id="hole" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="200"><stop offset="0" stop-color="#2c2549"/><stop offset="1" stop-color="#0a0812"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#b4f25a" stop-opacity="0.6"/><stop offset="1" stop-color="#b4f25a" stop-opacity="0"/></radialGradient>
<radialGradient id="iris"><stop offset="0" stop-color="#e2ff9a"/><stop offset="0.55" stop-color="#a6e348"/><stop offset="1" stop-color="#5a9c28"/></radialGradient>
<g id="lys" fill="#c4384a"><path d="M0-19C9-8 9 8 0 19C-9 8-9-8 0-19Z"/><path d="M-19 0C-8-7 8-7 19 0C8 7-8 7-19 0Z"/><circle r="4" fill="#e9b04a"/></g>`,
    );
  },
  // Nocturna, queen of the Nile, as a court card.
  faraona: () => {
    const stripes = (s) =>
      round(
        6,
        (i) =>
          `<path d="M${s * (30 + i * 1.5)} ${-26 + i * 21}L${s * (66 + i * 4.5)} ${-14 + i * 21}" stroke="#1c4fa3" stroke-width="9"/>`,
      );
    const cloth = `<path d="M0-60C44-62 62-36 68 4L92 104H46L34 24H-34L-46 104H-92L-68 4C-62-36-44-62 0-60Z" fill="#f2b632" stroke="#3a2406" stroke-width="4" stroke-linejoin="round"/><clipPath id="cloth"><path d="M0-60C44-62 62-36 68 4L92 104H46L34 24H-34L-46 104H-92L-68 4C-62-36-44-62 0-60Z"/></clipPath><g clip-path="url(#cloth)">${stripes(1)}${stripes(-1)}</g>`;
    const collar = [
      "#f2b632",
      "#c0302a",
      "#f2b632",
      "#2a9d8f",
      "#f2b632",
      "#1c4fa3",
      "#f2b632",
      "#1d1a28",
    ]
      .map(
        (fill, i) =>
          `<ellipse rx="${148 - i * 13}" ry="${134 - i * 13}" fill="${fill}" stroke="#3a2406" stroke-width="2.500"/>`,
      )
      .join("");
    const stars = [
      [62, 62, 11],
      [338, 62, 11],
      [50, 104, 7],
      [350, 104, 7],
    ]
      .map(([x, y, r]) => star5(x, y, r))
      .join("");
    const queen = `<g fill="#f2b632">${stars}${round(15, (i) => `<path transform="rotate(${-98 + i * 14} 200 158)" d="M191 66L200 22L209 66Z"/>`)}</g><circle cx="200" cy="158" r="98" fill="#e0632b" stroke="#f2b632" stroke-width="7"/>
<g transform="translate(200 206)">${collar}</g>
<g transform="translate(200 164) scale(1.52)">${cloth}<g transform="translate(0 8)">${nocturna()}</g><path d="M-44-18C-34-44 34-44 44-18C28-30-28-30-44-18Z" fill="#f2b632" stroke="#3a2406" stroke-width="3" stroke-linejoin="round"/><path d="M0-28C-12-36-11-52 0-62C11-52 12-36 0-28Z" fill="#c0302a" stroke="#3a2406" stroke-width="3"/><path d="M0-34V-49" stroke="#f2b632" stroke-width="3" stroke-linecap="round"/></g>`;
    return shopBack(
      "Nocturna faraona",
      "#12265c",
      `<clipPath id="top"><path d="${SEAM}V0H400Z"/></clipPath>${bothWays(`<g clip-path="url(#top)">${queen}</g>`)}<path d="${SEAM}" fill="none" stroke="#f2b632" stroke-width="7"/>`,
      IRIS,
    );
  },
  // The bucket at the cinema, and who got in it.
  balde: () => {
    const kernel = (x, y, k, turn) =>
      at(
        x,
        y,
        turn,
        k,
        `<path d="${woolly(17, 14, 5, 0.2)}" fill="#fff3cf" stroke="#8a5a1c" stroke-width="3"/><path d="M-6 3q6 6 12 0" fill="none" stroke="#eeb23c" stroke-width="5" stroke-linecap="round"/>`,
      );
    const heap = [
      [60, 226, 1.2, 10],
      [96, 206, 1.2, 80],
      [304, 206, 1.2, 200],
      [340, 226, 1.2, 130],
      [122, 226, 1.3, 40],
      [278, 226, 1.3, 260],
      [160, 236, 1.3, 20],
      [240, 236, 1.3, 190],
      [200, 240, 1.3, 90],
      [82, 240, 1.2, 300],
      [318, 240, 1.2, 30],
    ];
    const flying = [
      [82, 84, 0.95, 20],
      [128, 58, 0.75, 120],
      [322, 92, 0.95, 210],
      [270, 56, 0.8, 300],
      [66, 146, 0.8, 80],
      [338, 154, 0.8, 160],
    ];
    const stripes = round(
      9,
      (i) =>
        `<rect x="${n1(34 + i * 36.9)}" y="246" width="37.400" height="108" fill="${i % 2 ? "#fff8e6" : "#d3282f"}"/>`,
    );
    return shopBack(
      "Balde de pochoclo",
      "#17807e",
      `${bothWays(`<g fill="#25a19a">${round(9, (i) => `<path transform="rotate(${-80 + i * 20} 200 270)" d="M190 270L170-20H230L210 270Z"/>`)}</g>`)}
${bothWays(`${flying.map((k) => kernel(...k)).join("")}${at(200, 162, 0, 1.28, pochoclo)}${heap.map((k) => kernel(...k)).join("")}`)}
${stripes}${bothWays(`<path d="M20 246H380V256Q360 272 340 256T300 256T260 256T220 256T180 256T140 256T100 256T60 256T20 256Z" fill="#8f1319" opacity="0.35"/><path d="M20 238H380V250H20Z" fill="#fff8e6" stroke="#7c1016" stroke-width="3.500"/>`)}
<ellipse cx="200" cy="300" rx="62" ry="38" fill="#fff8e6" stroke="#7c1016" stroke-width="4"/><g transform="translate(200 300) rotate(-20)"><path d="M-26-7C-38-24-54-8-42 0C-54 8-38 24-26 7H26C38 24 54 8 42 0C54-8 38-24 26-7Z" fill="#f2b632" stroke="#7c1016" stroke-width="4" stroke-linejoin="round"/></g>`,
    );
  },
  // The jumper somebody knitted for Pochoclo: paws, bones, and him with two hearts.
  pulover: () => {
    const COLOURS = {
      r: "#c5303a",
      w: "#fff6e2",
      k: "#2a1810",
      b: "#1f5c86",
      y: "#f2b632",
      p: "#f08a9a",
    };
    const COLUMNS = 36;
    const PAW = ["..w..w..", "w.w..w.w", "w......w", "..wwww..", ".wwwwww.", ".wwwwww."];
    const BONE = [".w........w.", "ww........ww", ".wwwwwwwwww.", "ww........ww", ".w........w."];
    const HEART = [".yy.yy.", "yyyyyyy", "yyyyyyy", ".yyyyy.", "..yyy..", "...y..."];
    const FACE = [
      ".ww........ww.",
      ".wpw......wpw.",
      ".wppwwwwwwppw.",
      "wwwwwwwwwwwwww",
      "wwwwwwwwwwwwww",
      "wwwkkwwwwkkwww",
      "wwwkkwwwwkkwww",
      "wppwwwkkwwwppw",
      "wwwwwwkkwwwwww",
      ".wwwwkppkwwww.",
      "..wwwwppwwww..",
      "....wwwwww....",
    ];
    /** Rows of one colour, with drawings on them from a column and a row. */
    const band = (ground, high, ...drawings) =>
      Array.from({ length: high }, (_, y) => {
        const row = Array(COLUMNS).fill(ground);
        for (const [drawing, x, top] of drawings)
          [...(drawing[y - top] ?? "")].forEach((c, i) => c !== "." && (row[x + i] = c));
        return row;
      });
    // The upper half, down to the middle; the lower one is the same, turned.
    const rows = [
      ...band("b", 1),
      [..."bw".repeat(COLUMNS / 2)],
      ...band("w", 1),
      ...band("r", 8, [PAW, 2, 1], [PAW, 14, 1], [PAW, 26, 1]),
      ...band("y", 1),
      ...band("b", 7, [BONE, 4, 1], [BONE, 20, 1]),
      ...band("y", 1),
      ...band("r", 14, [HEART, 2, 4], [FACE, 11, 1], [HEART, 27, 4]),
    ];
    const [wide, high] = [332 / COLUMNS, 266 / rows.length];
    const wool = rows.flatMap((row, y) => {
      const runs = [];
      for (let x = 0, from = 0; x < COLUMNS; x++)
        if (row[x + 1] !== row[from]) {
          runs.push(
            `<path fill="${COLOURS[row[from]]}" d="M${n1(34 + from * wide)} ${n1(34 + y * high)}h${n1((x + 1 - from) * wide + 0.3)}v${n1(high + 0.3)}h${n1(-(x + 1 - from) * wide - 0.3)}z"/>`,
          );
          from = x + 1;
        }
      return runs;
    });
    const stitch = `<pattern id="stitch" patternUnits="userSpaceOnUse" x="34" y="34" width="${wide}" height="${high}"><path d="M0 0L${wide / 2} ${high / 2}L${wide} 0M0 ${high}L${wide / 2} ${high * 1.5}L${wide} ${high}M${wide / 2} 0V${high}M0 0V${high}M${wide} 0V${high}" fill="none" stroke="#2a0c08" stroke-opacity="0.3" stroke-width="1.300"/></pattern>`;
    return shopBack(
      "Pulóver de Pochoclo",
      COLOURS.r,
      bothWays(
        `${wool.join("")}<rect x="34" y="34" width="332" height="266" fill="url(#stitch)"/>`,
      ),
      stitch,
    );
  },
};
