<script lang="ts">
  import { onDestroy } from "svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { ACTION_LABELS } from "$lib/game";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { log } from "$lib/log";
  import {
    CONFIRM_KINDS,
    grammarFor,
    matchCanto,
    type Heard,
    type Legal,
    type VoiceKind,
  } from "$lib/voice/cantos";
  import { DEFAULT_MODEL_URL, PushToTalk, type Utterance } from "$lib/voice/vosk";

  // Situations at the table, each with the moves that would be legal in it.
  const ALL_NUMBERS = Array.from({ length: 34 }, (_, n) => n);
  const SCENARIOS: { key: MessageKey; legal: Legal | null }[] = [
    {
      key: "lab.voz.scenario.opening",
      legal: { kinds: ["truco", "envido", "real_envido", "falta_envido", "me_voy_al_mazo"] },
    },
    {
      key: "lab.voz.scenario.truco",
      legal: { kinds: ["quiero", "no_quiero", "retruco", "envido", "me_voy_al_mazo"] },
    },
    {
      key: "lab.voz.scenario.envido",
      legal: { kinds: ["quiero", "no_quiero", "envido", "real_envido", "falta_envido"] },
    },
    {
      key: "lab.voz.scenario.declare",
      legal: { kinds: ["declarar", "son_buenas"], numbers: ALL_NUMBERS },
    },
    {
      key: "lab.voz.scenario.all",
      legal: {
        kinds: [
          "truco",
          "retruco",
          "vale_cuatro",
          "envido",
          "real_envido",
          "falta_envido",
          "quiero",
          "no_quiero",
          "son_buenas",
          "me_voy_al_mazo",
          "declarar",
        ],
        numbers: ALL_NUMBERS,
      },
    },
    { key: "lab.voz.scenario.free", legal: null },
  ];

  let scenario = $state(0);
  const legal = $derived(SCENARIOS[scenario].legal);

  let modelUrl = $state(DEFAULT_MODEL_URL);
  let status = $state<"idle" | "loading" | "ready" | "error">("idle");
  let error = $state<string | null>(null);
  let loadMs = $state(0);
  let talking = $state(false);
  let partial = $state("");

  interface Attempt {
    utterance: Utterance;
    heard: Heard | null;
    scenario: MessageKey;
  }
  let attempts = $state<Attempt[]>([]);

  const ptt = new PushToTalk();
  ptt.onPartial = (text) => (partial = text);
  onDestroy(() => ptt.close());

  async function load() {
    status = "loading";
    error = null;
    const t0 = performance.now();
    try {
      await ptt.load(modelUrl);
      loadMs = Math.round(performance.now() - t0);
      status = "ready";
      log.info("lab.voz.loaded", { ms: loadMs });
    } catch (e) {
      status = "error";
      error = e instanceof Error ? e.message : String(e);
    }
  }

  async function press() {
    if (status !== "ready" || talking) return;
    talking = true;
    partial = "";
    try {
      await ptt.press(legal ? grammarFor(legal) : null);
    } catch (e) {
      talking = false;
      error = e instanceof Error ? e.message : String(e);
    }
  }

  async function release() {
    if (!talking) return;
    talking = false;
    const utterance = await ptt.release();
    const heard = legal ? matchCanto(utterance.text, legal) : null;
    attempts = [{ utterance, heard, scenario: SCENARIOS[scenario].key }, ...attempts].slice(0, 20);
    partial = "";
    log.info("lab.voz.heard", {
      text: utterance.text,
      kind: heard?.kind ?? null,
      score: heard?.score ?? null,
      latency_ms: utterance.latencyMs,
    });
  }

  // Space held is the desktop's push-to-talk.
  function onKey(e: KeyboardEvent, down: boolean) {
    if (e.code !== "Space" || e.repeat || (e.target as HTMLElement)?.tagName === "INPUT") return;
    e.preventDefault();
    if (down) void press();
    else void release();
  }

  function label(kind: VoiceKind, n?: number) {
    return kind === "declarar" ? `${ACTION_LABELS.declarar} ${n}` : ACTION_LABELS[kind];
  }
