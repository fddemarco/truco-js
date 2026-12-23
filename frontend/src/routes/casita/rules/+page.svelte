<script lang="ts">
  import { CASITA_GUIDE } from "$lib/casita/guide";
  import en from "$lib/casita/rules/en.md?raw";
  import es from "$lib/casita/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-casita-robada.md, in the reader's language. -->
<RulesPage name={t("casita.title")} home="/casita" guide={CASITA_GUIDE} rules={{ es, en }} />
