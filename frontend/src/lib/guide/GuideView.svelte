<script lang="ts">
  import { marked } from "marked";
  import { i18n, t } from "$lib/i18n.svelte";
  import Examples from "./Examples.svelte";
  import KeyList from "./KeyList.svelte";
  import type { Guide, Text } from "./guide";

  /**
   * How to play a game, on one page: the controls at the top, the examples below and the whole
   * reglamento (`rules`, markdown in the reader's language) at the end, with a shortcut to it.
   * The text is ours, bundled at build time: safe to render as HTML.
   */
  let {
    guide,
    rules,
    prose = "prose-slate",
  }: {
    guide: Guide;
    rules: string;
    /** The reglamento's colours and size (typography classes): a dark panel's or a page's. */
    prose?: string;
  } = $props();

  let full = $state<HTMLElement>();
  const tr = (text: string | Text) => (typeof text === "string" ? text : text[i18n.locale]);
  const inline = (text: Text) => marked.parseInline(tr(text), { async: false });
  const html = $derived(marked.parse(rules, { async: false }));
  const keys = $derived((guide.keys ?? []).map((k) => ({ key: tr(k.key), does: tr(k.does) })));
  const heading = "text-lg font-black text-slate-900";
</script>

<div class="space-y-6">
  <section class="space-y-2" data-testid="guide-controls">
    <div class="flex flex-wrap items-center justify-between gap-x-4">
      <h2 class={heading}>{t("guide.controls")}</h2>
      <button
        type="button"
        class="min-h-10 text-sm font-semibold text-indigo-700 underline"
        onclick={() => full?.scrollIntoView({ block: "start" })}
      >
        {t("guide.toRules")}
      </button>
    </div>
    <ul class="list-disc space-y-1 pl-5 text-sm text-slate-700">
      {#each guide.controls as text, i (i)}<li>{@html inline(text)}</li>{/each}
    </ul>
    {#if keys.length}<KeyList {keys} testid="guide-keys" />{/if}
  </section>

  <section class="space-y-2">
    <h2 class={heading}>{t("guide.examples")}</h2>
    <Examples examples={guide.examples} />
  </section>

  <section class="space-y-2" bind:this={full}>
    <h2 class={heading}>{t("guide.rules")}</h2>
    <div class="prose {prose} max-w-none" data-testid="table-rules">
      {@html html}
    </div>
  </section>
</div>
