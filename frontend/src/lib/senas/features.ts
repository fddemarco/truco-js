/**
 * What the detectors read from one camera frame (experiment, `/lab/senas`): the tracker's 52
 * blendshape scores, plus measurements of its 478 face landmarks (`g.*`) and of two small
 * crops of the image (`p.*`), for the señas no blendshape captures well:
 *
 * - Wrinkling the nose (sena_12) lifts the nostril wings and the upper lip toward the nose,
 *   draws the inner brows down and together, narrows the eyes and creases the nose bridge.
 * - Biting the lower lip (sena_05) hides the lower lip's red under the upper teeth: the lower
 *   lip looks thinner, teeth show while the jaw stays closed.
 *
 * Landmark measurements are in a frame of the face: the eye line is the x axis and the
 * distance between the outer eye corners is the unit, so they don't change with the face's
 * distance to the camera or a tilted head. They still differ from face to face, so detectors
 * compare them with the player's neutral face (a calibration or a rolling baseline).
 *
 * Pure: no camera, no DOM.
 */
import { mirrored, type Blendshapes } from "./face.ts";

/** One camera frame as the detectors see it, live or replayed from a trace. */
export interface FaceFrame {
  /** Milliseconds, on the clock of the recording. */
  t: number;
  /** Blendshape scores, or null when no face was found. */
  bs: Blendshapes | null;
  /** The 478 landmarks, x, y, z each (x and y over the image's width and height, like MediaPipe). */
  lm?: ArrayLike<number>;
  /** The mouth crop: MOUTH_W x MOUTH_H, RGB. */
  mouth?: Uint8Array;
  /** The nose crop: NOSE_W x NOSE_H, grey. */
  nose?: Uint8Array;
}

/** The video's size in pixels, for landmark coordinates. */
export interface View {
  w: number;
  h: number;
}

export const MOUTH_W = 32;
export const MOUTH_H = 16;
export const NOSE_W = 24;
export const NOSE_H = 24;

/** Landmark indices (MediaPipe's canonical face mesh). R and L are the image's. */
export const LM = {
  eyeOuterR: 33,
  eyeOuterL: 263,
  eyeInnerR: 133,
  eyeInnerL: 362,
  lidUpR: 159,
  lidLowR: 145,
  lidUpL: 386,
  lidLowL: 374,
  browInnerR: 55,
  browInnerL: 285,
  noseBridge: 168,
  noseTip: 1,
  subnasale: 2,
  alaR: 64,
  alaL: 294,
  lipTop: 0,
  lipUpperInner: 13,
  lipLowerInner: 14,
  lipBottom: 17,
  cornerR: 61,
  cornerL: 291,
  chin: 152,
} as const;

interface P {
  x: number;
  y: number;
  z: number;
}

function point(lm: ArrayLike<number>, i: number, view: View): P {
  return { x: lm[i * 3] * view.w, y: lm[i * 3 + 1] * view.h, z: lm[i * 3 + 2] * view.w };
}

const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

/** A frame of the face: origin between the outer eye corners, x along the eye line. */
function faceFrame(lm: ArrayLike<number>, view: View) {
  const r = point(lm, LM.eyeOuterR, view);
  const l = point(lm, LM.eyeOuterL, view);
  const unit = Math.max(1e-6, dist(r, l));
  const ux = (l.x - r.x) / unit;
  const uy = (l.y - r.y) / unit;
  const ox = (l.x + r.x) / 2;
  const oy = (l.y + r.y) / 2;
  /** A landmark in face units: x along the eye line, y down the face. */
  const at = (i: number) => {
    const p = point(lm, i, view);
    const dx = p.x - ox;
    const dy = p.y - oy;
    return { x: (dx * ux + dy * uy) / unit, y: (-dx * uy + dy * ux) / unit, z: p.z / unit };
  };
  return { at, unit };
}

/** Landmark measurements in face units (`g.*`). */
export function geometry(lm: ArrayLike<number>, view: View): Record<string, number> {
  const { at } = faceFrame(lm, view);
  const d = (a: number, b: number) => {
    const p = at(a);
    const q = at(b);
    return Math.hypot(p.x - q.x, p.y - q.y);
  };
  const mean = (a: number, b: number) => (a + b) / 2;
  return {
    // Nose: the upper lip pulled up to the nose, the wings lifted and flared.
    "g.noseLip": d(LM.subnasale, LM.lipTop),
    "g.alaY": mean(at(LM.alaR).y, at(LM.alaL).y),
    "g.alaWidth": d(LM.alaR, LM.alaL),
    "g.alaEye": mean(d(LM.alaR, LM.eyeInnerR), d(LM.alaL, LM.eyeInnerL)),
    // Brows drawn down and together, eyes narrowed.
    "g.browEye": mean(d(LM.browInnerR, LM.eyeInnerR), d(LM.browInnerL, LM.eyeInnerL)),
    "g.browGap": d(LM.browInnerR, LM.browInnerL),
    "g.eyeOpen": mean(d(LM.lidUpR, LM.lidLowR), d(LM.lidUpL, LM.lidLowL)),
    // Mouth: each lip's red, the gap between them, the mouth's size.
    "g.upperLip": d(LM.lipTop, LM.lipUpperInner),
    "g.lowerLip": d(LM.lipLowerInner, LM.lipBottom),
    "g.lipGap": at(LM.lipLowerInner).y - at(LM.lipUpperInner).y,
    "g.mouthH": d(LM.lipTop, LM.lipBottom),
    "g.mouthW": d(LM.cornerR, LM.cornerL),
    "g.lipChin": d(LM.lipBottom, LM.chin),
    // A bitten lower lip is pulled back toward the teeth.
    "g.lowerLipBack": at(LM.lipBottom).z - at(LM.lipTop).z,
  };
}

