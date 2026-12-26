/** A scene's drawings (tools/art/victory.py) and how its poses reach them. */
import { transform, type Pose } from "./rig";

const fetched = new Map<string, Promise<string | null>>();

/** What is inside a drawing. Null without a connection, and asked for again the next time. */
function drawing(name: string): Promise<string | null> {
  let one = fetched.get(name);
  if (!one) {
    one = fetch(`/victory/${name}.svg`)
      .then(async (res) => (res.ok ? (await res.text()).replace(/^<svg[^>]*>|<\/svg>\s*$/g, "") : null))
      .catch(() => null)
      .then((found) => {
        if (!found) fetched.delete(name);
        return found;
      }); // prettier-ignore
    fetched.set(name, one);
  }
  return one;
}

/** The whole picture, from back to front: what is behind, the avatar, what is before, and over. */
export async function stage(character: string, scene: string): Promise<string | null> {
  const [puppet, around] = await Promise.all([drawing(character), drawing(scene)]);
  if (!puppet || !around) return null;
  const layers = around
    .split(/(?=<g data-layer=)/)
    .filter((l) => l.trim())
    .map((l) => l.replace("data-layer", "data-part"));
  const [back, front, over] = layers;
  return `<g data-part="world">${back}<g data-part="character">${puppet}</g>${front}</g>${over}`;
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
