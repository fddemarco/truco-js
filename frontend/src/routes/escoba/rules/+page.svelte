<script lang="ts">
  import { ESCOBA_GUIDE } from "$lib/escoba/guide";
  import en from "$lib/escoba/rules/en.md?raw";
  import es from "$lib/escoba/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-escoba-15.md, in the reader's language. -->
<RulesPage name={t("escoba.title")} home="/escoba" guide={ESCOBA_GUIDE} rules={{ es, en }} />
