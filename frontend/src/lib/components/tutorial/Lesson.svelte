<script lang="ts">
  import "katex/dist/katex.min.css";
  import Avatar from "$lib/components/Avatar.svelte";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import { SENA_NAMES } from "$lib/avatar/avatar";
  import { ratedBot } from "$lib/bots/roster";
  import { cardName } from "$lib/cards";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import {
    expected,
    isQuestion,
    isRight,
    optionsFor,
    resultFor,
    type Option,
    type Result,
  } from "$lib/tutorial/lesson";
  import type { Level, Text, Who } from "$lib/tutorial/levels";
  import { lessonMarkdown } from "$lib/tutorial/markdown";
  import { startAssisted, startPractice } from "$lib/tutorial/practice";
  import { completeLevel, nextLevel, stars } from "$lib/tutorial/progress.svelte";
  import { card, cards } from "$lib/tutorial/truco";
  import Cheatsheet from "./Cheatsheet.svelte";
  import ResultMarker from "./ResultMarker.svelte";
  import TutorialStat from "./TutorialStat.svelte";

  /**
   * Plays one level: a step at a time, questions answered on the spot (a tap on an option, or a
   * number), with the explanation right after. At the end: the score, a practice game against
   * bots and the next level.
   */
  let { level }: { level: Level } = $props();

  let index = $state(0);
  // The option id or number given at each step, kept so going back shows the earlier answers.
  let answers = $state<(string | null)[]>([]);
  let typed = $state<number | string>("");
  let finished = $state(false);
  let starting = $state(false);
  let practiceError = $state<string | null>(null);
  // The cheatsheet opens in place of the step, so the lesson keeps its step and answers.
  let cheats = $state(false);

  const step = $derived(level.steps[index]);
  const answer = $derived(answers[index] ?? null);
  const correct = $derived(
    level.steps.filter((s, i) => answers[i] != null && isRight(s, answers[i]!)).length,
  );
  const options = $derived(optionsFor(step));
  const right = $derived(expected(step));
  const questions = $derived(level.steps.filter(isQuestion).length);
  const ok = $derived(answer !== null && isRight(step, answer));
  // The tree's suggestion once this level is done: the first unfinished level, in tree order.
  const next = $derived(finished ? nextLevel() : undefined);

  const tr = (text: Text) => text[i18n.locale];
  const md = (text: Text) => lessonMarkdown(tr(text));
  const WHO: Record<Who, MessageKey> = {
    you: "learn.you",
    partner: "learn.partner",
    rival: "learn.rival",
  };

  // The colour guide: you and your team blue, the rivals red, parda gray.
  const TEXT: Record<Result, string> = {
    win: "text-sky-300",
    lose: "text-red-300",
    draw: "text-neutral-300",
  };
  const showGuide = $derived(
    step.kind === "ronda" || step.kind === "mano" || (step.kind === "choice" && !!step.table),
  );

  function label(o: Option): string {
    if (o.kind === "card") return cardName(o.card.number, o.card.suit);
    if (o.kind === "text") return tr(o.text);
    return t(`learn.${o.key}` as MessageKey);
  }
  const rightLabel = $derived.by(() => {
    const o = options.find((x) => x.id === right);
    return o ? label(o) : (right ?? "");
  });

  function give(given: string | number) {
    const value = String(given ?? "").trim();
    if (answer !== null || !value) return;
    answers[index] = value;
  }

  function goTo(i: number) {
    index = i;
    typed = answers[i] ?? "";
  }

  function advance() {
    if (index + 1 < level.steps.length) {
      goTo(index + 1);
      return;
    }
    finished = true;
    completeLevel(level.id, correct, questions);
  }

  function restart() {
    answers = [];
    goTo(0);
    finished = false;
  }

  async function practice() {
    starting = true;
    const { format, mode, rival } = level.practice;
    practiceError = rival
      ? await startAssisted(rival, level.id)
      : await startPractice(format, mode, level.id);
    starting = false;
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== "Enter" || finished || cheats || e.target instanceof HTMLInputElement) return;
    if (step.kind === "info" || answer !== null) {
      e.preventDefault();
      advance();
    }
  }

  const rival = $derived(level.practice.rival ? ratedBot(level.practice.rival) : undefined);
  const tableName = $derived(
    level.practice.format === "pica_pica" ? t("learn.table.1v1") : t("learn.table.3v3"),
  );
