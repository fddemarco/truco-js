<script lang="ts">
  import { onDestroy } from "svelte";
  import { avatarSrc, SPOTS } from "$lib/avatar/avatar";
  import { behind } from "$lib/avatar/face";
  import { SIGNAL_NAMES } from "$lib/avatar/names";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import type { DetectorKind } from "$lib/signals/detectors";
  import { features } from "$lib/signals/features";
  import type { FaceCamera } from "$lib/signals/landmarker";
  import {
    cues,
    faceShare,
    parseRecording,
    Recorder,
    replay,
    score,
    type Recording,
  } from "$lib/signals/trial";
  import Sheet from "$lib/setup/Sheet.svelte";

  // The guided test of the camera signals, over /dev: a minute of doing what it asks, then how many
  // signals it read, now and as the camera was before. Its words are in Spanish only, like /dev's.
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
  /** The signal to make, or while resting the one that comes next. */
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
      const { FaceCamera } = await import("$lib/signals/landmarker");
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
      problem = `Could not open the camera (${e instanceof Error ? e.message : String(e)}).`;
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
    a.download = `test-signals-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  async function open(e: Event & { currentTarget: HTMLInputElement }) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const rec = parseRecording(await file.text());
    input.value = "";
    problem = rec ? null : "That file isn't from this test.";
    if (!rec) return;
    recording = rec;
    phase = "done";
  }
</script>

<Sheet title="Try the signals' camera" icon="eye" wide {onClose}>
  <div class="space-y-4 text-sm">
    {#if problem}<p class="font-semibold" role="alert">{problem}</p>{/if}

    <div class="flex flex-col items-center gap-3 {phase === 'running' ? '' : 'hidden'}">
      <p class="min-h-7 text-center text-lg font-black" role="status">
        {#if cue.ask === "talk"}Talk as usual, without making signals
        {:else if cue.ask !== "rest"}Now!
        {:else if shown === "talk"}Rest. Talking comes next
        {:else if shown}Keep your face still. Next:
        {:else}Done{/if}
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
        {#if !face}<b>Your face isn't in sight</b>
        {:else if shown && shown !== "talk" && shown !== "rest"}
          <b>{SIGNAL_NAMES[shown]}</b><br />{t(`signal.gesture.${SPOTS[shown][0]}` as MessageKey)}
        {:else if cue.ask === "talk"}Count aloud or read something.{/if}
      </p>
      <progress class="w-full" max={total} value={elapsed} aria-label="How far it is"></progress>
    </div>

    {#if phase === "ready" || phase === "loading"}
      <p>
        It takes little more than a minute. It asks for each signal three times and then for some
        talking, and says how many it read right.
      </p>
      <p>
        It measures your face with numbers, and keeps no photos or video. The numbers are deleted
        when this closes, unless you save them to a file.
      </p>
    {/if}

    {#if phase === "done" && results}
      {@const [now, before] = results}
      {#if seen < 0.8}
        <p class="font-semibold">
          Your face was in sight only {Math.round(seen * 100)}% of the time: try with more light, or
          closer.
        </p>
      {/if}
      <table class="w-full" data-testid="trial-totals">
        <thead>
          <tr class="text-left"><th></th><th>{now.name}</th><th>{before.name}</th></tr>
        </thead>
        <tbody>
          <tr class="border-t border-white/15">
            <th class="py-1 text-left font-semibold">Signals read right</th>
            {#each results as r (r.name)}<td>{r.caught} of {r.asked}</td>{/each}
          </tr>
          <tr class="border-t border-white/15">
            <th class="py-1 text-left font-semibold">Extra signals while talking</th>
            {#each results as r (r.name)}<td>{r.falseTalking}</td>{/each}
          </tr>
          <tr class="border-t border-white/15">
            <th class="py-1 text-left font-semibold">Extra signals the rest of the time</th>
            {#each results as r (r.name)}<td>{r.falseOther}</td>{/each}
          </tr>
        </tbody>
      </table>
      <table class="w-full" data-testid="trial-signals">
        <thead>
          <tr class="text-left"><th>Signal</th><th>{now.name}</th><th>{before.name}</th></tr>
        </thead>
        <tbody>
          {#each now.signals as s, i (s.signal)}
            <tr class="border-t border-white/15">
              <th class="py-1 text-left font-semibold"
                >{SIGNAL_NAMES[s.signal]}
                {#if Object.keys(s.taken).length}
                  <span class="block text-xs font-normal"
                    >Taken for {Object.keys(s.taken)
                      .map((k) => SIGNAL_NAMES[k as keyof typeof SIGNAL_NAMES])
                      .join(", ")}</span
                  >
                {/if}</th
              >
              <td class="whitespace-nowrap">{s.caught} of {s.asked}</td>
              <td class="whitespace-nowrap">{before.signals[i].caught} of {s.asked}</td>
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
            ? "Getting the camera ready…"
            : phase === "done"
              ? "Again"
              : "Start"}</button
        >
        {#if phase === "done"}
          <button type="button" class="btn" onclick={save}>Save the numbers</button>
        {/if}
        <label class="btn cursor-pointer"
          >Open a file<input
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
