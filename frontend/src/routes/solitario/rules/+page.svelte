<script lang="ts">
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
  import { SOLITARIO_GUIDE } from "$lib/solitario/guide";
  import en from "$lib/solitario/rules/en.md?raw";
  import es from "$lib/solitario/rules/es.md?raw";
</script>

<!-- The rules are docs/reglamento-solitario.md, in the reader's language. -->
<RulesPage
  name={t("solitario.title")}
  home="/solitario"
  guide={SOLITARIO_GUIDE}
  rules={{ es, en }}
/>
