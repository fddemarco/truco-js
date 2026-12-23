<script lang="ts">
  import { CONGA_GUIDE } from "$lib/conga/guide";
  import en from "$lib/conga/rules/en.md?raw";
  import es from "$lib/conga/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-conga.md, in the reader's language. -->
<RulesPage name={t("conga.title")} home="/conga" guide={CONGA_GUIDE} rules={{ es, en }} />
