<script lang="ts">
  import "katex/dist/katex.min.css";
  import { goto } from "$app/navigation";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import type { Suit } from "$lib/cards";
  import { i18n, t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import { createTable } from "$lib/table/create";
  import { lessonMarkdown } from "$lib/tutorial/markdown";
  import {
    cardLabel,
    isQuestion,
    type Card,
    type CardRow,
    type Course,
    type Level,
    type Option,
    type Text,
  } from "./course";
  import { completeLevel, nextLevel, stars } from "./progress.svelte";

  /**
   * Plays one level of any game's course, the way truco's lessons look: a step at a time,
   * a question answered with a tap (or a number), the explanation right after; at the end
   * the score, a practice game against a bot and the next level.
   */
  let { course, level }: { course: Course; level: Level } = $props();

  let index = $state(0);
  // The answer given at each step (an option's index or the number typed), kept for going back.
  let answers = $state<(number | null)[]>([]);
  let typed = $state<number | string>("");
  let finished = $state(false);
  let starting = $state(false);
  let practiceError = $state<string | null>(null);

  const home = $derived(`${course.base}/learn`);
  const solo = $derived("href" in level.practice);
  const step = $derived(level.steps[index]);
  const answer = $derived(answers[index] ?? null);
  const rightOf = (i: number) => {
    const s = level.steps[i];
    return s.kind === "info" ? null : s.answer;
  };
  const correct = $derived(
    level.steps.filter((_, i) => answers[i] != null && answers[i] === rightOf(i)).length,
  );
  const questions = $derived(level.steps.filter(isQuestion).length);
  const ok = $derived(answer !== null && answer === rightOf(index));
  const next = $derived(finished ? nextLevel(course) : undefined);

  const tr = (text: Text) => text[i18n.locale];
  const md = (text: Text) => lessonMarkdown(tr(text));
  const label = (o: Option) =>
    [o.text ? tr(o.text) : "", (o.cards ?? []).map(cardLabel).join(", ")]
      .filter(Boolean)
      .join(": ");
  const rightLabel = $derived.by(() => {
    if (step.kind === "choice") return label(step.options[step.answer]);
    return step.kind === "number" ? String(step.answer) : "";
  });

  function give(value: number) {
    if (answer !== null || Number.isNaN(value)) return;
    answers[index] = value;
  }

  function goTo(i: number) {
    index = i;
    const s = level.steps[i];
    typed = s.kind === "number" ? (answers[i] ?? "") : "";
  }

  function advance() {
    if (index + 1 < level.steps.length) {
      goTo(index + 1);
      return;
    }
    finished = true;
    completeLevel(course.game, level.id, correct, questions);
  }

  function restart() {
    answers = [];
    goTo(0);
    finished = false;
  }

  async function practice() {
    const { practice } = level;
    if ("href" in practice) return goto(practice.href);
    starting = true;
    practiceError = null;
    const body = practice.body({ name: profile.name, character: profile.character });
    const made = await createTable({
      path: practice.path,
      body,
      people: body.seats.map((s) => (s.kind === "human" ? profile.name : null)),
    });
    if ("error" in made) {
      practiceError = made.error;
      starting = false;
      return;
    }
    await goto(`/play/${made.id}`);
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== "Enter" || finished || e.target instanceof HTMLInputElement) return;
    if (step.kind === "info" || answer !== null) {
      e.preventDefault();
      advance();
    }
  }
</script>

<svelte:window {onkeydown} />

