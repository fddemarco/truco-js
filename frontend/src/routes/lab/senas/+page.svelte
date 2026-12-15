<script lang="ts">
  import { onDestroy } from "svelte";
  import { SENA_NAMES, SENAS, SPOTS, type Sena } from "$lib/avatar/avatar";
  import Avatar from "$lib/components/Avatar.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { log } from "$lib/log";
  import { profile } from "$lib/profile.svelte";
  import { DETECTORS, Pipeline, type DetectorKind, type Made } from "$lib/senas/detectors";
  import { features, type FaceFrame, type Features, type View } from "$lib/senas/features";
  import { ALTERNATIVES, isSena, OFFICIAL, type Binding, type Gesture } from "$lib/senas/gestures";
  import { FaceCamera } from "$lib/senas/landmarker";

  const MIRROR_KEY = "lab:senas:mirror";
  const DETECTOR_KEY = "lab:senas:detector";
  const BINDING_KEY = "lab:senas:binding";
  const SMOOTH_KEY = "lab:senas:smooth";
  /** The señas the camera reads badly with their official face: each may take an alternative. */
  const HARD: Sena[] = ["sena_05", "sena_12"];

  const camera = new FaceCamera();
  onDestroy(() => camera.close());

  function stored<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  let video = $state<HTMLVideoElement>();
  let status = $state<"idle" | "loading" | "on" | "error">("idle");
  let error = $state<string | null>(null);
  let delegate = $state("");
  let fps = $state(0);
  let inferMs = $state(0);
  let face = $state(true);
  let mirror = $state(localStorage.getItem(MIRROR_KEY) === "1");
  const storedKind = stored<string>(DETECTOR_KEY, "geometry");
  let kind = $state<DetectorKind>(
    (DETECTORS as readonly string[]).includes(storedKind)
      ? (storedKind as DetectorKind)
      : "geometry",
  );
  let smooth = $state<number>(stored(SMOOTH_KEY, 0.5));
  let binding = $state<Binding>({ ...OFFICIAL, ...stored<Binding>(BINDING_KEY, {}) });
  let act = $state<Partial<Record<Gesture, number>> | null>(null);
  let holding = $state<Sena | null>(null);
  let made = $state<Made[]>([]);
  let latest: Features | null = null;
  let view: View = { w: 640, h: 480 };

  $effect(() => localStorage.setItem(MIRROR_KEY, mirror ? "1" : "0"));
  $effect(() => localStorage.setItem(DETECTOR_KEY, JSON.stringify(kind)));
  $effect(() => localStorage.setItem(SMOOTH_KEY, JSON.stringify(smooth)));
  $effect(() => localStorage.setItem(BINDING_KEY, JSON.stringify(binding)));

  let pipeline: Pipeline | null = null;
  // A new pipeline whenever a setting changes (the live view starts over).
  $effect(() => {
    pipeline = new Pipeline(kind, {
      binding: $state.snapshot(binding),
      view,
      mirror,
      smooth,
    });
    holding = null;
  });

  let frames: number[] = [];
  function onReading(frame: FaceFrame) {
    latest = frame.bs ? features(frame, view, mirror) : null;
    face = frame.bs !== null;
    if (!pipeline) {
      act = null;
      return;
    }
    const step = pipeline.push(frame);
    act = step.act;
    holding = step.holding;
    if (step.made) {
      made = [step.made, ...made].slice(0, 12);
      log.info("lab.senas.made", {
        sena: step.made.sena,
        gesture: step.made.gesture,
        duration_ms: step.made.durationMs,
        detector: kind,
      });
    }
  }

  async function start() {
    if (!video) return;
    status = "loading";
    error = null;
    try {
      await camera.load();
      delegate = camera.delegate;
      await camera.start(video, (r) => {
        frames = [...frames.filter((f) => r.at - f < 1000), r.at];
        fps = frames.length;
        inferMs = r.inferMs;
        if (r.view.w !== view.w || r.view.h !== view.h) {
          view = r.view;
          if (pipeline) pipeline.opts.view = view;
        }
        onReading(r.frame);
      });
      status = "on";
      log.info("lab.senas.started", { delegate });
    } catch (e) {
      status = "error";
      error = e instanceof Error ? e.message : String(e);
    }
  }

  function stop() {
    camera.stop();
    pipeline?.reset();
    status = "idle";
    act = null;
    holding = null;
  }

  const gestureText = (g: Gesture): string =>
    isSena(g)
      ? t(`sena.gesture.${SPOTS[g][0]}` as MessageKey)
      : t(`lab.senas.do.${g}` as MessageKey);

  const shown = $derived(SENAS.flatMap((s) => (binding[s] ? [[s, binding[s]!] as const] : [])));

  // The raw values, for tuning: the ones the detectors read most.
  const RAW = [
    "noseSneerLeft",
    "noseSneerRight",
    "mouthRollLower",
    "mouthUpperUpLeft",
    "browDownLeft",
    "cheekPuff",
    "mouthPressLeft",
    "jawOpen",
    "mouthSmileLeft",
    "g.noseLip",
    "g.alaEye",
    "g.browEye",
    "g.eyeOpen",
    "g.lowerLip",
    "g.mouthH",
    "g.lowerLipBack",
    "p.teeth",
    "p.lipRed",
    "p.noseCrease",
  ];
  let raw = $state<Features>({});
  const rawTimer = setInterval(() => {
    if (latest) raw = latest;
  }, 250);
  onDestroy(() => clearInterval(rawTimer));
