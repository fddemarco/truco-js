<script lang="ts">
  import { marked } from "marked";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import en from "$lib/palabras/rules/en.md?raw";
  import es from "$lib/palabras/rules/es.md?raw";
  import { NAME } from "$lib/palabras/types";

  // The word game's rules (docs/reglamento-palabras.md), in the reader's language. Our own
  // markdown, bundled at build time: safe to render as HTML.
  const html = $derived(marked.parse(i18n.locale === "en" ? en : es, { async: false }));
</script>

<article class="card space-y-4">
  <PageHeader title={`${NAME}: ${t("home.rules")}`} back="/palabras" backLabel={NAME} />
  <div class="prose prose-slate max-w-none">
    {@html html}
  </div>
</article>
