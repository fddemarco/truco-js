<script lang="ts">
  import { CHANCHO_GUIDE } from "$lib/chancho/guide";
  import en from "$lib/chancho/rules/en.md?raw";
  import es from "$lib/chancho/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-chancho-va.md, in the reader's language. -->
<RulesPage name={t("chancho.title")} home="/chancho" guide={CHANCHO_GUIDE} rules={{ es, en }} />
