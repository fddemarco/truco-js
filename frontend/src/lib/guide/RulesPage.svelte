<script lang="ts">
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { Guide } from "./guide";
  import GuideView from "./GuideView.svelte";

  // A game's rules page: its guide over its reglamento, in the reader's language.
  let {
    name,
    home,
    guide,
    rules,
  }: { name: string; home: string; guide: Guide; rules: { es: string; en: string } } = $props();
</script>

<article class="card space-y-4">
  <PageHeader title={`${name}: ${t("home.rules")}`} back={home} backLabel={name} />
  <GuideView {guide} rules={rules[i18n.locale]} />
</article>
