/**
 * Push-to-talk speech recognition in the browser with Vosk (WASM, in a worker). The model is
 * downloaded once and kept in IndexedDB by vosk-browser; the microphone opens on the first
 * press and stays open while the page is.
 *
 * Experiment (`/lab/voz`): nothing here reaches a server.
 */
import type { KaldiRecognizer, Model } from "vosk-browser";

/** Where the Spanish model is served (`pnpm vosk-model` puts it in static/models/). */
export const DEFAULT_MODEL_URL = "/models/vosk-model-small-es-0.42.tar.gz";

export interface Utterance {
  text: string;
  /** Per-word confidence, when the model reports it. */
  words: { word: string; conf: number }[];
  /** From releasing the button to the final result. */
  latencyMs: number;
}

export class PushToTalk {
  private model: Model | null = null;
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private node: ScriptProcessorNode | null = null;
  private recognizer: KaldiRecognizer | null = null;
  private pending: ((u: Utterance) => void) | null = null;
  private releasedAt = 0;
  /** Live words while talking. */
  onPartial: (text: string) => void = () => {};

  /** Load the model (downloads it the first time). */
  async load(url = DEFAULT_MODEL_URL): Promise<void> {
    const full = new URL(url, location.href).toString();
    // vosk-browser never settles when the download fails, so check the file is there first.
    const head = await fetch(full, { method: "HEAD" });
    if (!head.ok || /text\/html/.test(head.headers.get("content-type") ?? "")) {
      throw new Error(`No model at ${url} (run \`pnpm vosk-model\`)`);
    }
    const { Model } = await import("vosk-browser");
    const model = new Model(full);
    await new Promise<void>((resolve, reject) => {
      model.on("load", (m) => {
        if (m.event === "load" && m.result) resolve();
        else reject(new Error("model failed to load"));
      });
      model.on("error", (m) => reject(new Error(m.event === "error" ? m.error : "model error")));
    });
    this.model = model;
  }

  get loaded() {
    return this.model !== null;
  }

  private async openMic() {
    if (this.stream) return;
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      video: false,
    });
    this.context = new AudioContext();
    this.source = this.context.createMediaStreamSource(this.stream);
    // ScriptProcessor is deprecated but works everywhere vosk-browser does; fine for a spike.
    this.node = this.context.createScriptProcessor(4096, 1, 1);
    this.node.onaudioprocess = (e) => {
      try {
        this.recognizer?.acceptWaveform(e.inputBuffer);
      } catch {
        // The recognizer was removed between chunks.
      }
    };
    this.source.connect(this.node);
    this.node.connect(this.context.destination);
  }

  /**
   * Start listening. With a grammar, the model can only hear those phrases (or "[unk]");
   * without one it transcribes freely, to see what it makes of a word.
   */
  async press(grammar: string[] | null): Promise<void> {
    if (!this.model) throw new Error("model not loaded");
    await this.openMic();
    await this.context?.resume();
    this.stopRecognizer();
    const rec = grammar
      ? new this.model.KaldiRecognizer(this.context!.sampleRate, JSON.stringify(grammar))
      : new this.model.KaldiRecognizer(this.context!.sampleRate);
    rec.setWords(true);
    rec.on("partialresult", (m) => {
      if (m.event === "partialresult") this.onPartial(m.result.partial);
    });
    rec.on("result", (m) => {
      if (m.event !== "result" || !this.pending) return;
      const done = this.pending;
      this.pending = null;
      done({
        text: m.result.text,
        words: (m.result.result ?? []).map((w) => ({ word: w.word, conf: w.conf })),
        latencyMs: Math.round(performance.now() - this.releasedAt),
      });
    });
    this.recognizer = rec;
  }

  /** Stop listening and get what was said. */
  release(): Promise<Utterance> {
    const rec = this.recognizer;
    if (!rec) return Promise.resolve({ text: "", words: [], latencyMs: 0 });
    this.releasedAt = performance.now();
    return new Promise((resolve) => {
      this.pending = (u) => {
        this.stopRecognizer();
        resolve(u);
      };
      rec.retrieveFinalResult();
    });
  }

  private stopRecognizer() {
    const rec = this.recognizer;
    this.recognizer = null;
    if (rec) rec.remove();
  }

  close() {
    this.stopRecognizer();
    this.node?.disconnect();
    this.source?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.context?.close();
    this.model?.terminate();
    this.stream = null;
    this.context = null;
    this.model = null;
  }
}
