/**
 * Reading camera frames cheaply, shared by the camera on the page and its worker
 * (`landmarker.ts`, `face.worker.ts`):
 *
 * - `FramePacer`: at most so many frames a second. A signal counts once held a quarter of a
 *   second (HOLD_MS), so 15 frames a second still see it in four frames, at half the work of a
 *   30 fps camera.
 * - `Cropper`: both crops (mouth and nose, see `features.ts`) cut into one small canvas, read
 *   back once a frame, never resized.
 * - `readFrame`: the model on one image, its landmarks as a typed array, and the crops.
 *
 * No DOM beyond a canvas (an OffscreenCanvas in the worker).
 */
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import {
  MOUTH_H,
  MOUTH_W,
  mouthBox,
  NOSE_H,
  NOSE_W,
  noseBox,
  type Box,
  type FaceFrame,
  type View,
} from "./features";

/** Frames read a second by default (a camera sends 30). */
export const DEFAULT_FPS = 15;

/** Lets through at most `fps` frames a second; 0 lets every frame through. */
export class FramePacer {
  private last = -Infinity;

  constructor(public fps = DEFAULT_FPS) {}

  /** Whether the frame at `t` (ms) is read. */
  take(t: number): boolean {
    if (this.fps <= 0) return true;
    // Some slack: a camera's frames come only roughly on time.
    if (t - this.last < (1000 / this.fps) * 0.85) return false;
    this.last = t;
    return true;
  }

  reset() {
    this.last = -Infinity;
  }
}

/** The crops canvas: the mouth on the left, the nose beside it. */
export const CROPS_W = MOUTH_W + NOSE_W;
export const CROPS_H = Math.max(MOUTH_H, NOSE_H);

/** The mouth (RGB) and nose (grey) crops out of the crops canvas's RGBA pixels. */
export function splitCrops(
  rgba: ArrayLike<number>,
  hasMouth: boolean,
  hasNose: boolean,
): { mouth?: Uint8Array; nose?: Uint8Array } {
  const out: { mouth?: Uint8Array; nose?: Uint8Array } = {};
  if (hasMouth) {
    const mouth = new Uint8Array(MOUTH_W * MOUTH_H * 3);
    for (let y = 0, j = 0; y < MOUTH_H; y++)
      for (let x = 0; x < MOUTH_W; x++, j += 3) {
        const i = (y * CROPS_W + x) * 4;
        mouth[j] = rgba[i];
        mouth[j + 1] = rgba[i + 1];
        mouth[j + 2] = rgba[i + 2];
      }
    out.mouth = mouth;
  }
  if (hasNose) {
    const nose = new Uint8Array(NOSE_W * NOSE_H);
    for (let y = 0, j = 0; y < NOSE_H; y++)
      for (let x = 0; x < NOSE_W; x++, j++) {
        const i = (y * CROPS_W + MOUTH_W + x) * 4;
        nose[j] = Math.round(0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]);
      }
    out.nose = nose;
  }
  return out;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Cuts the mouth and nose out of a frame: two draws, one read back. */
export class Cropper {
  private ctx: Ctx | null;

  constructor(canvas: HTMLCanvasElement | OffscreenCanvas) {
    canvas.width = CROPS_W;
    canvas.height = CROPS_H;
    this.ctx = canvas.getContext("2d", { willReadFrequently: true }) as Ctx | null;
  }

  cut(source: CanvasImageSource, lm: Float32Array, view: View) {
    const ctx = this.ctx;
    if (!ctx) return {};
    const draw = (box: Box, x: number, w: number, h: number) => {
      if (box.w < 2 || box.h < 2) return false;
      ctx.drawImage(source, box.x, box.y, box.w, box.h, x, 0, w, h);
      return true;
    };
    const mouth = draw(mouthBox(lm, view), 0, MOUTH_W, MOUTH_H);
    const nose = draw(noseBox(lm, view), MOUTH_W, NOSE_W, NOSE_H);
    if (!mouth && !nose) return {};
    return splitCrops(ctx.getImageData(0, 0, CROPS_W, CROPS_H).data, mouth, nose);
  }
}

/** The model on one image (`t` in ms, increasing), with its landmarks and crops. */
export function readFrame(
  landmarker: FaceLandmarker,
  source: HTMLVideoElement | ImageBitmap,
  t: number,
  view: View,
  cropper: Cropper,
): { frame: FaceFrame; inferMs: number } {
  const t0 = performance.now();
  const result = landmarker.detectForVideo(source, t);
  const inferMs = performance.now() - t0;
  const cats = result.faceBlendshapes?.[0]?.categories;
  const points = result.faceLandmarks?.[0];
  const frame: FaceFrame = { t, bs: null };
  if (cats) {
    const bs: Record<string, number> = {};
    for (const c of cats) bs[c.categoryName] = c.score;
    frame.bs = bs;
  }
  if (cats && points) {
    const lm = new Float32Array(points.length * 3);
    for (let i = 0; i < points.length; i++) {
      lm[i * 3] = points[i].x;
      lm[i * 3 + 1] = points[i].y;
      lm[i * 3 + 2] = points[i].z;
    }
    frame.lm = lm;
    Object.assign(frame, cropper.cut(source, lm, view));
  }
  return { frame, inferMs };
}
