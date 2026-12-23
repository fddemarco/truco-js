<script lang="ts">
  import { marked } from "marked";
  import { i18n, t } from "$lib/i18n.svelte";
  import CardRow from "./CardRow.svelte";
  import type { Example, Text } from "./guide";

  // A guide's examples, numbered in reading order: what it is about, the picture and what it
  // comes to. The text is ours, bundled at build time: safe to render as HTML.
  let { examples }: { examples: Example[] } = $props();

  const tr = (text: Text) => text[i18n.locale];
  const md = (text: Text) => marked.parseInline(tr(text), { async: false });
</script>

<ol class="grid gap-3 md:grid-cols-2" aria-label={t("guide.examples")} data-testid="examples">
  {#each examples as x, i (i)}
    <li class="flex min-w-0 flex-col gap-2 rounded-xl bg-slate-50 p-3">
      <h3 class="flex items-baseline gap-2 font-bold text-slate-900">
        <span class="text-amber-700" aria-hidden="true">{i + 1}.</span>
        {tr(x.title)}
      </h3>
      <p class="text-sm leading-relaxed text-slate-700">{@html md(x.body)}</p>
      <div class="felt-inset flex grow flex-col justify-center gap-3 rounded-xl p-3 text-amber-50">
        {#each x.rows ?? [] as row, r (r)}<CardRow {row} />{/each}
        {#if x.figure}
          <div class="flex min-w-0 justify-center">
            <x.figure.component {...x.figure.props} />
          </div>
        {/if}
        {#if x.lines}
          <dl class="mx-auto w-full max-w-72 divide-y divide-white/15 text-sm">
            {#each x.lines as line, n (n)}
              <div class="flex items-baseline justify-between gap-3 py-1">
                <dt class="font-semibold whitespace-nowrap">{tr(line.label)}</dt>
                <dd class="text-right font-black text-amber-200 tabular-nums">
                  {typeof line.value === "object" ? tr(line.value) : line.value}
                </dd>
              </div>
            {/each}
          </dl>
        {/if}
        {#if x.result}
          <p
            class="mx-auto rounded-full bg-black/35 px-3 py-1 text-center text-sm font-bold text-amber-200"
          >
            {tr(x.result)}
          </p>
        {/if}
      </div>
    </li>
  {/each}
</ol>
