<script lang="ts">
  import { onDestroy } from "svelte";
  import type { GameAction, GameView } from "$lib/api/client";
  import { SPOTS, type BodySpot, type Signal } from "$lib/avatar/avatar";
  import { SIGNAL_NAMES } from "$lib/avatar/names";
  import { ACTION_LABELS } from "$lib/game";
  import { t } from "$lib/i18n.svelte";
  import { actionForHeard, cameraWanted, signalMove, signalsInGame, voiceLegal } from "$lib/inputs";
  import { log } from "$lib/log";
  import { profile } from "$lib/profile.svelte";
  import type { Pipeline } from "$lib/signals/detectors";
  import type { FaceCamera } from "$lib/signals/landmarker";
  import { OFFICIAL } from "$lib/signals/gestures";
  import { CONFIRM_KINDS, grammarFor, matchCall } from "$lib/voice/calls";
  import type { PushToTalk } from "$lib/voice/vosk";

  /**
   * The opt-in inputs at the table (Settings > Controles): a hold-to-talk button for calls
   * and a camera button for signals. Both run in this browser only: the microphone and the
   * camera are read here, and only the recognised move is sent, like a tap. The camera starts
   * off in every game; once switched on it reads whenever a signal can be made (`cameraWanted`)
   * and is switched off otherwise. It reads nothing while the player talks to the microphone.
   */
  interface Props {
    view: GameView;
    busy: boolean;
    /** Interactive signals with partners: made any time, with a duration. */
    timed: boolean;
    onAct: (action: GameAction) => void;
    onSignal?: (signal: Signal, spot: BodySpot, durationMs: number) => void;
    /** The signal the camera sees held now, for the viewer's own face. */
    onMaking: (s: { signal: Signal; spot: BodySpot } | null) => void;
    /** Icons only, stacked (the phone's middle right); what was heard shows to the left. */
    compact?: boolean;
  }
  let { view, busy, timed, onAct, onSignal, onMaking, compact = false }: Props = $props();
  const bubble = $derived(
    compact ? "right-full top-1/2 mr-2 -translate-y-1/2" : "bottom-full left-0 mb-2",
  );

  const showVoice = $derived(profile.voice && view.me !== null);
  const showCamera = $derived(profile.camera && signalsInGame(view));

  // --- voice ---------------------------------------------------------------------------------
  let ptt: PushToTalk | null = null;
  let voiceStatus = $state<"idle" | "loading" | "ready" | "error">("idle");
  let talking = $state(false);
  let partial = $state("");
  let said = $state<string | null>(null);
  let confirm = $state<GameAction | null>(null);
  let saidTimer: ReturnType<typeof setTimeout> | undefined;
  const legal = $derived(busy ? null : voiceLegal(view.actions));

  function flash(text: string) {
    said = text;
    clearTimeout(saidTimer);
    saidTimer = setTimeout(() => (said = null), 2500);
  }

  async function loadVoice() {
    // Once: a missing model stays an error until the table is opened again.
    if (voiceStatus !== "idle") return;
    voiceStatus = "loading";
    try {
      const { PushToTalk } = await import("$lib/voice/vosk");
      const p = new PushToTalk();
      p.onPartial = (text) => (partial = text);
      await p.load();
      ptt = p;
      voiceStatus = "ready";
    } catch (e) {
      voiceStatus = "error";
      log.warn("voice.load_failed", { error: e instanceof Error ? e.message : String(e) });
    }
  }
  // The model (not the microphone) is fetched as soon as voice is on, so the first press works.
  $effect(() => {
    if (showVoice) void loadVoice();
  });

  function label(a: GameAction) {
    return a.kind === "declare" ? String(a.number) : (ACTION_LABELS[a.kind] ?? a.kind);
  }

  async function press(e: PointerEvent) {
    if (e.button > 0 || !ptt || !legal || talking) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    talking = true;
    partial = "";
    confirm = null;
    try {
      await ptt.press(grammarFor(legal));
    } catch (err) {
      talking = false;
      flash(t("inputs.micError"));
      log.warn("voice.mic_failed", { error: err instanceof Error ? err.message : String(err) });
    }
  }

  async function release() {
    if (!talking || !ptt) return;
    talking = false;
    const words = await ptt.release();
    partial = "";
    const now = busy ? null : voiceLegal(view.actions);
    const heard = now ? matchCall(words.text, now) : null;
    const action = heard ? actionForHeard(heard, view.actions) : null;
    // Only what was matched is logged: never what was said.
    log.info("voice.heard", {
      kind: action?.kind ?? null,
      score: heard?.score ?? null,
      latency_ms: words.latencyMs,
    });
    if (!action) {
      flash(t("inputs.notUnderstood"));
      return;
    }
    if (heard && CONFIRM_KINDS.has(heard.kind)) {
      confirm = action;
      return;
    }
    flash(label(action));
    onAct(action);
  }

  // A confirmation is dropped once the move is no longer legal.
  $effect(() => {
    const c = confirm;
    if (c && (busy || !view.actions.some((a) => a.kind === c.kind && a.number === c.number)))
      confirm = null;
  });

  // --- camera --------------------------------------------------------------------------------
  /** Switched on at this table: starts off in every game, whatever the profile says. */
  let cameraOn = $state(false);
  let video = $state<HTMLVideoElement>();
  let camera: FaceCamera | null = null;
  let pipeline: Pipeline | null = null;
  let running = $state(false);
  let starting = false;
  let cameraError = $state(false);
  let face = $state(true);
  let holding = $state<Signal | null>(null);
  const wanted = $derived(showCamera && cameraWanted(view, cameraOn));

  async function startCamera() {
    if (running || starting || !video) return;
    starting = true;
    cameraError = false;
    try {
      const [{ FaceCamera }, { Pipeline }] = await Promise.all([
        import("$lib/signals/landmarker"),
        import("$lib/signals/detectors"),
      ]);
      camera ??= new FaceCamera();
      await camera.load();
      // Kept from turn to turn, with the resting face it has learnt.
      pipeline ??= new Pipeline("resting", { binding: {}, view: { w: 640, h: 480 }, smooth: 0.5 });
      pipeline.opts.binding = { ...OFFICIAL, ...$state.snapshot(profile.cameraGestures) };
      // Switched off or no longer wanted while loading.
      if (!wanted) return;
      await camera.start(video, (r) => {
        if (!pipeline) return;
        face = r.frame.bs !== null;
        // Talking moves the mouth, and an open mouth is a signal.
        if (talking) {
          pipeline.reset();
          if (holding) onMaking(null);
          holding = null;
          return;
        }
        pipeline.opts.view = r.view;
        const step = pipeline.push(r.frame);
        if (step.holding !== holding) {
          holding = step.holding;
          onMaking(holding ? { signal: holding, spot: SPOTS[holding][0] } : null);
        }
        if (step.made) made(step.made.signal, step.made.durationMs);
      });
      running = true;
      log.info("camera.on", { delegate: camera.delegate });
      if (!wanted || !cameraOn) stopCamera();
    } catch (e) {
      cameraError = true;
      cameraOn = false;
      log.warn("camera.failed", { error: e instanceof Error ? e.message : String(e) });
    } finally {
      starting = false;
    }
  }
  function stopCamera() {
    if (!running) return;
    camera?.stop();
    pipeline?.reset();
    running = false;
    if (holding) onMaking(null);
    holding = null;
    log.info("camera.off", {});
  }

  function made(signal: Signal, durationMs: number) {
    const move = signalMove(signal, durationMs, busy ? [] : view.actions, timed && !!onSignal);
    log.info("camera.signal", { signal, sent: move?.kind ?? null });
    if (!move) return;
    if (move.kind === "act") onAct(move.action);
    else onSignal?.(move.signal, move.spot, move.durationMs);
  }

  // On as soon as it is wanted; off a moment after, so back-to-back turns don't flicker it.
  let offTimer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    if (wanted) {
      clearTimeout(offTimer);
      offTimer = undefined;
      void startCamera();
    } else if (running && !offTimer) {
      offTimer = setTimeout(() => {
        offTimer = undefined;
        stopCamera();
      }, 2000);
    }
  });
  // Switching it off at the table stops it at once.
  $effect(() => {
    if (!cameraOn || !showCamera) {
      clearTimeout(offTimer);
      offTimer = undefined;
      stopCamera();
    }
  });

  onDestroy(() => {
    clearTimeout(offTimer);
    clearTimeout(saidTimer);
    camera?.close();
    ptt?.close();
  });
