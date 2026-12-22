<script lang="ts">
  import { marked } from "marked";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import en from "$lib/casita/rules/en.md?raw";
  import es from "$lib/casita/rules/es.md?raw";

  // Casita robada's rules (docs/reglamento-casita-robada.md), in the reader's language. Our own
  // markdown, bundled at build time: safe to render as HTML.
  const html = $derived(marked.parse(i18n.locale === "en" ? en : es, { async: false }));
</script>

<article class="card space-y-4">
  <PageHeader
    title={`${t("casita.title")}: ${t("casita.rules")}`}
    back="/casita"
    backLabel={t("casita.title")}
  />
  <div class="prose prose-slate max-w-none">
    {@html html}
  </div>
</article>
