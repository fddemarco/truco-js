<script lang="ts">
  import DAMAS_GUIDE from "$lib/damas/guide";
  import en from "$lib/damas/rules/en.md?raw";
  import es from "$lib/damas/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-damas.md, in the reader's language. -->
<RulesPage name={t("damas.title")} home="/damas" guide={DAMAS_GUIDE} rules={{ es, en }} />