</script>

{#if showVoice || showCamera}
  <div
    class="relative flex gap-2 {compact ? 'flex-col items-end' : 'items-end'}"
    data-testid="table-inputs"
  >
    {#if confirm}
      <div
        class="absolute {bubble} z-10 flex items-center gap-2 rounded-xl bg-white/95 px-3 py-2 text-sm font-semibold whitespace-nowrap text-slate-800 shadow"
        role="alertdialog"
        aria-label={t("inputs.confirm", { move: label(confirm) })}
      >
        {t("inputs.confirm", { move: label(confirm) })}
        <button
          class="rounded-full bg-emerald-600 px-3 py-1 text-white"
          onclick={() => {
            const a = confirm;
            confirm = null;
            if (a) onAct(a);
          }}>{t("inputs.yes")}</button
        >
        <button class="rounded-full bg-slate-200 px-3 py-1" onclick={() => (confirm = null)}
          >{t("inputs.no")}</button
        >
      </div>
    {:else if talking || said}
      <div
        class="absolute {bubble} z-10 rounded-xl bg-slate-950/80 px-3 py-1 text-sm font-semibold whitespace-nowrap text-white"
        role="status"
      >
        {talking ? partial || t("inputs.listening") : said}
      </div>
    {/if}

    {#if showCamera}
      <div class="flex flex-col gap-1 {compact ? 'items-end' : 'items-center'}">
        {#if cameraOn}
          <!-- Mirrored like a selfie; the frames never leave this tab. -->
          <div
            class="relative h-14 w-[4.5rem] overflow-hidden rounded-lg bg-slate-900 shadow ring-2 {running
              ? 'ring-red-500'
              : 'ring-white/40'}"
          >
            <video
              bind:this={video}
              class="h-full w-full -scale-x-100 object-cover {running ? '' : 'opacity-0'}"
              playsinline
              muted
            ></video>
            <span
              class="absolute inset-0 flex items-center justify-center px-1 text-center text-[0.6rem] leading-tight font-semibold text-white"
            >
              {#if !running}{t("inputs.cameraWaiting")}
              {:else if holding}<span class="rounded bg-black/60 px-1">{SIGNAL_NAMES[holding]}</span
                >
              {:else if !face}<span class="rounded bg-black/60 px-1">{t("inputs.noFace")}</span
                >{/if}
            </span>
          </div>
        {/if}
        <button
          class="inline-flex items-center gap-1.5 rounded-full text-sm font-bold shadow {compact
            ? 'p-3'
            : 'px-3 py-2'} {cameraOn
            ? 'bg-red-600 text-white'
            : 'bg-white/85 text-slate-800 hover:bg-white'}"
          aria-pressed={cameraOn}
          aria-label={t("inputs.camera")}
          title={t("inputs.localOnly")}
          data-testid="camera-toggle"
          onclick={() => (cameraOn = !cameraOn)}
        >
          <svg
            viewBox="0 0 24 24"
            class="h-5 w-5"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            ><path d="M23 7l-7 5 7 5V7z" /><rect
              x="1"
              y="5"
              width="15"
              height="14"
              rx="2"
            />{#if !cameraOn}<path d="M2 2l20 20" />{/if}</svg
          >
          {#if !compact}{t(cameraOn ? "inputs.cameraOn" : "inputs.cameraOff")}{/if}
        </button>
        {#if cameraError}<span class="text-xs font-semibold text-rose-200"
            >{t("inputs.cameraError")}</span
          >{/if}
      </div>
    {/if}

    {#if showVoice}
      <button
        class="inline-flex touch-none items-center gap-1.5 rounded-full text-sm font-bold shadow select-none {compact
          ? 'p-3'
          : 'px-3 py-2'} {talking
          ? 'scale-95 bg-red-600 text-white'
          : 'bg-white/85 text-slate-800 hover:bg-white'} disabled:opacity-50"
        disabled={voiceStatus !== "ready" || (!legal && !talking)}
        title={voiceStatus === "error"
          ? t("inputs.voiceError")
          : voiceStatus === "loading"
            ? t("inputs.voiceLoading")
            : t("inputs.localOnly")}
        aria-label={t("inputs.voice")}
        data-testid="voice-button"
        onpointerdown={press}
        onpointerup={() => void release()}
        onpointercancel={() => void release()}
        oncontextmenu={(e) => e.preventDefault()}
      >
        <svg
          viewBox="0 0 24 24"
          class="h-5 w-5"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          ><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><path
            d="M12 17v4"
          /><path d="M8 21h8" /></svg
        >
        {#if !compact}
          {voiceStatus === "loading"
            ? t("inputs.voiceLoading")
            : voiceStatus === "error"
              ? t("inputs.voiceError")
              : t("inputs.hold")}
        {/if}
      </button>
    {/if}
  </div>
{/if}
