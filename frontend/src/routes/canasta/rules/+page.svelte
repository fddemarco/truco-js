<script lang="ts">
  import { CANASTA_GUIDE } from "$lib/canasta/guide";
  import en from "$lib/canasta/rules/en.md?raw";
  import es from "$lib/canasta/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-canasta.md, in the reader's language. -->
<RulesPage name={t("canasta.title")} home="/canasta" guide={CANASTA_GUIDE} rules={{ es, en }} />