</script>

<div class="mx-auto max-w-4xl space-y-6">
  <PageHeader title={t("lab.senas.title")} intro={t("lab.senas.intro")} back="/lab" />

  <div class="grid gap-6 md:grid-cols-2">
    <section class="card space-y-3">
      <div class="relative overflow-hidden rounded-xl bg-slate-900">
        <!-- Mirrored like a selfie; the frames never leave this tab. -->
        <video
          bind:this={video}
          class="aspect-[4/3] w-full -scale-x-100 object-cover"
          playsinline
          muted
        ></video>
        {#if status === "on"}
          <span
            class="absolute top-2 left-2 rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white"
            >● {t("lab.senas.cameraOn")}</span
          >
          <span
            class="absolute top-2 right-2 rounded bg-black/60 px-2 py-0.5 font-mono text-xs text-white"
            >{fps} fps · {inferMs.toFixed(0)} ms · {delegate} · {camera.runsIn}</span
          >
          {#if !face}
            <span
              class="absolute inset-x-0 bottom-2 mx-auto w-fit rounded bg-black/60 px-2 py-0.5 text-sm text-white"
              >{t("lab.senas.noFace")}</span
            >
          {/if}
        {/if}
      </div>
      <div class="flex flex-wrap gap-2">
        {#if status === "on"}
          <button class="btn" onclick={stop}>{t("lab.senas.stop")}</button>
        {:else}
          <button class="btn btn-primary" disabled={status === "loading"} onclick={start}>
            {status === "loading" ? t("lab.loading") : t("lab.senas.start")}
          </button>
        {/if}
      </div>
      <label class="flex items-center gap-2 text-sm">
        <input type="checkbox" bind:checked={mirror} />
        {t("lab.senas.mirror")}
      </label>
      <p class="text-xs text-slate-500">{t("lab.senas.privacy")}</p>
      {#if error}<p class="text-sm text-red-600">{error}</p>{/if}
    </section>

    <section class="card flex flex-col items-center gap-2">
      <Avatar
        character={profile.character}
        label={profile.name || "—"}
        sena={holding ?? undefined}
        spot={holding ? SPOTS[holding][0] : undefined}
        class="w-40"
      />
      <p class="min-h-6 text-center font-bold">{holding ? SENA_NAMES[holding] : "—"}</p>
      {#if made.length}
        <ul class="w-full divide-y divide-slate-100 text-sm">
          {#each made as m, i (i)}
            <li class="flex justify-between py-1">
              <span>{SENA_NAMES[m.sena]}</span>
              <span class="font-mono text-xs text-slate-500">{m.durationMs} ms</span>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  </div>

  <section class="card space-y-3">
    <div class="flex flex-wrap items-end gap-4 text-sm">
      <label class="space-y-1">
        <span class="block font-semibold">{t("lab.senas.detector")}</span>
        <select class="input" bind:value={kind}>
          {#each DETECTORS as k (k)}
            <option value={k}>{t(`lab.senas.detector.${k}` as MessageKey)}</option>
          {/each}
        </select>
      </label>
      <label class="space-y-1">
        <span class="block font-semibold">{t("lab.senas.smooth")} {smooth.toFixed(1)}</span>
        <input type="range" min="0" max="0.9" step="0.1" bind:value={smooth} />
      </label>
      {#each HARD as sena (sena)}
        <label class="space-y-1">
          <span class="block font-semibold"
            >{t("lab.senas.gestureFor", { sena: SENA_NAMES[sena] })}</span
          >
          <select class="input" bind:value={binding[sena]}>
            <option value={sena}>{t("lab.senas.official")}: {gestureText(sena)}</option>
            {#each ALTERNATIVES as g (g)}
              <option value={g}>{gestureText(g)}</option>
            {/each}
          </select>
        </label>
      {/each}
    </div>
    <p class="text-xs text-slate-500">{t("lab.senas.gestureHint")}</p>
  </section>

  <section class="card space-y-2">
    <h2 class="font-semibold">{t("lab.senas.signals")}</h2>
    <p class="text-xs text-slate-500">{t("lab.senas.signalsHint")}</p>
    <ul class="space-y-2">
      {#each shown as [sena, g] (sena)}
        {@const a = act?.[g] ?? 0}
        <li class="flex items-center gap-3 text-sm">
          <div class="w-56 shrink-0">
            <div class="font-semibold">{SENA_NAMES[sena]}</div>
            <div class="text-xs text-slate-500">{gestureText(g)}</div>
          </div>
          <div class="relative h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              class="h-full rounded-full {holding === sena
                ? 'bg-emerald-500'
                : a >= 1
                  ? 'bg-amber-500'
                  : 'bg-slate-400'}"
              style="width: {Math.min(100, a * 50)}%"
            ></div>
            <!-- the threshold: an activation of 1 -->
            <div class="absolute inset-y-0 left-1/2 w-0.5 bg-slate-700"></div>
          </div>
        </li>
      {/each}
    </ul>
  </section>

  <details class="card text-sm">
    <summary class="cursor-pointer font-semibold">{t("lab.senas.raw")}</summary>
    <ul class="mt-2 grid grid-cols-2 gap-x-6 font-mono text-xs sm:grid-cols-3">
      {#each RAW as name (name)}
        <li class="flex justify-between">
          <span>{name}</span><span>{(raw[name] ?? 0).toFixed(3)}</span>
        </li>
      {/each}
    </ul>
  </details>
</div>
