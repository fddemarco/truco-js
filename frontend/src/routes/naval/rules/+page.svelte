<script lang="ts">
  import { marked } from "marked";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import en from "$lib/naval/rules/en.md?raw";
  import es from "$lib/naval/rules/es.md?raw";

  // Batalla naval's rules (docs/reglamento-batalla-naval.md), in the reader's language. Our own
  // markdown, bundled at build time: safe to render as HTML.
  const html = $derived(marked.parse(i18n.locale === "en" ? en : es, { async: false }));
</script>

<article class="card space-y-4">
  <PageHeader title={`Batalla naval: ${t("home.rules")}`} back="/naval" backLabel="Batalla naval" />
  <div class="prose prose-slate max-w-none">
    {@html html}
  </div>
</article>
