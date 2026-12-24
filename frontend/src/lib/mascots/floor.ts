/** What is on a table's screen that the mascots must keep clear of, read from the page. */
import type { Box } from "./visits";

/** The table left under a 3D board, in px. */
const STRIP = 24;
/** Everything that draws something of its own. Whatever else fills its box says so: data-solid. */
const DRAWN = "img, svg, button, a, input, [data-solid]";

/**
 * The boxes taken in `scene`, in its own pixels: pictures, controls, words and what is marked
 * `data-solid` (a felt, a board). Not what is inside `own`, nor what isn't showing. `ceiling`:
 * all the floor over that element is taken but for a strip (a 3D board, which the page can't see:
 * its shot leaves some table between it and the controls under it).
 */
export function solids(scene: HTMLElement, own: HTMLElement, ceiling?: HTMLElement | null): Box[] {
  const from = scene.getBoundingClientRect();
  const boxes: Box[] = [];
  const add = (r: DOMRect) => {
    if (r.width && r.height)
      boxes.push({
        left: r.left - from.left,
        top: r.top - from.top,
        right: r.right - from.left,
        bottom: r.bottom - from.top,
      });
  };
  const shows = (el: Element) =>
    !own.contains(el) &&
    (el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true);
  for (const el of scene.querySelectorAll(DRAWN)) if (shows(el)) add(el.getBoundingClientRect());
  // Words, as wide as they are and not as their paragraph.
  const words = document.createTreeWalker(scene, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (words.nextNode()) {
    const text = words.currentNode;
    if (!text.textContent?.trim() || !text.parentElement || !shows(text.parentElement)) continue;
    range.selectNodeContents(text);
    if (range.getClientRects) for (const r of range.getClientRects()) add(r);
  }
  if (ceiling) {
    const top = ceiling.getBoundingClientRect().top - from.top - STRIP;
    boxes.push({ left: 0, top: 0, right: from.width, bottom: top });
  }
  return boxes;
}
