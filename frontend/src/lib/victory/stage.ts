/** A scene's drawing (tools/art/victory.py) and how its poses reach it. */
import { figureOf, pose as bent, type Body, type Figure } from "./figure";
import { transform, type Pose } from "./rig";

const fetched = new Map<string, Promise<string | null>>();

/** The whole picture, from back to front: what is behind, the avatar and what is before.
 *  Null without a connection, and asked for again the next time. */
export function stage(character: string): Promise<string | null> {
  let one = fetched.get(character);
  if (!one) {
    one = fetch(`/victory/${character}.svg`)
      .then(async (res) => (res.ok ? layered(await res.text()) : null))
      .catch(() => null)
      .then((found) => {
        if (!found) fetched.delete(character);
        return found;
      }); // prettier-ignore
    fetched.set(character, one);
  }
  return one;
}

/** Its layers, as parts. */
function layered(file: string): string | null {
  const [, ...layers] = file.replace(/<\/svg>\s*$/, "").split(/(?=<g data-layer=)/);
  return layers.length === 3 ? layers.join("").replaceAll("data-layer", "data-part") : null;
}

type Part = SVGElement & { at?: string; off?: boolean; fade?: number };
const parts = new WeakMap<Element, Map<string, Part[]>>();

/** Put every part where the pose says. Only what changed is written. */
export function paint(svg: SVGSVGElement, pose: Pose): void {
  let named = parts.get(svg);
  if (!named) {
    named = new Map();
    for (const el of svg.querySelectorAll<Part>("[data-part]")) {
      const name = el.dataset.part!;
      named.set(name, [...(named.get(name) ?? []), el]);
    }
    parts.set(svg, named);
  }
  for (const [name, place] of Object.entries(pose)) {
    const at = transform(place);
    for (const el of named.get(name) ?? []) {
      if (place.show !== undefined && el.off !== !place.show) {
        el.off = !place.show;
        // display, not visibility: a hidden part's own parts would show through.
        el.removeAttribute("visibility");
        el.style.display = place.show ? "" : "none";
      }
      if (place.fade !== undefined && el.fade !== place.fade) {
        el.fade = place.fade;
        el.style.opacity = place.fade < 1 ? String(place.fade) : "";
      }
      if (place.show !== false && el.at !== at) {
        el.at = at;
        el.setAttribute("transform", at);
      }
    }
  }
}

const figures = new WeakMap<Element, Figure | null>();

/** Bend the avatar into so much of its pose. */
export function shape(svg: SVGSVGElement, body: Body, taken: number): void {
  let figure = figures.get(svg);
  if (figure === undefined) {
    const layer = svg.querySelector('[data-part="character"]');
    figures.set(svg, (figure = layer && figureOf(layer, body)));
  }
  if (figure) bent(figure, taken);
}
