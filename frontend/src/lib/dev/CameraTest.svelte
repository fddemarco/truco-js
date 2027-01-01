<script lang="ts">
  import { onDestroy } from "svelte";
  import { avatarSrc, SENA_NAMES, SPOTS } from "$lib/avatar/avatar";
  import { behind } from "$lib/avatar/face";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import type { DetectorKind } from "$lib/senas/detectors";
  import { features } from "$lib/senas/features";
  import type { FaceCamera } from "$lib/senas/landmarker";
  import {
    cues,
    faceShare,
    parseRecording,
    Recorder,
    replay,
    score,
    type Recording,
  } from "$lib/senas/trial";
  import Sheet from "$lib/setup/Sheet.svelte";

  // The guided test of the camera señas, over /dev: a minute of doing what it asks, then how many
  // señas it read, now and as the camera was before. Its words are in Spanish only, like /dev's.
  let { onClose }: { onClose: () => void } = $props();

  type Phase = "ready" | "loading" | "running" | "done";
  let phase = $state<Phase>("ready");
  let problem = $state<string | null>(null);
  let video = $state<HTMLVideoElement>();
  let camera: FaceCamera | null = null;
  let closed = false;

  const script = cues();
  const total = script.at(-1)!.to;
  let startedAt = 0;
  let elapsed = $state(0);
  let face = $state(true);
  let clock: ReturnType<typeof setInterval> | undefined;
  const index = $derived(script.findIndex((c) => elapsed < c.to));
  const cue = $derived(script[index] ?? script.at(-1)!);
  /** The seña to make, or while resting the one that comes next. */
  const shown = $derived(cue.ask === "rest" ? script[index + 1]?.ask : cue.ask);

  let recording = $state.raw<Recording | null>(null);
  const DETECTORS: [DetectorKind, string][] = [
    ["resting", "Ahora"],
    ["geometry", "Antes"],
  ];
  const results = $derived.by(() => {
    const rec = recording;
    if (!rec) return null;
    return DETECTORS.map(([kind, name]) => ({ name, ...score(rec.cues, replay(rec, kind)) }));
  });
  const seen = $derived(recording ? faceShare(recording) : 1);

  async function start() {
    phase = "loading";
    problem = null;
    try {
      const { FaceCamera } = await import("$lib/senas/landmarker");
      camera ??= new FaceCamera();
      await camera.load();
      if (closed || !video) return camera.close();
      const recorder = new Recorder(script);
      startedAt = Infinity;
      await camera.start(video, (r) => {
        face = r.frame.bs !== null;
        if (r.at >= startedAt) recorder.push(r.at - startedAt, features(r.frame, r.view));
      });
      if (closed) return camera.close();
      startedAt = performance.now();
      elapsed = 0;
      phase = "running";
      clock = setInterval(() => {
        elapsed = performance.now() - startedAt;
        if (elapsed < total) return;
        stop();
        recording = recorder.done();
        phase = "done";
      }, 50);
    } catch (e) {
      stop();
      phase = recording ? "done" : "ready";
      problem = `No se pudo abrir la cámara (${e instanceof Error ? e.message : String(e)}).`;
    }
  }
  function stop() {
    clearInterval(clock);
    camera?.stop();
  }
  onDestroy(() => {
    closed = true;
    clearInterval(clock);
    camera?.close();
  });

  function save() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(recording)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `prueba-senas-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  async function open(e: Event & { currentTarget: HTMLInputElement }) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const rec = parseRecording(await file.text());
    input.value = "";
    problem = rec ? null : "Ese archivo no es de esta prueba.";
    if (!rec) return;
    recording = rec;
    phase = "done";
  }
</script>

<Sheet title="Probar la cámara de señas" icon="eye" wide {onClose}>
  <div class="space-y-4 text-sm">
    {#if problem}<p class="font-semibold" role="alert">{problem}</p>{/if}

    <div class="flex flex-col items-center gap-3 {phase === 'running' ? '' : 'hidden'}">
      <p class="min-h-7 text-center text-lg font-black" role="status">
        {#if cue.ask === "talk"}Hablá normal, sin hacer señas
        {:else if cue.ask !== "rest"}¡Ahora!
        {:else if shown === "talk"}Descansá. Ahora viene hablar
        {:else if shown}Cara quieta. Ahora viene:
        {:else}Listo{/if}
      </p>
      <div class="flex items-center gap-3">
        {#if shown && shown !== "talk" && shown !== "rest"}
          <img
            src={avatarSrc(profile.character, shown, SPOTS[shown][0])}
            style={behind(profile.character, avatarSrc(profile.character, shown, SPOTS[shown][0]))}
            alt=""
            class="size-32 rounded-2xl bg-slate-700 object-cover {cue.ask === 'rest'
              ? 'opacity-50'
              : 'ring-4 ring-amber-400'}"
          />
        {/if}
        <!-- Mirrored like a selfie; the frames never leave this tab. -->
        <video
          bind:this={video}
          class="h-32 w-40 -scale-x-100 rounded-2xl bg-slate-900 object-cover"
          playsinline
          muted
        ></video>
      </div>
      <p class="min-h-10 text-center">
        {#if !face}<b>No se ve tu cara</b>
        {:else if shown && shown !== "talk" && shown !== "rest"}
          <b>{SENA_NAMES[shown]}</b><br />{t(`sena.gesture.${SPOTS[shown][0]}` as MessageKey)}
        {:else if cue.ask === "talk"}Contá en voz alta o leé algo.{/if}
      </p>
      <progress class="w-full" max={total} value={elapsed} aria-label="Cuánto va"></progress>
    </div>

    {#if phase === "ready" || phase === "loading"}
      <p>
        Dura poco más de un minuto. Te pide cada seña tres veces y después que hables un rato, y te
        dice cuántas leyó bien.
      </p>
      <p>
        Mide tu cara con números, sin guardar fotos ni video. Los números se borran al cerrar esto,
        salvo que los guardes vos en un archivo.
      </p>
    {/if}

    {#if phase === "done" && results}
      {@const [now, before] = results}
      {#if seen < 0.8}
        <p class="font-semibold">
          Tu cara se vio solo el {Math.round(seen * 100)}% del tiempo: probá con más luz o más
          cerca.
        </p>
      {/if}
      <table class="w-full" data-testid="trial-totals">
        <thead>
          <tr class="text-left"><th></th><th>{now.name}</th><th>{before.name}</th></tr>
        </thead>
        <tbody>
          <tr class="border-t border-white/15">
            <th class="py-1 text-left font-semibold">Señas leídas bien</th>
            {#each results as r (r.name)}<td>{r.caught} de {r.asked}</td>{/each}
          </tr>
          <tr class="border-t border-white/15">
            <th class="py-1 text-left font-semibold">Señas de más al hablar</th>
            {#each results as r (r.name)}<td>{r.falseTalking}</td>{/each}
          </tr>
          <tr class="border-t border-white/15">
            <th class="py-1 text-left font-semibold">Señas de más en el resto</th>
            {#each results as r (r.name)}<td>{r.falseOther}</td>{/each}
          </tr>
        </tbody>
      </table>
      <table class="w-full" data-testid="trial-senas">
        <thead>
          <tr class="text-left"><th>Seña</th><th>{now.name}</th><th>{before.name}</th></tr>
        </thead>
        <tbody>
          {#each now.senas as s, i (s.sena)}
            <tr class="border-t border-white/15">
              <th class="py-1 text-left font-semibold"
                >{SENA_NAMES[s.sena]}
                {#if Object.keys(s.taken).length}
                  <span class="block text-xs font-normal"
                    >La confundió con {Object.keys(s.taken)
                      .map((k) => SENA_NAMES[k as keyof typeof SENA_NAMES])
                      .join(", ")}</span
                  >
                {/if}</th
              >
              <td class="whitespace-nowrap">{s.caught} de {s.asked}</td>
              <td class="whitespace-nowrap">{before.senas[i].caught} de {s.asked}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}

    {#if phase !== "running"}
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="btn btn-primary"
          disabled={phase === "loading"}
          onclick={() => void start()}
          >{phase === "loading"
            ? "Preparando la cámara…"
            : phase === "done"
              ? "Repetir"
              : "Empezar"}</button
        >
        {#if phase === "done"}
          <button type="button" class="btn" onclick={save}>Guardar los números</button>
        {/if}
        <label class="btn cursor-pointer"
          >Abrir un archivo<input
            type="file"
            accept="application/json,.json"
            class="sr-only"
            onchange={open}
          /></label
        >
      </div>
    {/if}
  </div>
</Sheet>
