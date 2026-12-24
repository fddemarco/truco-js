import { afterEach, describe, expect, it } from "vitest";
import { solids } from "./floor";

/** An element with a place on the page: jsdom lays out nothing. */
function put(parent: Element, tag: string, [x, y, w, h]: number[], solid = false) {
  const el = parent.appendChild(document.createElement(tag));
  if (solid) el.dataset.solid = "";
  el.getBoundingClientRect = () => new DOMRect(x, y, w, h);
  return el;
}
const DOMRectBefore = globalThis.DOMRect;
globalThis.DOMRect ??= class {
  constructor(
    readonly left: number,
    readonly top: number,
    readonly width: number,
    readonly height: number,
  ) {}
  get right() {
    return this.left + this.width;
  }
  get bottom() {
    return this.top + this.height;
  }
} as unknown as typeof DOMRect;

afterEach(() => {
  document.body.replaceChildren();
  globalThis.DOMRect = DOMRectBefore ?? globalThis.DOMRect;
});

describe("solids", () => {
  it("finds the pictures, the controls and what says it is solid, in the scene's pixels", () => {
    const scene = put(document.body, "div", [10, 20, 1000, 700]);
    put(scene, "div", [10, 20, 1000, 300]); // a wrapper with nothing of its own
    put(scene, "div", [110, 120, 200, 100], true);
    put(scene, "button", [410, 620, 50, 40]);
    put(scene, "img", [0, 0, 0, 0]); // not laid out
    const own = put(scene, "div", [10, 20, 1000, 700]);
    put(own, "button", [20, 600, 80, 60]); // the mascot itself
    expect(solids(scene, own)).toEqual(
      [
        { left: 400, top: 600, right: 450, bottom: 640 },
        { left: 100, top: 100, right: 300, bottom: 200 },
      ].sort((a, b) => a.top - b.top),
    );
  });

  it("takes all the floor over a 3D table's dock but for a strip", () => {
    const scene = put(document.body, "div", [0, 0, 1000, 700]);
    const own = put(scene, "div", [0, 0, 1000, 700]);
    const dock = put(scene, "footer", [300, 600, 400, 100]);
    expect(solids(scene, own, dock)).toEqual([{ left: 0, top: 0, right: 1000, bottom: 576 }]);
  });
});