</script>

<svelte:window {onkeydown} />

{#snippet hand(codes: string, small = false)}
  <div class="flex flex-wrap justify-center gap-2">
    {#each cards(codes) as c, i (i)}
      <PlayingCard
        number={c.number}
        suit={c.suit}
        class={small ? "w-14 sm:w-16" : "w-16 sm:w-20"}
      />
    {/each}
  </div>
{/snippet}

{#snippet guide()}
  <ul
    class="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-amber-100/80"
    aria-label={t("learn.guide")}
    data-testid="color-guide"
  >
    {#each [["win", "learn.guide.you"], ["lose", "learn.guide.rival"], ["draw", "learn.parda"]] as const as [result, key] (key)}
      <li class="flex items-center gap-1.5">
        <ResultMarker {result} label={t(key)} class="h-4 w-4" />
        <span class={TEXT[result]}>{t(key)}</span>
      </li>
    {/each}
  </ul>
{/snippet}

{#snippet plays(list: [Who, string][])}
  <div class="flex flex-wrap justify-center gap-3">
    {#each list as [who, code], i (i)}
      {@const c = card(code)}
      <figure class="flex flex-col items-center gap-1">
        <PlayingCard number={c.number} suit={c.suit} class="w-14 sm:w-20" />
        <figcaption
          class="rounded-full px-2 text-xs font-semibold {who === 'rival'
            ? 'bg-red-800/80 text-red-100'
            : 'bg-sky-700/70 text-sky-50'}"
        >
          {t(WHO[who])}
        </figcaption>
      </figure>
    {/each}
  </div>
{/snippet}

<section class="theme-table table-panel mx-auto max-w-3xl space-y-4 rounded-2xl p-4 sm:p-6">
  <header class="space-y-2">
    <div class="flex items-center justify-between gap-3 text-xs font-semibold text-amber-100/70">
      <a href="/truco/learn" class="rounded px-1 hover:text-amber-50">← {t("learn.backToPath")}</a>
      <span class="flex items-center gap-3">
        <button
          type="button"
          class="rounded px-1 underline hover:text-amber-50"
          aria-pressed={cheats}
          onclick={() => (cheats = !cheats)}
        >
          {t("learn.cheats.title")}
        </button>
        <span
          >{t(`learn.tier.${level.tier}` as MessageKey)} · {t(
            `learn.table.${level.table}` as MessageKey,
          )}</span
        >
      </span>
    </div>
    <h1 class="text-2xl font-black text-amber-200">{tr(level.title)}</h1>
    {#if !finished}
      <div
        class="h-1.5 overflow-hidden rounded-full bg-black/30"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={level.steps.length}
        aria-valuenow={index + 1}
        aria-label={t("learn.step", { n: index + 1, total: level.steps.length })}
      >
        <div
          class="h-full rounded-full bg-amber-400 transition-all"
          style="width: {((index + 1) / level.steps.length) * 100}%"
        ></div>
      </div>
    {/if}
  </header>

  {#if cheats}
    <Cheatsheet />
    <div class="flex justify-end pt-2">
      <button type="button" class="btn btn-primary min-h-11 px-6" onclick={() => (cheats = false)}>
        ← {t("learn.cheats.backToLesson")}
      </button>
    </div>
  {:else if finished}
    {@const result = { correct, total: questions }}
    <div class="space-y-4 py-4 text-center" data-testid="lesson-done">
      <p class="text-4xl text-amber-300" aria-hidden="true">
        {"★".repeat(stars(result))}{"☆".repeat(3 - stars(result))}
      </p>
      <h2 class="text-xl font-bold">{t("learn.finished")}</h2>
      <p class="text-amber-100/80">{t("learn.score", result)}</p>
      <div class="flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
        <button type="button" class="btn btn-primary" disabled={starting} onclick={practice}>
          {t("learn.practice")}
        </button>
        {#if next}
          <a class="btn" href="/truco/learn/{next.id}">{t("learn.nextLevel")}</a>
        {:else}
          <a class="btn" href="/truco/learn">{t("learn.backToPath")}</a>
        {/if}
        <button type="button" class="btn" onclick={restart}>{t("learn.replay")}</button>
      </div>
      <p class="text-xs text-amber-100/60">
        {#if rival}
          {t("learn.practiceRivalHint", { rival: rival.label[i18n.locale] })}
        {:else}
          {t("learn.practiceHint", {
            table: tableName,
            mode: t(`learn.mode.${level.practice.mode}` as MessageKey),
          })}
        {/if}
      </p>
      {#if practiceError}<p class="text-sm text-red-600">{practiceError}</p>{/if}
    </div>
  {:else}
    {#key index}
      <div class="space-y-4" data-testid="lesson-step" data-kind={step.kind}>
        {#if showGuide}{@render guide()}{/if}
        {#if step.kind === "info"}
          <h2 class="text-lg font-bold">{tr(step.title)}</h2>
          <p class="lesson-text leading-relaxed text-amber-50/90">{@html md(step.body)}</p>
          {#if step.cards}<div class="felt-inset rounded-xl p-3">
              {@render hand(step.cards, true)}
            </div>{/if}
        {:else if step.kind === "ronda"}
          <h2 class="text-lg font-bold">
            {#if step.prompt}{@html md(step.prompt)}{:else}{t("learn.whoWins")}{/if}
          </h2>
          <div class="felt-inset rounded-xl p-3">{@render plays(step.plays)}</div>
        {:else if step.kind === "mano"}
          <h2 class="text-lg font-bold">{t("learn.whoTakesMano")}</h2>
          <div class="felt-inset space-y-2 rounded-xl p-3">
            <ol class="grid grid-cols-3 gap-2 text-center">
              {#each step.rondas as r, i (i)}
                <li class="flex flex-col items-center gap-1 rounded-lg bg-black/30 p-2">
                  <span class="block text-xs text-amber-100/70"
                    >{t("learn.ronda", { n: i + 1 })}</span
                  >
                  <ResultMarker
                    result={resultFor(r)}
                    label={t(r === "parda" ? "learn.parda" : WHO[r])}
                  />
                </li>
              {/each}
            </ol>
            <p class="text-center text-sm text-amber-100/80">
              {t("learn.isMano", { who: "" })}<span
                class="font-semibold {TEXT[resultFor(step.mano)]}">{t(WHO[step.mano])}</span
              >
            </p>
          </div>
        {:else if step.kind === "tanto"}
          <h2 class="text-lg font-bold">{t("learn.tantoPrompt")}</h2>
          <div class="felt-inset rounded-xl p-3">{@render hand(step.hand)}</div>
        {:else if step.kind === "envido"}
          <h2 class="text-lg font-bold">{t("learn.envidoPrompt")}</h2>
          <div class="felt-inset rounded-xl p-4 text-center">
            <p class="text-xl font-black text-amber-200">
              {step.chain.map((c) => c.replace("_", " ")).join(" – ")}:
              {t(step.querido ? "learn.querido" : "learn.noQuerido")}
            </p>
            {#if step.scores}
              <p class="mt-1 text-sm text-amber-100/80">
                {t("learn.scores", { w: step.scores[0], l: step.scores[1] })}
              </p>
            {/if}
          </div>
        {:else if step.kind === "choice"}
          <h2 class="text-lg font-bold">{@html md(step.prompt)}</h2>
          {#if step.table || (step.hand && !step.cardOptions)}
            <div class="felt-inset space-y-3 rounded-xl p-3">
              {#if step.table}
                <p class="text-center text-xs font-semibold text-amber-100/70">
                  {t("learn.onTable")}
                </p>
                {@render plays(step.table)}
              {/if}
              {#if step.hand && !step.cardOptions}
                <p class="text-center text-xs font-semibold text-amber-100/70">
                  {t("learn.yourHand")}
                </p>
                {@render hand(step.hand, true)}
              {/if}
            </div>
          {/if}
        {/if}

        {#if step.kind !== "ronda" && "sena" in step && step.sena}
          <div class="flex justify-center">
            <Avatar
              character={0}
              sena={step.sena}
              label={step.kind === "info" ? SENA_NAMES[step.sena] : "?"}
              class="w-40"
            />
          </div>
        {/if}
        {#if step.kind === "info" && step.stat}<TutorialStat stat={step.stat} />{/if}

        {#if options.length}
          <div
            class="flex flex-wrap justify-center gap-2"
            role="group"
            aria-label={t("learn.check")}
          >
            {#each options as o (o.id)}
              {@const state =
                answer === null ? "" : o.id === right ? "right" : o.id === answer ? "wrong" : "dim"}
              <button
                type="button"
                class="rounded-xl border-2 transition focus-visible:outline-2 focus-visible:outline-amber-300 disabled:cursor-default
                  {o.kind === 'card' ? 'p-1' : 'min-h-11 px-4 py-2 font-semibold'}
                  {state === 'right'
                  ? 'border-emerald-400 bg-emerald-900/50'
                  : state === 'wrong'
                    ? 'border-red-400 bg-red-900/40'
                    : state === 'dim'
                      ? 'border-transparent opacity-50'
                      : 'border-amber-100/20 bg-black/25 hover:-translate-y-0.5 hover:border-amber-300'}"
                disabled={answer !== null}
                aria-label={label(o)}
                onclick={() => give(o.id)}
              >
                {#if o.kind === "card"}
                  <PlayingCard number={o.card.number} suit={o.card.suit} class="w-16 sm:w-20" />
                {:else if o.kind === "label"}
                  <span class="flex items-center gap-2 {TEXT[resultFor(o.key)]}">
                    <ResultMarker result={resultFor(o.key)} label={label(o)} class="h-6 w-6" />
                    {label(o)}
                  </span>
                {:else}
                  {label(o)}
                {/if}
              </button>
            {/each}
          </div>
        {:else if step.kind === "tanto" || step.kind === "envido"}
          <form
            class="flex justify-center gap-2"
            onsubmit={(e) => {
              e.preventDefault();
              if (answer === null) give(typed);
              else advance();
            }}
          >
            <input
              class="input w-24 text-center text-lg font-bold"
              type="number"
              inputmode="numeric"
              min="0"
              max="33"
              aria-label={step.kind === "tanto" ? t("learn.stat.tanto") : t("learn.points")}
              bind:value={typed}
              disabled={answer !== null}
            />
            {#if answer === null}
              <button
                type="submit"
                class="btn btn-primary"
                disabled={typed === "" || typed === null}>{t("learn.check")}</button
              >
            {/if}
          </form>
        {/if}

        {#if answer !== null}
          <div
            class="rounded-xl border p-3 text-sm {ok
              ? 'border-emerald-400/50 bg-emerald-900/30'
              : 'border-red-400/50 bg-red-900/30'}"
            role="status"
          >
            <p class="font-bold">
              {ok ? t("learn.correct") : t("learn.wrong")}
              {#if !ok}{t("learn.answerWas", { answer: rightLabel })}{/if}
            </p>
            {#if "explain" in step && step.explain}<p class="mt-1">{@html md(step.explain)}</p>{/if}
          </div>
        {/if}
      </div>
    {/key}

    <div class="flex items-center justify-between gap-3 pt-2">
      <span class="text-xs text-amber-100/60">
        {t("learn.step", { n: index + 1, total: level.steps.length })}
      </span>
      <div class="flex gap-2">
        {#if index > 0}
          <button type="button" class="btn min-h-11 px-4" onclick={() => goTo(index - 1)}>
            ← {t("learn.previous")}
          </button>
        {/if}
        {#if step.kind === "info" || answer !== null}
          <button type="button" class="btn btn-primary min-h-11 px-6" onclick={advance}>
            {t("learn.continue")} →
          </button>
        {/if}
      </div>
    </div>
  {/if}
</section>
