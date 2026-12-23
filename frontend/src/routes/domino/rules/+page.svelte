<script lang="ts">
  import { DOMINO_GUIDE } from "$lib/domino/guide";
  import en from "$lib/domino/rules/en.md?raw";
  import es from "$lib/domino/rules/es.md?raw";
  import RulesPage from "$lib/guide/RulesPage.svelte";
  import { t } from "$lib/i18n.svelte";
</script>

<!-- The rules are docs/reglamento-domino.md, in the reader's language. -->
<RulesPage name={t("domino.title")} home="/domino" guide={DOMINO_GUIDE} rules={{ es, en }} />
