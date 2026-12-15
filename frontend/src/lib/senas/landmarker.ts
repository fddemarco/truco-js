/**
 * The front camera through MediaPipe Face Landmarker: the blendshapes, the 478 landmarks and
 * two small crops (mouth and nose, see `features.ts`) for each frame read. Frames stay in this
 * tab: only the readings leave this module, and nothing is sent anywhere.
 *
 * Cheap enough to run beside the table:
 * - At most `maxFps` frames a second (15 by default, `FramePacer`), each taken when the video
 *   has a new one (requestVideoFrameCallback where the browser has it), never two at once.
 * - The model runs in a worker (`face.worker.ts`) where the browser can (module workers,
 *   OffscreenCanvas, createImageBitmap): the page only grabs the frame. Elsewhere, or if the
 *   worker fails to load, it runs on the page as before.
 * - Both crops are cut into one small canvas and read back once.
 *
 * The WASM runtime is bundled from the npm package; the model file (about 3.7 MB) comes from
 * Google's model storage, like MediaPipe's own samples. Import this module lazily: it is only
 * needed once the camera is switched on.
 */
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import type { FaceFrame, View } from "./features";
import { Cropper, DEFAULT_FPS, FramePacer, readFrame } from "./frames";
import type { FromWorker, ToWorker } from "./face.worker";

export const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

export interface Reading {
  frame: FaceFrame;
  view: View;
  /** Time spent in the model for this frame. */
  inferMs: number;
  at: number;
}

export interface FaceCameraOptions {
  /** Frames read a second at most; 0 reads every frame the camera sends. */
  maxFps?: number;
  /** Run the model in a worker when the browser can (default true). */
  worker?: boolean;
}

type VideoWithCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: () => void) => number;
  cancelVideoFrameCallback?: (id: number) => void;
};

/** Whether this browser can run the model in a worker. */
function workerCapable(): boolean {
  return (
    typeof Worker !== "undefined" &&
    typeof OffscreenCanvas !== "undefined" &&
    typeof createImageBitmap !== "undefined"
  );
}

export class FaceCamera {
  private landmarker: FaceLandmarker | null = null;
  private worker: Worker | null = null;
  private stream: MediaStream | null = null;
  private video: VideoWithCallback | null = null;
  private frameId = 0;
  private lastVideoTime = -1;
  private inFlight = false;
  private cropper: Cropper | null = null;
  private pacer: FramePacer;
  private useWorker: boolean;
  private onReading: ((r: Reading) => void) | null = null;
  delegate: "GPU" | "CPU" = "GPU";
  /** Where the model runs: "worker" or "page". */
  runsIn: "worker" | "page" = "page";

  constructor(opts: FaceCameraOptions = {}) {
    this.pacer = new FramePacer(opts.maxFps ?? DEFAULT_FPS);
    this.useWorker = opts.worker ?? true;
  }

  /** Frames read a second at most (0: every frame). Can change while running. */
  get maxFps() {
    return this.pacer.fps;
  }
  set maxFps(fps: number) {
    this.pacer.fps = fps;
  }

  /** Load the runtime and model; in a worker if possible, GPU first, CPU if the GPU fails. */
  async load(): Promise<void> {
    if (this.landmarker || this.worker) return;
    if (this.useWorker && workerCapable() && (await this.loadWorker())) return;
    await this.loadHere();
  }

  private async loadWorker(): Promise<boolean> {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./face.worker.ts", import.meta.url), { type: "module" });
    } catch {
      return false;
    }
    const loaded = await new Promise<FromWorker | null>((resolve) => {
      worker.onmessage = (e: MessageEvent<FromWorker>) => resolve(e.data);
      worker.onerror = () => resolve(null);
      worker.postMessage({ type: "load", modelUrl: MODEL_URL } satisfies ToWorker);
    });
    if (loaded?.type !== "loaded") {
      worker.terminate();
      return false;
    }
    this.delegate = loaded.delegate;
    this.runsIn = "worker";
    worker.onmessage = (e: MessageEvent<FromWorker>) => this.fromWorker(e.data);
    worker.onerror = () => {
      this.inFlight = false;
    };
    this.worker = worker;
    return true;
  }

  private async loadHere(): Promise<void> {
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
        this.runsIn = "page";
        return;
      } catch (e) {
        if (delegate === "CPU") throw e;
      }
    }
  }

  private fromWorker(m: FromWorker) {
    if (m.type !== "reading") return;
    this.inFlight = false;
    const video = this.video;
    if (!this.stream || !video || !this.onReading) return; // stopped meanwhile
    this.onReading({
      frame: m.frame,
      view: { w: video.videoWidth, h: video.videoHeight },
      inferMs: m.inferMs,
      at: m.frame.t,
    });
  }

  /** Open the front camera into `video` (muted + playsinline, or iOS shows no frames). */
  async start(video: HTMLVideoElement, onReading: (r: Reading) => void): Promise<void> {
    if (!this.landmarker && !this.worker) throw new Error("model not loaded");
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    video.srcObject = this.stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();
    this.video = video;
    this.onReading = onReading;
    this.pacer.reset();
    this.inFlight = false;
    this.schedule();
  }

  /** The next look at the video: on its next frame if the browser says when, else next paint. */
  private schedule() {
    const video = this.video;
    if (!video || !this.stream) return;
    if (video.requestVideoFrameCallback) this.frameId = video.requestVideoFrameCallback(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  }

  private tick = () => {
    const video = this.video;
    if (!video || !this.stream) return;
    const now = performance.now();
    if (
      !this.inFlight &&
      video.readyState >= 2 &&
      video.currentTime !== this.lastVideoTime &&
      this.pacer.take(now)
    ) {
      this.lastVideoTime = video.currentTime;
      const view = { w: video.videoWidth, h: video.videoHeight };
      if (this.worker) this.toWorker(video, now, view);
      else if (this.landmarker) {
        this.cropper ??= new Cropper(document.createElement("canvas"));
        const { frame, inferMs } = readFrame(this.landmarker, video, now, view, this.cropper);
        this.onReading?.({ frame, view, inferMs, at: now });
      }
    }
    this.schedule();
  };

  private toWorker(video: HTMLVideoElement, t: number, view: View) {
    const worker = this.worker!;
    this.inFlight = true;
    createImageBitmap(video).then(
      (bitmap) => {
        if (!this.stream) {
          bitmap.close();
          this.inFlight = false;
          return;
        }
        worker.postMessage({ type: "frame", bitmap, t, view } satisfies ToWorker, [bitmap]);
      },
      () => {
        this.inFlight = false;
      },
    );
  }

  stop() {
    const video = this.video;
    if (video?.cancelVideoFrameCallback) video.cancelVideoFrameCallback(this.frameId);
    cancelAnimationFrame(this.frameId);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video = null;
    this.onReading = null;
    this.lastVideoTime = -1;
  }

  close() {
    this.stop();
    this.landmarker?.close();
    this.landmarker = null;
    this.worker?.postMessage({ type: "close" } satisfies ToWorker);
    this.worker = null;
  }
}
