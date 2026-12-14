<script lang="ts">
  import { onDestroy } from "svelte";
  import { SENA_NAMES, SENAS, SPOTS, type Sena } from "$lib/avatar/avatar";
  import Avatar from "$lib/components/Avatar.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { log } from "$lib/log";
  import { profile } from "$lib/profile.svelte";
  import {
    activations,
    calibrate,
    SenaTracker,
    strongest,
    type Blendshapes,
    type Calibration,
    type SenaMade,
  } from "$lib/senas/face";
  import { FaceCamera } from "$lib/senas/landmarker";

  const CAL_KEY = "lab:senas:calibration";
  const MIRROR_KEY = "lab:senas:mirror";

  const camera = new FaceCamera();
  const tracker = new SenaTracker();
  onDestroy(() => camera.close());

  let video = $state<HTMLVideoElement>();
  let status = $state<"idle" | "loading" | "on" | "error">("idle");
  let error = $state<string | null>(null);
  let delegate = $state("");
  let fps = $state(0);
  let inferMs = $state(0);
  let face = $state(true);
  let mirror = $state(localStorage.getItem(MIRROR_KEY) === "1");
  // Biting the lower lip has no blendshape: off until it proves itself.
  let enabled = $state<Sena[]>(SENAS.filter((s) => s !== "sena_05"));
  let calibration = $state<Calibration | undefined>(loadCalibration());
  let act = $state<Record<Sena, number> | null>(null);
  let holding = $state<Sena | null>(null);
  let made = $state<SenaMade[]>([]);
  let latest: Blendshapes | null = null;

  function loadCalibration(): Calibration | undefined {
    try {
      const raw = localStorage.getItem(CAL_KEY);
      return raw ? (JSON.parse(raw) as Calibration) : undefined;
    } catch {
      return undefined;
    }
  }

  $effect(() => localStorage.setItem(MIRROR_KEY, mirror ? "1" : "0"));

  let frames: number[] = [];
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
        face = r.blendshapes !== null;
        latest = r.blendshapes;
        if (recording) recording.push(r.blendshapes);
        if (!r.blendshapes || calibrating) {
          act = null;
          return;
        }
        act = activations(r.blendshapes, { mirror, calibration, enabled });
        const done = tracker.update(strongest(act), r.at);
        holding = tracker.holding?.sena ?? null;
        if (done) {
          made = [done, ...made].slice(0, 12);
          log.info("lab.senas.made", { sena: done.sena, duration_ms: done.durationMs });
        }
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
    tracker.reset();
    status = "idle";
    act = null;
    holding = null;
  }

  // Calibration: two seconds of a neutral face, then two of each enabled seña.
  const STEP_MS = 2500;
  let calibrating = $state(false);
  let calStep = $state<"neutral" | Sena>("neutral");
  let recording: (Blendshapes | null)[] | null = null;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async function record(ms: number): Promise<Blendshapes[]> {
    recording = [];
    await sleep(ms);
    const got = recording.filter((b): b is Blendshapes => b !== null);
    recording = null;
    return got;
  }

  async function runCalibration() {
    calibrating = true;
    tracker.reset();
    calStep = "neutral";
    await sleep(800);
    const neutral = await record(STEP_MS);
    const senaFrames: Partial<Record<Sena, Blendshapes[]>> = {};
    for (const sena of enabled) {
      calStep = sena;
      await sleep(1000);
      senaFrames[sena] = await record(STEP_MS);
    }
    calibration = calibrate(neutral, senaFrames, mirror);
    localStorage.setItem(CAL_KEY, JSON.stringify(calibration));
    calibrating = false;
    log.info("lab.senas.calibrated", { senas: enabled.length });
  }

  function clearCalibration() {
    calibration = undefined;
    localStorage.removeItem(CAL_KEY);
  }

  function toggle(sena: Sena) {
    enabled = enabled.includes(sena) ? enabled.filter((s) => s !== sena) : [...enabled, sena];
  }

  const gesture = (sena: Sena) => t(`sena.gesture.${SPOTS[sena][0]}` as MessageKey);

  // The raw scores, for tuning: the ones the signals read.
  const RAW = [
    "browInnerUp",
    "browOuterUpLeft",
    "browOuterUpRight",
    "eyeBlinkLeft",
    "eyeBlinkRight",
    "mouthLeft",
    "mouthRight",
    "mouthRollLower",
    "mouthPucker",
    "jawOpen",
    "noseSneerLeft",
    "noseSneerRight",
  ];
  let raw = $state<Blendshapes>({});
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
            >{fps} fps · {inferMs.toFixed(0)} ms · {delegate}</span
          >
          {#if !face}
            <span
              class="absolute inset-x-0 bottom-2 mx-auto w-fit rounded bg-black/60 px-2 py-0.5 text-sm text-white"
              >{t("lab.senas.noFace")}</span
            >
          {/if}
        {/if}
        {#if calibrating}
          <div
            class="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/50 p-4 text-center text-white"
          >
            <span class="text-sm opacity-80">{t("lab.senas.calibrating")}</span>
            <span class="text-xl font-bold"
              >{calStep === "neutral" ? t("lab.senas.neutral") : gesture(calStep)}</span
            >
            {#if calStep !== "neutral"}<span class="text-sm">{SENA_NAMES[calStep]}</span>{/if}
          </div>
        {/if}
      </div>
      <div class="flex flex-wrap gap-2">
        {#if status === "on"}
          <button class="btn" onclick={stop}>{t("lab.senas.stop")}</button>
          <button class="btn" disabled={calibrating} onclick={runCalibration}
            >{t("lab.senas.calibrate")}</button
          >
          {#if calibration}
            <button class="btn" onclick={clearCalibration}>{t("lab.senas.uncalibrate")}</button>
          {/if}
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
      <p class="text-xs text-slate-500">
        {calibration ? t("lab.senas.calibrated") : t("lab.senas.defaults")}
      </p>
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

  <section class="card space-y-2">
    <h2 class="font-semibold">{t("lab.senas.signals")}</h2>
    <p class="text-xs text-slate-500">{t("lab.senas.signalsHint")}</p>
    <ul class="space-y-2">
      {#each SENAS as sena (sena)}
        {@const a = act?.[sena] ?? 0}
        <li class="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={enabled.includes(sena)}
            onchange={() => toggle(sena)}
            aria-label={SENA_NAMES[sena]}
          />
          <div class="w-48 shrink-0">
            <div class="font-semibold">{SENA_NAMES[sena]}</div>
            <div class="text-xs text-slate-500">{gesture(sena)}</div>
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
          <span>{name}</span><span>{(raw[name] ?? 0).toFixed(2)}</span>
        </li>
      {/each}
    </ul>
  </details>
</div>
