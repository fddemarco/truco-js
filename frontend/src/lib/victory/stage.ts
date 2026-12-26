/** A scene's drawing (tools/art/victory.py) and how its poses reach it. */
import { transform, type Pose } from "./rig";

const fetched = new Map<string, Promise<string | null>>();

/** The whole picture, from back to front: what is behind, the avatar, what is before, and over.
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

/** All but what covers the window is the world: a blow shakes it whole. */
function layered(file: string): string | null {
  const [, ...layers] = file.replace(/<\/svg>\s*$/, "").split(/(?=<g data-layer=)/);
  if (layers.length !== 4) return null;
  const [back, character, front, over] = layers.map((l) => l.replace("data-layer", "data-part"));
  return `<g data-part="world">${back}${character}${front}</g>${over}`;
}

type Part = SVGElement & { at?: string; off?: boolean };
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
      if (place.show !== false && el.at !== at) {
        el.at = at;
        el.setAttribute("transform", at);
      }
    }
  }
}
