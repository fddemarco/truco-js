/**
 * The face model off the page's thread: the camera (`landmarker.ts`) sends a frame as an
 * ImageBitmap, this worker runs MediaPipe Face Landmarker on it, cuts the crops and sends the
 * reading back, so the table's animations never wait for the model.
 *
 * A module worker loads MediaPipe's ES module build of the WASM loader
 * (vision_wasm_module_internal), which sets its factory on globalThis.
 *
 * Messages in: `load` (the model URL), `frame` (bitmap, t, view), `close`.
 * Out: `loaded` (delegate) or `failed` (message), and `reading` per frame (FaceFrame, inferMs).
 */
/// <reference lib="webworker" />
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_module_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url";
import type { View } from "./features";
import { Cropper, readFrame } from "./frames";

export type ToWorker =
  | { type: "load"; modelUrl: string }
  | { type: "frame"; bitmap: ImageBitmap; t: number; view: View }
  | { type: "close" };

export type FromWorker =
  | { type: "loaded"; delegate: "GPU" | "CPU" }
  | { type: "failed"; message: string }
  | { type: "reading"; frame: import("./features").FaceFrame; inferMs: number };

const scope = self as unknown as DedicatedWorkerGlobalScope;
let landmarker: FaceLandmarker | null = null;
let cropper: Cropper | null = null;

const post = (m: FromWorker, transfer: Transferable[] = []) => scope.postMessage(m, transfer);

async function load(modelUrl: string) {
  const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
  const fileset = { wasmLoaderPath, wasmBinaryPath };
  let last: unknown = null;
  for (const delegate of ["GPU", "CPU"] as const) {
    try {
      landmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: modelUrl, delegate },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
      });
      cropper = new Cropper(new OffscreenCanvas(1, 1));
      post({ type: "loaded", delegate });
      return;
    } catch (e) {
      last = e;
    }
  }
  post({ type: "failed", message: last instanceof Error ? last.message : String(last) });
}

scope.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  if (m.type === "load") void load(m.modelUrl);
  else if (m.type === "frame") {
    // Always answer: the camera sends the next frame only once this one is read.
    try {
      if (!landmarker || !cropper) throw new Error("model not loaded");
      const { frame, inferMs } = readFrame(landmarker, m.bitmap, m.t, m.view, cropper);
      const transfer: Transferable[] = [];
      if (frame.lm instanceof Float32Array) transfer.push(frame.lm.buffer);
      post({ type: "reading", frame, inferMs }, transfer);
    } catch {
      post({ type: "reading", frame: { t: m.t, bs: null }, inferMs: 0 });
    } finally {
      m.bitmap.close();
    }
  } else if (m.type === "close") {
    landmarker?.close();
    landmarker = null;
    scope.close();
  }
};