</script>

<svelte:window onkeydown={(e) => onKey(e, true)} onkeyup={(e) => onKey(e, false)} />

<div class="mx-auto max-w-2xl space-y-6">
  <PageHeader title={t("lab.voz.title")} intro={t("lab.voz.intro")} back="/lab" />

  <section class="card space-y-3">
    <h2 class="font-semibold">{t("lab.model")}</h2>
    {#if status === "ready"}
      <p class="text-sm text-emerald-700">{t("lab.voz.ready", { ms: loadMs })}</p>
    {:else}
      <label class="block text-sm">
        <span class="text-slate-500">{t("lab.voz.modelUrl")}</span>
        <input class="input mt-1 w-full font-mono text-xs" bind:value={modelUrl} />
      </label>
      <button class="btn btn-primary" disabled={status === "loading"} onclick={load}>
        {status === "loading" ? t("lab.loading") : t("lab.voz.load")}
      </button>
    {/if}
    {#if error}<p class="text-sm text-red-600">{error}</p>{/if}
  </section>

  <section class="card space-y-4">
    <h2 class="font-semibold">{t("lab.voz.situation")}</h2>
    <div class="flex flex-wrap gap-2">
      {#each SCENARIOS as s, i (s.key)}
        <button
          class="rounded-full border px-3 py-1 text-sm {i === scenario
            ? 'border-indigo-600 bg-indigo-600 text-white'
            : 'border-slate-300 bg-white'}"
          onclick={() => (scenario = i)}>{t(s.key)}</button
        >
      {/each}
    </div>
    <p class="text-xs text-slate-500">
      {#if legal}
        {t("lab.voz.listensFor")}
        {legal.kinds.map((k) => (k === "declarar" ? "0–33" : ACTION_LABELS[k])).join(" · ")}
      {:else}
        {t("lab.voz.freeHint")}
      {/if}
    </p>

    <button
      class="flex h-36 w-full touch-none flex-col items-center justify-center gap-1 rounded-2xl text-lg font-bold shadow-md transition select-none {talking
        ? 'scale-[0.98] bg-red-600 text-white'
        : 'bg-slate-800 text-white'} disabled:opacity-40"
      disabled={status !== "ready"}
      onpointerdown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        void press();
      }}
      onpointerup={() => void release()}
      onpointercancel={() => void release()}
      oncontextmenu={(e) => e.preventDefault()}
    >
      <span>{talking ? t("lab.voz.listening") : t("lab.voz.hold")}</span>
      <span class="min-h-6 text-sm font-normal opacity-80">{partial}</span>
    </button>
  </section>

  {#if attempts.length}
    <section class="card space-y-2">
      <h2 class="font-semibold">{t("lab.voz.results")}</h2>
      <ul class="divide-y divide-slate-100">
        {#each attempts as a, i (i)}
          <li class="flex items-start justify-between gap-3 py-2 text-sm">
            <div>
              {#if a.heard}
                <span class="font-bold">{label(a.heard.kind, a.heard.number)}</span>
                {#if CONFIRM_KINDS.has(a.heard.kind)}
                  <span class="ml-1 text-xs text-amber-700">{t("lab.voz.wouldConfirm")}</span>
                {/if}
              {:else}
                <span class="text-slate-400">{t("lab.voz.nothing")}</span>
              {/if}
              <div class="font-mono text-xs text-slate-500">
                «{a.utterance.text || "—"}»
                {#each a.utterance.words as w (w)}
                  <span class="ml-1">{w.word}:{w.conf.toFixed(2)}</span>
                {/each}
              </div>
              <div class="text-xs text-slate-400">{t(a.scenario)}</div>
            </div>
            <div class="shrink-0 text-right text-xs text-slate-500">
              {#if a.heard}<div>{Math.round(a.heard.score * 100)}%</div>{/if}
              <div>{a.utterance.latencyMs} ms</div>
            </div>
          </li>
        {/each}
      </ul>
    </section>
  {/if}
</div>