/** A box in image pixels. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function boxAround(points: P[], padX: number, padY: number): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const w = x1 - x0;
  const h = y1 - y0;
  return { x: x0 - w * padX, y: y0 - h * padY, w: w * (1 + 2 * padX), h: h * (1 + 2 * padY) };
}

/** Where the mouth crop is cut from: corners, the top of the upper lip, the lower lip's bottom. */
export function mouthBox(lm: ArrayLike<number>, view: View): Box {
  const p = (i: number) => point(lm, i, view);
  return boxAround([p(LM.cornerR), p(LM.cornerL), p(LM.lipTop), p(LM.lipBottom)], 0.1, 0.2);
}

/** Where the nose crop is cut from: between the eyes down to the nose tip, wing to wing. */
export function noseBox(lm: ArrayLike<number>, view: View): Box {
  const p = (i: number) => point(lm, i, view);
  return boxAround([p(LM.noseBridge), p(LM.noseTip), p(LM.alaR), p(LM.alaL)], 0.05, 0.05);
}

/**
 * Measurements of the crops (`p.*`):
 * - `p.teeth`: the share of the mouth crop that looks like teeth (brighter than the skin around
 *   the mouth, with little colour).
 * - `p.lipRed`: the share of the crop's lower half that looks like lip (red over green and blue).
 * - `p.noseCrease`: horizontal edges on the nose bridge (wrinkles), over its brightness.
 */
export function pixels(mouth?: Uint8Array, nose?: Uint8Array): Record<string, number> {
  const out: Record<string, number> = {};
  if (mouth && mouth.length === MOUTH_W * MOUTH_H * 3) {
    // The skin's brightness: the median of the crop's border, which is mostly skin.
    const border: number[] = [];
    for (let y = 0; y < MOUTH_H; y++)
      for (let x = 0; x < MOUTH_W; x++)
        if (y === 0 || y === MOUTH_H - 1 || x === 0 || x === MOUTH_W - 1) {
          const i = (y * MOUTH_W + x) * 3;
          border.push((mouth[i] + mouth[i + 1] + mouth[i + 2]) / 3);
        }
    border.sort((a, b) => a - b);
    const skin = Math.max(1, border[border.length >> 1]);
    let teeth = 0;
    let red = 0;
    for (let y = 0; y < MOUTH_H; y++)
      for (let x = 0; x < MOUTH_W; x++) {
        const i = (y * MOUTH_W + x) * 3;
        const [r, g, b] = [mouth[i], mouth[i + 1], mouth[i + 2]];
        const lum = (r + g + b) / 3;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        if (lum > skin * 1.1 && chroma < 0.25 * lum) teeth++;
        if (y >= MOUTH_H / 2 && r > g * 1.3 && r > b * 1.15) red++;
      }
    out["p.teeth"] = teeth / (MOUTH_W * MOUTH_H);
    out["p.lipRed"] = red / ((MOUTH_W * MOUTH_H) / 2);
  }
  if (nose && nose.length === NOSE_W * NOSE_H) {
    let edges = 0;
    let sum = 0;
    let n = 0;
    // The middle half of the columns: the bridge, not the cheeks beside it.
    for (let y = 0; y < NOSE_H - 1; y++)
      for (let x = NOSE_W / 4; x < (3 * NOSE_W) / 4; x++) {
        edges += Math.abs(nose[(y + 1) * NOSE_W + x] - nose[y * NOSE_W + x]);
        sum += nose[y * NOSE_W + x];
        n++;
      }
    out["p.noseCrease"] = sum > 0 ? edges / sum : 0;
  }
  return out;
}

/** Every feature of a frame: blendshapes by name, `g.*` and `p.*`. Null without a face. */
export function features(frame: FaceFrame, view: View, mirror = false): Features | null {
  if (!frame.bs) return null;
  const out: Features = { ...(mirror ? mirrored(frame.bs) : frame.bs) };
  if (frame.lm && frame.lm.length >= 468 * 3) Object.assign(out, geometry(frame.lm, view));
  Object.assign(out, pixels(frame.mouth, frame.nose));
  return out;
}

export type Features = Record<string, number>;
