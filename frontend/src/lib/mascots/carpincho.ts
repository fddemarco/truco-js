/**
 * Tiburcio, the carpincho: a rig like the mascots' (drawing.ts), for the home screen. He stands
 * (`sit`), lies down, and tosses the orange he keeps on his head. His shapes are the carpincho's
 * that walks the floor (lib/eggs/Critter.svelte), whose styles are its own component's.
 */
const FUR = "#b67a43";
const DARK = "#936034";
const FAR = "#8a5a30";
const INK = "#1d120b";

const leg = (x: number, colour: string, foot: string) =>
  `<path d="M${x} 138V174h8" stroke="${INK}" stroke-width="22"/><path d="M${x} 138V174" stroke="${colour}" stroke-width="17"/><path d="M${x} 174h8" stroke="${foot}" stroke-width="17"/>`;
const body = `<path d="M48 96c0-36 28-50 66-50 30 0 48 6 62 18 12 12 12 36 2 50-10 13-34 18-66 18-42 0-64-8-64-36z" fill="${FUR}" class="edge"/>
  <path d="M62 116c22 14 86 15 112 0-6 13-30 16-60 16-30 0-46-4-52-16z" fill="${DARK}"/>
  <path d="M74 66l-7 9M94 58l-7 9M116 56l-7 9M84 84l-7 9M106 78l-7 9M130 74l-7 9M70 100l-6 8" stroke="${FAR}" stroke-width="4"/>`;
const head = `<path d="M160 40c10-10 28-12 42-8 14 3 32 6 38 12 7 8 7 32 2 41-5 8-20 9-38 9-26 0-44-8-49-24-3-12-2-23 5-30z" fill="${FUR}" class="edge"/>
  <path d="M216 38c12 2 21 4 25 9 5 9 5 28 1 36-4 6-14 8-24 8-8-16-9-38-2-53z" fill="#7d5130"/>
  <ellipse cx="166" cy="34" rx="9" ry="10" fill="${DARK}" class="edge"/><ellipse class="ear-tip edge" cx="184" cy="31" rx="8" ry="9" fill="${DARK}"/>
  <g class="open"><g class="eye" style="transform-origin:196px 52px"><ellipse cx="196" cy="52" rx="6.500" ry="6" fill="${INK}"/><circle cx="198" cy="50" r="2" fill="#fff"/></g><path d="M187 50c3-9 16-9 19 0z" fill="${DARK}" class="fine"/></g>
  <path class="shut" d="M188 52q8 6 16 0" stroke="${INK}" stroke-width="3.500"/>
  <path d="M236 52c3 2 4 5 3 8" stroke="${INK}" stroke-width="5"/><path d="M240 74c-8 6-16 6-24 3" stroke="${INK}" stroke-width="4"/>
  <ellipse cx="203" cy="70" rx="8" ry="5" fill="#e08a6a" opacity=".55"/>
  <g class="orange"><circle cx="176" cy="8" r="17" fill="#f59322" class="edge"/><path d="M165 3c3-6 8-8 13-7" stroke="#ffd08a" stroke-width="4"/><path d="M177-9c4-8 13-9 18-5-4 7-12 9-18 5z" fill="#4e9a3a" class="fine"/></g>`;
const shadow = (cx: number, rx: number) =>
  `<ellipse cx="${cx}" cy="181" rx="${rx}" ry="7" fill="rgb(0 0 0/.35)"/>`;

export const carpincho: string = `
  <g class="pose sit">
    ${shadow(146, 88)}
    ${leg(104, FAR, "#5a3820")}${leg(178, FAR, "#5a3820")}
    <g transform="translate(18 24)">${body}</g>
    ${leg(88, FUR, "#6b4426")}${leg(190, FUR, "#6b4426")}
    <g transform="translate(18 24)"><g class="nod">${head}</g></g>
  </g>
  <g class="pose lie">
    ${shadow(144, 96)}
    <g class="breath"><g transform="translate(18 48)">${body}</g></g>
    <path d="M186 175h26M74 175h20" stroke="${INK}" stroke-width="17"/><path d="M186 175h26M74 175h20" stroke="#6b4426" stroke-width="11"/>
    <g transform="translate(22 66)"><g class="nod">${head}</g></g>
    <g class="zzz">${[0, 1, 2].map((i) => `<path style="--i:${i}" d="M0 0h11l-11 13h11" stroke="${INK}" stroke-width="2.800"/>`).join("")}</g>
  </g>`;
