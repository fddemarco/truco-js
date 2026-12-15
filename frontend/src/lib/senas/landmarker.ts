/**
 * The front camera through MediaPipe Face Landmarker, one reading per video frame: the
 * blendshapes, the 478 landmarks and two small crops (mouth and nose, see `features.ts`).
 * Frames stay in this tab: only the readings leave this module, and nothing is sent anywhere.
 *
 * Experiment (`/lab/senas`). The WASM runtime is bundled from the npm package; the model file
 * (about 3.7 MB) comes from Google's model storage, like MediaPipe's own samples.
 */
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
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

export const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

export interface Reading {
  frame: FaceFrame;
  view: View;
  /** Time spent in the model for this frame. */
  inferMs: number;
  at: number;
}

export class FaceCamera {
  private landmarker: FaceLandmarker | null = null;
  private stream: MediaStream | null = null;
  private frame = 0;
  private lastVideoTime = -1;
  private canvas: HTMLCanvasElement | null = null;
  delegate: "GPU" | "CPU" = "GPU";

  /** Load the runtime and model; GPU first, CPU if the GPU delegate fails. */
  async load(): Promise<void> {
    if (this.landmarker) return;
    const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
    const fileset = { wasmLoaderPath, wasmBinaryPath };
    for (const delegate of ["GPU", "CPU"] as const) {
      try {
        this.landmarker = await FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
        });
        this.delegate = delegate;
        return;
      } catch (e) {
        if (delegate === "CPU") throw e;
      }
    }
  }

  /** A box of the video, scaled down to w x h pixels. */
  private crop(video: HTMLVideoElement, box: Box, w: number, h: number): Uint8ClampedArray | null {
    if (box.w < 2 || box.h < 2) return null;
    this.canvas ??= document.createElement("canvas");
    const c = this.canvas;
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(video, box.x, box.y, box.w, box.h, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h).data;
  }

  private crops(video: HTMLVideoElement, lm: Float32Array, view: View) {
    const m = this.crop(video, mouthBox(lm, view), MOUTH_W, MOUTH_H);
    const n = this.crop(video, noseBox(lm, view), NOSE_W, NOSE_H);
    let mouth: Uint8Array | undefined;
    let nose: Uint8Array | undefined;
    if (m) {
      mouth = new Uint8Array(MOUTH_W * MOUTH_H * 3);
      for (let i = 0, j = 0; i < m.length; i += 4, j += 3) {
        mouth[j] = m[i];
        mouth[j + 1] = m[i + 1];
        mouth[j + 2] = m[i + 2];
      }
    }
    if (n) {
      nose = new Uint8Array(NOSE_W * NOSE_H);
      for (let i = 0, j = 0; i < n.length; i += 4, j++)
        nose[j] = Math.round(0.299 * n[i] + 0.587 * n[i + 1] + 0.114 * n[i + 2]);
    }
    return { mouth, nose };
  }

  /** Open the front camera into `video` (muted + playsinline, or iOS shows no frames). */
  async start(video: HTMLVideoElement, onReading: (r: Reading) => void): Promise<void> {
    if (!this.landmarker) throw new Error("model not loaded");
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    video.srcObject = this.stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();
    const tick = () => {
      if (!this.stream || !this.landmarker) return;
      if (video.currentTime !== this.lastVideoTime && video.readyState >= 2) {
        this.lastVideoTime = video.currentTime;
        const t0 = performance.now();
        const result = this.landmarker.detectForVideo(video, t0);
        const inferMs = performance.now() - t0;
        const view = { w: video.videoWidth, h: video.videoHeight };
        const cats = result.faceBlendshapes?.[0]?.categories;
        const points = result.faceLandmarks?.[0];
        const frame: FaceFrame = {
          t: t0,
          bs: cats ? Object.fromEntries(cats.map((c) => [c.categoryName, c.score])) : null,
        };
        if (cats && points) {
          const lm = new Float32Array(points.length * 3);
          points.forEach((p, i) => {
            lm[i * 3] = p.x;
            lm[i * 3 + 1] = p.y;
            lm[i * 3 + 2] = p.z;
          });
          frame.lm = lm;
          Object.assign(frame, this.crops(video, lm, view));
        }
        onReading({ frame, view, inferMs, at: t0 });
      }
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.lastVideoTime = -1;
  }

  close() {
    this.stop();
    this.landmarker?.close();
    this.landmarker = null;
  }
}