{#snippet face(c: Card, cls: string)}
  {#if c.suit === "comodin"}
    <PlayingCard comodin={c.number === 2 ? 2 : 1} class={cls} />
  {:else}
    <PlayingCard number={c.number} suit={c.suit as Suit} class={cls} />
  {/if}
{/snippet}

{#snippet rows(list: CardRow[])}
  <div class="felt-inset space-y-3 rounded-xl p-3">
    {#each list as row, r (r)}
      <div class="space-y-1">
        {#if row.caption}
          <p class="text-center text-xs font-semibold text-amber-100/70">{tr(row.caption)}</p>
        {/if}
        <div class="flex flex-wrap justify-center gap-1.5 sm:gap-2" data-testid="lesson-cards">
          {#each row.cards as c, i (i)}{@render face(c, "w-12 sm:w-16")}{/each}
        </div>
      </div>
    {/each}
  </div>
{/snippet}

<section
  class="theme-table table-panel mx-auto max-w-3xl space-y-4 rounded-2xl p-4 sm:p-6"
  data-testid="lesson"
>
  <header class="space-y-2">
    <div class="flex items-center justify-between gap-3 text-xs font-semibold text-amber-100/70">
      <a href={home} class="rounded px-1 hover:text-amber-50">← {t("learn.backToPath")}</a>
      <span>{course.name}</span>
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

  {#if finished}
    {@const result = { correct, total: questions }}
    <div class="space-y-4 py-4 text-center" data-testid="lesson-done">
      <p class="text-4xl text-amber-300" aria-hidden="true">
        {"★".repeat(stars(result))}{"☆".repeat(3 - stars(result))}
      </p>
      <h2 class="text-xl font-bold">{t("learn.finished")}</h2>
      <p class="text-amber-100/80">{t("learn.score", result)}</p>
      <div class="flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
        <button type="button" class="btn btn-primary" disabled={starting} onclick={practice}>
          {t(solo ? "learn.practiceSolo" : "learn.practiceBot")}
        </button>
        {#if next}
          <a class="btn" href="{home}/{next.id}">{t("learn.nextLevel")}</a>
        {:else}
          <a class="btn" href={home}>{t("learn.backToPath")}</a>
        {/if}
        <button type="button" class="btn" onclick={restart}>{t("learn.replay")}</button>
      </div>
      {#if !solo}<p class="text-xs text-amber-100/60">{t("learn.practiceBotHint")}</p>{/if}
      {#if practiceError}<p class="text-sm text-red-300">{practiceError}</p>{/if}
    </div>
  {:else}
    {#key index}
      <div class="space-y-4" data-testid="lesson-step" data-kind={step.kind}>
        {#if step.kind === "info"}
          <h2 class="text-lg font-bold">{tr(step.title)}</h2>
          <p class="lesson-text leading-relaxed text-amber-50/90">{@html md(step.body)}</p>
        {:else}
          <h2 class="text-lg font-bold">{@html md(step.prompt)}</h2>
        {/if}
        {#if step.rows?.length}{@render rows(step.rows)}{/if}
        {#if step.figure}
          <div class="felt-inset flex justify-center rounded-xl p-3">
            <step.figure.component {...step.figure.props} />
          </div>
        {/if}

        {#if step.kind === "choice"}
          <div
            class="flex flex-wrap justify-center gap-2"
            role="group"
            aria-label={t("learn.check")}
          >
            {#each step.options as o, i (i)}
              {@const state =
                answer === null ? "" : i === step.answer ? "right" : i === answer ? "wrong" : "dim"}
              <button
                type="button"
                class="flex flex-col items-center gap-1 rounded-xl border-2 transition focus-visible:outline-2 focus-visible:outline-amber-300 disabled:cursor-default
                  {o.cards?.length || o.figure ? 'p-1.5' : 'min-h-11 px-4 py-2'} font-semibold
                  {state === 'right'
                  ? 'border-emerald-400 bg-emerald-900/50'
                  : state === 'wrong'
                    ? 'border-red-400 bg-red-900/40'
                    : state === 'dim'
                      ? 'border-transparent opacity-50'
                      : 'border-amber-100/20 bg-black/25 hover:-translate-y-0.5 hover:border-amber-300'}"
                disabled={answer !== null}
                aria-label={label(o)}
                data-state={state}
                onclick={() => give(i)}
              >
                {#if o.cards?.length}
                  <span class="flex gap-1">
                    {#each o.cards as c, j (j)}{@render face(c, "w-11 sm:w-14")}{/each}
                  </span>
                {/if}
                {#if o.figure}<o.figure.component {...o.figure.props} />{/if}
                {#if o.text}<span>{tr(o.text)}</span>{/if}
              </button>
            {/each}
          </div>
        {:else if step.kind === "number"}
          <form
            class="flex justify-center gap-2"
            onsubmit={(e) => {
              e.preventDefault();
              if (answer === null) give(Number(typed));
              else advance();
            }}
          >
            <input
              class="input w-24 text-center text-lg font-bold"
              type="number"
              inputmode="numeric"
              aria-label={t("learn.points")}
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

        {#if answer !== null && step.kind !== "info"}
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
            <p class="mt-1">{@html md(step.explain)}</p>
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
