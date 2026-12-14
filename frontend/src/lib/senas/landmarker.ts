/**
 * The front camera through MediaPipe Face Landmarker, one blendshape reading per video frame.
 * Frames stay in this tab: only the readings leave this module, and nothing is recorded.
 *
 * Experiment (`/lab/senas`). The WASM runtime is bundled from the npm package; the model file
 * (about 3.7 MB) comes from Google's model storage, like MediaPipe's own samples.
 */
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import type { Blendshapes } from "./face";

export const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

export interface Reading {
  blendshapes: Blendshapes | null;
  /** Time spent in the model for this frame. */
  inferMs: number;
  at: number;
}

export class FaceCamera {
  private landmarker: FaceLandmarker | null = null;
  private stream: MediaStream | null = null;
  private frame = 0;
  private lastVideoTime = -1;
  delegate: "GPU" | "CPU" = "GPU";

  /** Load the runtime and model; GPU first, CPU if the GPU delegate fails. */
  async load(): Promise<void> {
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
        const cats = result.faceBlendshapes?.[0]?.categories;
        onReading({
          blendshapes: cats ? Object.fromEntries(cats.map((c) => [c.categoryName, c.score])) : null,
          inferMs,
          at: t0,
        });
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
